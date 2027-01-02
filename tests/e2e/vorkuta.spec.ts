import { posterId } from '../../src/gameplay/progress';
import { botUntil, expect, open, play, playLive, skipOutro, state, step, test, waitPlaying } from './game';

const ids = (...n: number[]): string[] => n.map((k) => posterId(1, k));

test('Vorkuta komplett: geoeffnete Karte wechselt bei 3 und 6, Ausgang bei 9, Abschluss und Speichern', async ({ page }) => {
  await open(page, { seed: 2, difficulty: 'easy' });
  await play(page, 1);
  await page.evaluate(() => window.__game.app.hud!.toggleMap(true));
  const posters = (m: string[] | null): string[] => (m ?? []).filter((i) => /^l\d\d-p\d\d$/.test(i)).sort();
  let s = await step(page, 1);
  expect(posters(s.map)).toEqual(ids(1, 2, 3));
  s = await botUntil(page, (q) => q.collected.length >= 3);
  if (!s.map) await page.evaluate(() => window.__game.app.hud!.toggleMap(true));
  s = await step(page, 1);
  expect(posters(s.map)).toEqual(ids(4, 5, 6));
  expect(s.map).not.toContain('exit');
  s = await botUntil(page, (q) => q.collected.length >= 6);
  if (!s.map) await page.evaluate(() => window.__game.app.hud!.toggleMap(true));
  s = await step(page, 1);
  expect(posters(s.map)).toEqual(ids(7, 8, 9));
  s = await botUntil(page, (q) => q.exit);
  expect(s.collected).toHaveLength(9);
  // Ein Geisterschreck senkt die Karte (so gewollt); fuer die Pruefung wird sie dann wieder geoeffnet
  if (!s.map) await page.evaluate(() => window.__game.app.hud!.toggleMap(true));
  s = await step(page, 1);
  expect(posters(s.map)).toEqual([]);
  expect(s.map).toContain('exit');
  await botUntil(page, (q) => q.state === 'OUTRO');
  s = await skipOutro(page);
  expect(s.state).toBe('CHAPTER_COMPLETE');
  await expect(page.locator('.slip')).toContainText('9/9');
  await expect(page.locator('.slip')).toContainText('Квартал пройден');
  await expect(page.locator('.slip .btn.main')).toContainText('Nächste Mission: Leningrad');
  // Neu laden: Fortschritt ist gespeichert, Fortsetzen fuehrt in Kapitel 2 (Leningrad, feste Kennung 4)
  await page.reload();
  await expect(page.locator('.menu')).toBeVisible();
  await page.evaluate(() => window.__game.freeze(true));
  await page.getByRole('button', { name: /^Fortsetzen/ }).click();
  await waitPlaying(page, 4);
  expect((await state(page)).collected).toEqual([]);
});

test('Zugriff fuehrt zum Game Over, Neustart beginnt frisch', async ({ page }) => {
  await open(page, { seed: 3, difficulty: 'hard' });
  await play(page, 1);
  let s = await botUntil(page, (q) => q.collected.length >= 5);
  // Danach bleibt die Figur stehen, bis der Verfolger sie findet
  await page.evaluate(() => window.__game.bot(false));
  for (let i = 0; i < 400 && s.state !== 'GAME_OVER'; i++) s = await step(page, 300, {}, false);
  expect(s.state).toBe('GAME_OVER');
  await expect(page.locator('.scr.end.red')).toContainText('/9');
  await page.getByRole('button', { name: 'Wiederholen' }).click();
  await waitPlaying(page, 1);
  s = await state(page);
  expect(s).toMatchObject({ collected: [], stage: 0, energy: 100, enemy: 'DORMANT', exit: false, hidden: -1 });
  expect(s.time).toBeLessThan(2);
});

test('Tastatur steuert die Figur wirklich: laufen, Licht, Karte, Taschen', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 300 });
  await open(page);
  await playLive(page, 1);
  const a = await state(page);
  await page.keyboard.down('w');
  await expect
    .poll(async () => {
      const b = await state(page);
      return Math.hypot(b.x! - a.x!, b.z! - a.z!);
    })
    .toBeGreaterThan(1);
  await page.keyboard.up('w');
  await page.keyboard.press('f');
  await expect.poll(async () => (await state(page)).light).toBe(true);
  await page.keyboard.press('m');
  await expect.poll(async () => (await state(page)).map?.length ?? 0).toBeGreaterThan(3);
  await page.keyboard.press('m');
  await page.keyboard.press('i');
  await expect(page.locator('.inv')).toBeVisible();
  await expect(page.locator('.inv')).toContainText('0 / 9');
});
