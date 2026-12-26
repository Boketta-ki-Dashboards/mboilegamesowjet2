import type { Page } from '@playwright/test';
import { expect, open, state, step, test, waitPlaying } from './game';

/**
 * Ueberwachung im echten Browser. Tasten, Controller und Beruehrungen laufen durch die wirkliche Eingabeschicht; die Zeit
 * schreitet in festen Schritten voran, damit ein Rechner ohne Grafikkarte dasselbe Ergebnis liefert.
 */
const SAVE = (o: object = {}, set: object = {}): object => ({
  schemaVersion: 3,
  unlocked: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  completed: [1],
  current: 2,
  warned: true,
  settings: { lang: 'de', difficulty: 'normal', quality: 'low', retro: true, ...set },
  ...o,
});
const probe = async (page: Page, id: string, level: number): Promise<void> => {
  await page.evaluate((k) => window.__game.probe(k), id);
  await waitPlaying(page, level);
  await step(page, 1);
};
/** n Bilder mit dem, was Tastatur, Controller und Finger gerade liefern */
const live = (page: Page, n: number): Promise<void> =>
  page.evaluate((k) => {
    const A = window.__game.app;
    for (let i = 0; i < k; i++) window.__game.step(1, A.input.frame(A.input.poll(1 / 60), true) as never, i === k - 1);
  }, n);
const grab = (page: Page): Promise<{ hits: number; need: number } | null> =>
  page.evaluate(() => {
    const g = window.__game.app.session!.bureau.grab;
    return g ? { hits: g.hits, need: g.need } : null;
  });
const freed = (page: Page): Promise<number> => page.evaluate(() => window.__game.app.session!.bureau.tally.freed);
const until = async (page: Page, f: () => Promise<boolean>, max = 60): Promise<void> => {
  for (let i = 0; i < max && !(await f()); i++) await live(page, 10);
  expect(await f()).toBe(true);
};

test('Tastatur: Griff mit acht Druecken, Halten zaehlt einmal; Kontrolle mit den Tasten 1 bis 4', async ({ page }) => {
  await open(page, { save: SAVE() });
  await probe(page, 'griff', 8);
  await until(page, async () => !!(await grab(page)));
  await expect(page.locator('.grip')).toHaveClass(/on/);
  await expect(page.locator('.grip b')).toHaveText('[ LEERTASTE WIEDERHOLT DRÜCKEN ]');
  await expect(page.locator('.grip .boxes i')).toHaveCount(8);
  await page.keyboard.down('Space');
  await live(page, 30);
  expect((await grab(page))!.hits).toBe(1);
  await expect(page.locator('.grip .boxes i.on')).toHaveCount(1);
  await page.keyboard.up('Space');
  for (let i = 0; i < 9 && (await grab(page)); i++) {
    await page.keyboard.press('Space');
    await live(page, 8);
  }
  expect(await freed(page)).toBe(1);
  await expect(page.locator('.grip')).not.toHaveClass(/on/);
  expect((await state(page)).state).toBe('PLAYING');

  await probe(page, 'kontrolle', 4);
  await until(page, () => page.evaluate(() => window.__game.app.session!.talk?.who === 'kgb'), 90);
  await expect(page.locator('.talk.four button')).toHaveCount(4);
  await expect(page.locator('.voice')).toContainText('Mann im Mantel');
  await live(page, 20);
  const before = await page.evaluate(() => window.__game.app.session!.bureau.control!.i);
  await page.keyboard.press('Digit3');
  await live(page, 2);
  expect(await page.evaluate(() => window.__game.app.session!.bureau.control!.i)).toBe(before + 1);
});

test('Controller: vier Antworten auf dem Steuerkreuz, Losreissen mit A', async ({ page }) => {
  await page.addInitScript(() => {
    const g = {
      id: 'Testpad (STANDARD GAMEPAD)',
      index: 0,
      connected: true,
      mapping: 'standard',
      timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    };
    Object.assign(window, { __pad: g });
    navigator.getGamepads = () => [g as unknown as Gamepad, null, null, null];
  });
  const press = (i: number | null): Promise<void> =>
    page.evaluate((k) => {
      const g = (window as unknown as { __pad: { buttons: { pressed: boolean; value: number }[] } }).__pad;
      g.buttons.forEach((b, j) => Object.assign(b, { pressed: j === k, value: j === k ? 1 : 0 }));
    }, i);
  await open(page, { save: SAVE() });
  await probe(page, 'kontrolle', 4);
  await until(page, () => page.evaluate(() => window.__game.app.session!.talk?.who === 'kgb'), 90);
  await live(page, 20);
  // Hoch ist die zweite Antwort und oeffnet dabei nicht die Karte
  await press(12);
  await live(page, 2);
  await press(null);
  await live(page, 2);
  expect(await page.evaluate(() => window.__game.app.session!.bureau.control?.i ?? 1)).toBe(1);
  expect((await state(page)).map).toBeNull();
  await probe(page, 'griff', 8);
  await until(page, async () => !!(await grab(page)));
  await live(page, 1);
  await expect(page.locator('.grip b')).toContainText('A / ✕');
  for (let i = 0; i < 9 && (await grab(page)); i++) {
    await press(0);
    await live(page, 4);
    await press(null);
    await live(page, 4);
  }
  expect(await freed(page)).toBe(1);
});

test('Barrierehilfe: Die Haltefunktion steht in den Einstellungen und befreit durch Gedrueckthalten', async ({ page }) => {
  await open(page, { save: SAVE() });
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.tab', { hasText: 'Barrierearmut' }).click();
  const row = page.locator('.opt', { hasText: 'Losreißen' });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'An', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__game.app.settings.mashHold)).toBe(true);
  await probe(page, 'griff', 8);
  await until(page, async () => !!(await grab(page)));
  await live(page, 1);
  await expect(page.locator('.grip b')).toHaveText('[ LEERTASTE HALTEN ]');
  await page.keyboard.down('Space');
  await live(page, 130);
  await page.keyboard.up('Space');
  expect(await freed(page)).toBe(1);
});

test('Akte: zweites Blatt auf dem Ergebnisschein, Auszeichnungen im Archiv, Papiere in der Tasche', async ({ page }) => {
  await open(page, { save: SAVE({ dossier: { awards: { luegner: 4 }, tough: 3, papers: ['coat'], carry: null } }) });
  await page
    .getByRole('button', { name: /Plakatarchiv|Archiv/ })
    .first()
    .click();
  await expect(page.locator('.award')).toHaveCount(5);
  await expect(page.locator('.award:not(.no)')).toHaveCount(1);
  await expect(page.locator('.award[data-a="luegner"]')).toContainText('Leningrad');
  await page.evaluate(() => window.__game.app.show('gear'));
  await expect(page.locator('.item.paper')).toHaveCount(5);
  await page.locator('.item.paper', { hasText: 'Ersatzmantel' }).click();
  await expect(page.locator('.item.paper.on')).toHaveCount(1);
  await page.evaluate(() => window.__game.play(1));
  await waitPlaying(page, 1);
  expect(await page.evaluate(() => window.__game.app.session!.bureau.papers)).toEqual(['coat']);
  await page.evaluate(() => {
    const s = window.__game.app.session!;
    Object.assign(s.bureau.tally, { talks: 4, free: 0, passed: 2, reports: 0, freed: 1, peak: 3 });
    for (let i = 1; i <= 9; i++) s.collected.add(`l01-p0${i}`);
    s.stage = 9;
    (s as unknown as { finish(): void }).finish();
  });
  await step(page, 1);
  expect((await state(page)).state).toBe('OUTRO');
  await page.evaluate(() => window.__game.freeze(false));
  await page.waitForFunction(() => window.__game.state().outro > 0.75, null, { timeout: 60_000 });
  await page.getByRole('button', { name: 'Überspringen' }).click();
  const slip = page.locator('.slip .file2');
  await expect(slip).toBeVisible({ timeout: 30_000 });
  await expect(slip).toContainText('Gemeldete Vorfälle');
  await expect(slip).toContainText('III / V');
  await expect(slip.locator('.aw div')).toHaveCount(3);
  const d = await page.evaluate(
    () => (JSON.parse(localStorage.getItem('vorkuta1976.save')!) as { dossier: { awards: Record<string, number> } }).dossier.awards,
  );
  expect(d).toEqual({ luegner: 4, unsichtbar: 1, entkommen: 1, niemand: 1 });
});

test.describe('Touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 720, height: 340 } });
  test('Antworten antippen; im Griff liegt eine grosse Taste unter dem Daumen', async ({ page }) => {
    await open(page, { save: SAVE({}, { touch: 'on' }) });
    await probe(page, 'kontrolle', 4);
    await page.touchscreen.tap(300, 60);
    await until(page, () => page.evaluate(() => window.__game.app.session!.talk?.who === 'kgb'), 90);
    await live(page, 20);
    const tap = async (sel: string): Promise<void> => {
      const b = (await page.locator(sel).boundingBox())!;
      expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= 721 && b.y + b.height <= 341).toBe(true);
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    };
    await tap('.talk.four button >> nth=1');
    await live(page, 2);
    expect(await page.evaluate(() => window.__game.app.session!.bureau.control?.i ?? 1)).toBe(1);
    await probe(page, 'griff', 8);
    await page.touchscreen.tap(300, 60);
    await until(page, async () => !!(await grab(page)));
    await live(page, 1);
    const big = (await page.locator('.tb.push').boundingBox())!;
    expect(big.width).toBeGreaterThan(90);
    for (let i = 0; i < 9 && (await grab(page)); i++) {
      await tap('.tb.push');
      await live(page, 7);
    }
    expect(await freed(page)).toBe(1);
  });
});
