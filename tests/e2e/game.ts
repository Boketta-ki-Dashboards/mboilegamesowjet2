import { expect, type Page, test as base } from '@playwright/test';
import type { App } from '../../src/app';
type Api = App['api'];
export type State = ReturnType<Api['state']>;
declare global {
  interface Window {
    __game: Api;
  }
}
/** Jede Seite meldet Konsolenfehler, Ausnahmen und fehlende Dateien; am Testende muss die Liste leer sein. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page, browserName }, use) => {
      const p: string[] = [];
      // WebKit und Firefox melden Downloads, die ein Neuladen der Seite abbricht, als Fehler. Echte fehlende
      // Dateien faengt weiterhin die Pruefung der Antwortcodes ab.
      const aborted = (m: string): boolean =>
        (browserName === 'webkit' && /due to access control checks/.test(m)) ||
        (browserName === 'firefox' && /Navigated away from page/.test(m));
      page.on('pageerror', (e) => {
        if (!aborted(e.message)) p.push('Ausnahme: ' + e.message);
      });
      page.on('console', (m) => {
        if (m.type() === 'error' && !aborted(m.text())) p.push('Konsole: ' + m.text().slice(0, 300));
      });
      page.on('response', (r) => {
        if (r.status() >= 400) p.push(`${r.status()} ${r.url()}`);
      });
      await use(p);
      expect(p).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
/** Startet mit Testadapter: gleicher Code, gleiche Regeln, aber feste Startwerte und schnelle Zeitschritte. */
export async function open(page: Page, o: { seed?: number; difficulty?: 'easy' | 'normal' | 'hard'; save?: object } = {}): Promise<void> {
  const save = o.save ?? {
    schemaVersion: 3,
    unlocked: [1],
    completed: [],
    current: 1,
    warned: true,
    settings: { lang: 'de', difficulty: o.difficulty ?? 'normal', quality: 'low' },
  };
  // Nur setzen, wenn noch kein Spielstand existiert, damit Neuladen den echten Stand prueft
  await page.addInitScript((s) => {
    if (!localStorage.getItem('vorkuta1976.save')) localStorage.setItem('vorkuta1976.save', s);
  }, JSON.stringify(save));
  await page.goto(`?test=1${o.seed ? '&seed=' + o.seed : ''}`);
  await expect(page.locator('.menu')).toBeVisible();
  // Ab hier laeuft Zeit nur ueber step(): Durchlaeufe sind dadurch auf jedem Rechner gleich
  await page.evaluate(() => window.__game.freeze(true));
}
export const state = (page: Page): Promise<State> => page.evaluate(() => window.__game.state());
export async function waitPlaying(page: Page, level: number): Promise<void> {
  await page.waitForFunction(
    (n) => {
      const s = window.__game.state();
      return s.state === 'PLAYING' && s.level === n;
    },
    level,
    // Die Abfrage laeuft einmal je Bild; ohne Grafikkarte dauert das erste Bild auf vollen Rechnern ueber eine Minute
    { timeout: 150_000 },
  );
  await page.evaluate(() => window.__game.freeze(true));
}
export async function play(page: Page, n: number): Promise<void> {
  // Synchron nach play() ist der Zustand LOADING; erst danach zaehlt PLAYING
  await page.evaluate((k) => window.__game.play(k), n);
  await waitPlaying(page, n);
}
/**
 * Startet das Kapitel und laesst es in Echtzeit laufen. Ohne Grafikkarte blockiert das Uebersetzen der Shader die ersten
 * Bilder mehrere Sekunden; Eingaben werden deshalb erst geprueft, wenn wirklich Bilder laufen.
 */
export async function playLive(page: Page, n: number): Promise<void> {
  await play(page, n);
  await step(page, 0);
  const from = (await state(page)).frames;
  await page.evaluate(() => window.__game.freeze(false));
  await page.waitForFunction((f) => window.__game.state().frames > f + 3, from, { timeout: 90_000 });
}
export const step = (page: Page, n: number, f: Parameters<Api['step']>[1] = {}, draw = true): Promise<State> =>
  page.evaluate(([k, q, d]) => window.__game.step(k, q, d), [n, f, draw] as const);
/** Laesst den Testspieler laufen, bis die Bedingung gilt; er gibt nur Eingaben, wie Tastatur oder Gamepad. */
export async function botUntil(page: Page, done: (s: State) => boolean, max = 1500): Promise<State> {
  await page.evaluate(() => window.__game.bot(true));
  let s = await state(page);
  // Jedes achte Teilstueck (alle 32 Spielsekunden) wird wirklich gezeichnet, dazu der Endzustand
  for (let i = 0; !done(s) && s.time < max && (s.state === 'PLAYING' || s.state === 'CAPTURE'); i++)
    s = await step(page, 240, {}, i % 8 === 0);
  return s.state === 'PLAYING' ? step(page, 0) : s;
}
/** Schlussbild ueber die echte Schaltflaeche ueberspringen; davor muss es wirklich laufen. */
export async function skipOutro(page: Page): Promise<State> {
  expect((await state(page)).state).toBe('OUTRO');
  await page.evaluate(() => window.__game.freeze(false));
  await page.waitForFunction(() => window.__game.state().outro > 0.75, null, { timeout: 60_000 });
  await page.getByRole('button', { name: 'Überspringen' }).click();
  await page.waitForFunction(() => window.__game.state().state !== 'OUTRO', null, { timeout: 30_000 });
  await page.evaluate(() => window.__game.freeze(true));
  return state(page);
}
