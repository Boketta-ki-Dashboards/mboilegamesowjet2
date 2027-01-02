import { type Page } from '@playwright/test';
import { botUntil, expect, open, skipOutro, state, step, test, waitPlaying } from './game';

/** Zusatzkampagne ueber die echten Schaltflaechen: eigene Aufgaben, eigener Fortschritt, eigener Zwischenstand. */
type Saved = {
  completed: number[];
  collection: { charm: string };
  extra: {
    completed: number[];
    checkpoint: { level: number; stage: number } | null;
    stats: Record<string, { best: number }>;
  };
};
const saved = (page: Page): Promise<Saved> => page.evaluate(() => JSON.parse(localStorage.getItem('vorkuta1976.save')!) as Saved);
const start = (page: Page, done: number[]): Promise<void> =>
  open(page, {
    seed: 2,
    save: {
      schemaVersion: 3,
      unlocked: [1, 2],
      completed: [1],
      current: 2,
      warned: true,
      extra: { completed: done, stats: {}, checkpoint: null },
      settings: { lang: 'de', difficulty: 'easy', quality: 'low' },
    },
  });

for (const [from, to] of [
  [11, 13],
  [14, 15],
  [16, 16],
  [17, 17],
  [18, 18],
])
  test(`Zusatznaechte ${from} bis ${to}: Menue, Aufgabe, Abfahrt, Ergebnis, naechste Nacht`, async ({ page }) => {
    test.setTimeout(600_000);
    await start(
      page,
      Array.from({ length: from - 11 }, (_, i) => 11 + i),
    );
    await page.getByRole('button', { name: /außer Plan/ }).click();
    const cards = page.locator('.cards.five .card');
    await expect(cards).toHaveCount(8);
    await expect(page.locator('.cards.five .card.lock')).toHaveCount(18 - from);
    await cards.nth(from - 11).click();
    for (let n = from; n <= to; n++) {
      await waitPlaying(page, n);
      let s = await botUntil(page, (q) => q.state === 'OUTRO');
      for (let k = 0; k < 5 && s.state === 'GAME_OVER'; k++) {
        // Gefasst: "Wiederholen" setzt am letzten Zwischenstand derselben Nacht an
        await page.getByRole('button', { name: 'Wiederholen' }).click();
        await waitPlaying(page, n);
        s = await botUntil(page, (q) => q.state === 'OUTRO');
      }
      s = await skipOutro(page);
      expect([n, s.state, s.errors, s.failed]).toEqual([n, 'CHAPTER_COMPLETE', [], []]);
      await expect(page.locator('.slip')).toBeVisible();
      const d = await saved(page);
      expect(d.extra.completed).toContain(n);
      expect(d.extra.stats[n]).toBeDefined();
      expect(d.extra.checkpoint).toBeNull();
      // Die Hauptkampagne bleibt davon unberuehrt
      expect(d.completed).toEqual([1]);
      await page.evaluate(() => window.__game.freeze(false));
      await page.waitForTimeout(700);
      if (n < to) await page.locator('.slip .btn.main').click();
    }
    await page.evaluate(() => window.__game.app.toMenu());
    await page.getByRole('button', { name: /außer Plan/ }).click();
    await page.locator('.charms .btn').click();
    await page.locator(`.piece[data-p="c${to}"]`).click();
    expect((await saved(page)).collection.charm).toBe('c' + to);
    expect((await state(page)).mem.geometries).toBeLessThan(260);
  });

test('Zwischenstand einer Zusatznacht uebersteht das Neuladen und setzt dieselbe Aufgabe fort', async ({ page }) => {
  await start(page, []);
  await page.getByRole('button', { name: /außer Plan/ }).click();
  await page.locator('.cards.five .card').first().click();
  await waitPlaying(page, 11);
  const phase = (): Promise<number> => page.evaluate(() => window.__game.app.session!.goal!.phase);
  expect(await phase()).toBe(0);
  let s = await state(page);
  await page.evaluate(() => window.__game.bot(true));
  for (let i = 0; i < 120 && (await phase()) < 1 && s.state === 'PLAYING'; i++) s = await step(page, 240, {}, false);
  const p = await phase();
  expect(p).toBeGreaterThan(0);
  expect((await saved(page)).extra.checkpoint?.level).toBe(11);
  await page.reload();
  await expect(page.locator('.menu')).toBeVisible();
  await page.evaluate(() => window.__game.freeze(true));
  await page.getByRole('button', { name: /außer Plan/ }).click();
  await page.locator('.xcard .btn').click();
  await waitPlaying(page, 11);
  expect(await phase()).toBe(p);
  await step(page, 60);
  expect((await state(page)).state).toBe('PLAYING');
});
