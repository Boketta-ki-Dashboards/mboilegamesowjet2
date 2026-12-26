import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, open, state, step, test, waitPlaying } from './game';

/**
 * Sprachaufnahmen im echten Browser. Solange es keine gibt, vertritt eine vorhandene Fluesteraufnahme (3,1 s) jede Zeile:
 * Geprueft wird die Technik, nicht der Klang.
 */
const CLIP = readFileSync('public/assets/audio/wh_stop.mp3'),
  LINES = (JSON.parse(readFileSync('src/story/lines.json', 'utf8')) as { lines: { id: string }[] }).lines,
  save = {
    schemaVersion: 3,
    unlocked: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    completed: [1],
    current: 2,
    warned: true,
    settings: { lang: 'de', difficulty: 'normal', quality: 'low', retro: true },
  };
const recordings = async (page: Page, asked: string[]): Promise<void> => {
  await page.route('**/audio/voice.json', (r) =>
    r.fulfill({ json: { clips: Object.fromEntries(LINES.map((l) => [l.id, { hash: 'x', dur: 3.1 }])) } }),
  );
  await page.route('**/audio/voice/*.mp3', (r) => {
    asked.push(/([A-Z]+_\d\d)\.mp3/.exec(r.request().url())![1]);
    return r.fulfill({ contentType: 'audio/mpeg', body: CLIP });
  });
};
interface Dir {
  update(dt: number, paused: boolean): void;
}
/** Eine Weile in Echtzeit laufen lassen: Ton laeuft nach der Uhr, nicht nach Simulationsschritten */
const hear = (page: Page, ms: number): Promise<{ peak: number; who: string; end: number }> =>
  page.evaluate(async (T) => {
    const A = window.__game.app as unknown as {
        dir: Dir;
        session: { voiced: { who: unknown; k: number }; bureau: { control: { a: { c: unknown } } | null } };
      },
      t0 = performance.now();
    let peak = 0,
      who = '',
      last = t0;
    while (performance.now() - t0 < T) {
      await new Promise((r) => setTimeout(r, 30));
      const n = performance.now();
      A.dir.update((n - last) / 1000, false);
      last = n;
      const v = A.session.voiced;
      if (v.k > peak) {
        peak = v.k;
        who = v.who === A.session.bureau.control?.a.c ? 'ermittler' : 'anderer';
      }
    }
    return { peak, who, end: A.session.voiced.k };
  }, ms);

test('Aufnahme im Spiel: Stimme, Untertitel und Mund gehoeren zum Sprecher; danach ist Ruhe', async ({ page }) => {
  const asked: string[] = [],
    outside: string[] = [];
  await recordings(page, asked);
  page.on('request', (r) => {
    if (!/^(http:\/\/(localhost|127\.0\.0\.1)|data:|blob:)/.test(r.url())) outside.push(r.url());
  });
  await open(page, { save });
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => window.__game.app.audio.ready);
  await page.evaluate(() => window.__game.probe('kontrolle'));
  await waitPlaying(page, 4);
  for (let i = 0; i < 90 && !(await page.evaluate(() => window.__game.app.session!.talk?.who === 'kgb')); i++) await step(page, 10);
  await expect(page.locator('.voice')).toContainText('Mann im Mantel');
  const a = await hear(page, 1800);
  expect(a.who).toBe('ermittler');
  expect(a.peak).toBeGreaterThan(0.05);
  // Nach dem letzten Wort schliesst sich der Mund
  expect((await hear(page, 2600)).end).toBeLessThan(0.05);
  expect(asked.some((q) => q.startsWith('KGB_'))).toBe(true);
  // Beim Spielen wird kein Sprachdienst gefragt
  expect(outside).toEqual([]);
  expect((await state(page)).errors).toEqual([]);
});

test('Hoerraum: acht Hoerproben zuerst, jede mit Rolle; ohne Aufnahme steht es ehrlich da', async ({ page }) => {
  const asked: string[] = [];
  await recordings(page, asked);
  await open(page, { save });
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => window.__game.app.audio.ready);
  await page.evaluate(() => (window.__game.app as unknown as { show(s: string): void }).show('listen'));
  const card = page.locator('.listen .card2');
  await expect(page.locator('.listen .tab.on')).toHaveText('Hörproben');
  await expect(card).toContainText('1 / 8 · MISCHA_01 · Mischa');
  await expect(card).toContainText('Aufnahme vorhanden');
  for (let i = 0; i < 5; i++) await page.locator('.listen [data-k="next"]').click();
  await expect(card).toContainText('KGB_02 · Mann im Mantel');
  await page.locator('.listen [data-k="play"]').click();
  await expect
    .poll(() => page.evaluate(() => (window.__game.app.audio as unknown as { talkLevel(): number }).talkLevel()), { timeout: 5000 })
    .toBeGreaterThan(0.02);
  for (const r of ['kgb', 'informant', 'informantin']) {
    await page.locator(`.listen [data-k="${r}"]`).click();
    await expect(card).toContainText(r === 'kgb' ? 'KGB_01' : r === 'informant' ? 'INF_01' : 'INW_01');
  }
});
