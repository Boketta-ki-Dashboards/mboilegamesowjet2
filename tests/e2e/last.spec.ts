import { type Page } from '@playwright/test';
import { expect, open, play, playLive, skipOutro, state, step, test } from './game';

/** Fassung 0.17: Landkarte, Ankunft, Tasche, Missionsende. Pflichttests 9, 20, 21 und 22 des Auftrags im wirklichen Browser. */
type Saved = { completed: number[]; stats: Record<string, { best: number; runs: number }>; collection: { own: string[] } };
const saved = (page: Page): Promise<Saved> => page.evaluate(() => JSON.parse(localStorage.getItem('vorkuta1976.save')!) as Saved),
  save = (o: object = {}): object => ({
    schemaVersion: 3,
    unlocked: [1, 2],
    completed: [1],
    current: 2,
    warned: true,
    settings: { lang: 'de', difficulty: 'normal', quality: 'low', ...o },
  });

test('Landkarte: umschalten, Stadt waehlen, Zielerfassung und Ankunft; bis zur Bestaetigung steht die Nacht still', async ({ page }) => {
  await open(page, { save: save() });
  await page.evaluate(() => window.__game.freeze(false));
  await page.getByRole('button', { name: 'Kapitel auswählen' }).click();
  await expect(page.locator('.card').first()).toBeVisible();
  await page.locator('.views button', { hasText: 'Karte' }).click();
  await expect(page.locator('.pin')).toHaveCount(18);
  // Die Wahl bleibt gespeichert
  expect(((await saved(page)) as unknown as { settings: { missions: string } }).settings.missions).toBe('map');
  await page.locator('.pin[data-n="2"]').click({ force: true });
  await expect(page.locator('.akte h3')).toHaveText('Norilsk');
  await page.locator('.akte .go').click();
  await page.waitForFunction(() => window.__game.app['arrival']?.phase === 'flight', null, { timeout: 120_000 });
  const a = await page.evaluate(() => {
    const s = window.__game.app['session']!;
    return [window.__game.state().state, s.time, s.light.energy, s.enemy.state];
  });
  await page.waitForTimeout(1500);
  const b = await page.evaluate(() => {
    const s = window.__game.app['session']!;
    return [window.__game.state().state, s.time, s.light.energy, s.enemy.state];
  });
  expect(b).toEqual(a);
  expect(a.slice(0, 2)).toEqual(['ARRIVAL', 0]);
  // Zweimal druecken: Fahrt beenden, Uebergang beenden
  await page.keyboard.press('Space');
  await page.waitForTimeout(150);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__game.state().state === 'PLAYING', null, { timeout: 60_000 });
  await expect(page.locator('.arrmap')).toHaveCount(0);
  expect(await page.evaluate(() => document.querySelector<HTMLElement>('#view')!.style.transform)).toBe('');
});

test('Tasche: sie gibt die Maus frei, das Spiel laeuft weiter, beim Schliessen ist der Blick wieder gefangen', async ({ page }) => {
  await open(page, { save: save() });
  // Ohne Fenster gibt es keine echte Maussperre: Das Spiel bekommt eine, die sich wie die des Browsers verhaelt
  await page.evaluate(() => {
    let el: Element | null = null;
    Object.defineProperty(document, 'pointerLockElement', { get: () => el });
    const tell = (): boolean => document.dispatchEvent(new Event('pointerlockchange'));
    Element.prototype.requestPointerLock = function (this: Element): Promise<void> {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      el = this;
      setTimeout(tell, 20);
      return Promise.resolve();
    };
    document.exitPointerLock = () => {
      el = null;
      setTimeout(tell, 20);
    };
  });
  await playLive(page, 1);
  // Wie im echten Spiel: Geht die Maussperre von selbst verloren, folgt die Pause. Nur die Tasche darf sie ohne Pause loesen
  await page.evaluate(() => {
    (window.__game.app as unknown as { test: boolean }).test = false;
    window.__game.app['input'].lock();
  });
  await page.waitForFunction(() => !!document.pointerLockElement);
  const t0 = (await state(page)).time;
  await page.keyboard.press('KeyI');
  await expect(page.locator('.sack')).toBeVisible();
  await page.waitForFunction(() => !document.pointerLockElement);
  // Keine Pause: Die Uhr laeuft, und das Entsperren oeffnet nicht das Pausenmenue
  await page.waitForFunction((t) => window.__game.state().time > t + 0.3, t0);
  expect((await state(page)).state).toBe('PLAYING');
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('KeyI');
    await page.waitForFunction(() => !!document.pointerLockElement);
    expect((await state(page)).state).toBe('PLAYING');
    await page.keyboard.press('KeyI');
    await page.waitForFunction(() => !document.pointerLockElement);
  }
  await page.keyboard.press('KeyI');
  await page.waitForFunction(() => !!document.pointerLockElement);
  // Esc im Spiel bleibt Pause
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__game.state().state === 'PAUSED');
});

test('Missionsende: gespeichert vor der Sequenz; ueberspringen und neu laden aendern nichts; vier Knoepfe', async ({ page }) => {
  await open(page, { save: save() });
  await play(page, 2);
  await page.evaluate(() => {
    const a = window.__game.app,
      s = a['session']!;
    if (a.save.piece('c-lampe')) a['pieces'].push('c-lampe');
    s.time = 321;
    s['finish']();
  });
  await step(page, 1);
  expect((await state(page)).state).toBe('OUTRO');
  // Schon jetzt, im ersten Bild der Abfahrt, liegt alles auf der Platte
  const was = await saved(page);
  expect(was.completed).toEqual([1, 2]);
  expect(was.stats['2']).toMatchObject({ best: 321, runs: 1 });
  expect(was.collection.own).toContain('c-lampe');
  await skipOutro(page);
  await page.evaluate(() => window.__game.freeze(false));
  // Erst das Fundstueck, dann die Akte
  await expect(page.locator('.fund b')).toBeVisible();
  await page.locator('.fund').click();
  await expect(page.locator('.fund')).toHaveCount(0);
  const B = page.locator('.slip .row .btn');
  await expect(B).toHaveText([/Nächste Mission: Murmansk/, 'Noch einmal spielen', 'Zur Karte', 'Hauptmenü']);
  await expect(page.locator('.slip dl').first()).toContainText('Überlebt');
  expect(await saved(page)).toEqual(was);
  await page.reload();
  await expect(page.locator('.menu')).toBeVisible();
  expect((await saved(page)).stats).toEqual(was.stats);
  expect((await saved(page)).collection.own.filter((q) => q === 'c-lampe')).toHaveLength(1);
});

test('Ankunft, Heimkehr und Menuegeschichte raeumen hinter sich auf', async ({ page }) => {
  test.setTimeout(400_000);
  await open(page, { save: save({ missions: 'map' }) });
  const round = async (): Promise<{ geometries: number; textures: number }> => {
    await play(page, 1);
    await page.evaluate(async () => {
      const A = window.__game.app as unknown as { view: { warm(r: unknown): Promise<void> }; r: unknown };
      await A.view.warm(A.r);
    });
    await page.evaluate(() => {
      window.__game.flight(3);
      window.__game.flight(12, 1);
    });
    await step(page, 2);
    await page.evaluate(() => window.__game.app['session']!['finish']());
    await step(page, 1);
    await page.evaluate(() => window.__game.outro(0.6));
    await page.evaluate(() => window.__game.homeward(4));
    await expect(page.locator('.arrmap')).toHaveCount(1);
    const m = (await state(page)).mem;
    await page.evaluate(() => window.__game.app.toMenu());
    await expect(page.locator('.arrmap')).toHaveCount(0);
    return m;
  };
  await round();
  const a = await round(),
    b = await round();
  expect(b.geometries).toBeLessThanOrEqual(a.geometries + 2);
  expect(b.textures).toBeLessThanOrEqual(a.textures + 2);
  // Die Menuegeschichte baut und loest ihre eigenen Figuren
  const menu = async (): Promise<{ geometries: number; textures: number }> => {
    await page.evaluate(async () => {
      const A = window.__game.app as unknown as { menuScene(): Promise<void>; menuView: { tale: unknown; dispose(): void } | null };
      await A.menuScene();
      window.__game.menuAt(20, 0);
      window.__game.menuAt(52, 2);
    });
    const m = (await state(page)).mem;
    await page.evaluate(() => {
      const A = window.__game.app as unknown as { menuView: { dispose(): void } | null };
      A.menuView?.dispose();
      A.menuView = null;
    });
    return m;
  };
  await menu();
  const c = await menu(),
    d = await menu();
  expect(d.geometries).toBeLessThanOrEqual(c.geometries + 2);
  expect(d.textures).toBeLessThanOrEqual(c.textures + 2);
});
