import { CAMPAIGN } from '../../src/levels/order';
import type { Page } from '@playwright/test';
import { expect, open, play, playLive, skipOutro, state, step, test, waitPlaying } from './game';

const all = {
  schemaVersion: 4,
  unlocked: [...CAMPAIGN],
  completed: CAMPAIGN.slice(0, 9),
  current: 7,
  warned: true,
  settings: { lang: 'de', difficulty: 'easy', quality: 'low' },
};
const saved = (page: Page): Promise<string | null> => page.evaluate(() => localStorage.getItem('vorkuta1976.save'));
/** Figur vor Mischa stellen; der Rest laeuft ueber die echte E-Taste. */
const toMisha = (page: Page, energy: number): Promise<void> =>
  page.evaluate((e) => {
    const s = window.__game.app.session!,
      F = s.friend,
      p = s.player;
    s.enemy.grace = 1e6;
    s.light.energy = e;
    p.place(F.x + Math.sin(F.yaw) * 1.8, F.y, F.z + Math.cos(F.yaw) * 1.8, F.yaw);
    p.pitch = -0.05;
  }, energy);
/** Neun Plakate gesammelt, Figur kurz vor dem Ausgang. */
const toExit = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const A = window.__game.app,
      s = A.session!,
      n = String(s.level.def.num).padStart(2, '0'),
      e = s.level.b.exit;
    s.enemy.grace = 1e6;
    for (let i = 1; i <= 9; i++) s.collected.add(`l${n}-p0${i}`);
    s.exitOpen = true;
    s.player.place(e.x, e.y, e.z, 0);
  });

test('Passant: Frage mit zwei Antworten, Taste 1, danach Atempause, dann spricht jemand anders; ohne Antwort laeuft er weiter', async ({
  page,
}) => {
  await open(page, { seed: 4, save: all });
  await play(page, 7);
  const ask = async (): Promise<string | undefined> => {
    await page.evaluate(() => {
      const s = window.__game.app.session!;
      s.enemy.grace = 1e6;
      s.collected.add('l07-p01');
      s.stage = 1;
      // Hier geht es um den Passanten: Eine Bewohnerin, die zufaellig danebensteht, spraeche sonst zuerst
      s.civ.nearby = () => null;
      s.player.place(30, s.level.b.baseH(30, 16), 16, -0.5);
      s.clock.soon(0);
    });
    for (let i = 0; i < 60; i++) {
      const s = await step(page, 30, {}, false);
      if (s.talk) return s.talk.line;
    }
    return undefined;
  };
  expect(await ask()).toMatch(/^PENDLER_0[13]$/);
  const box = page.locator('.talk');
  await expect(box).toHaveClass(/on/);
  await expect(box.locator('button')).toHaveCount(2);
  await expect(page.locator('.voice')).toContainText(/автобус/);
  await expect(page.locator('.voice')).toContainText(/Bus/);
  await step(page, 20);
  await page.keyboard.press('1');
  await page.evaluate(() => window.__game.freeze(false));
  await expect(box).not.toHaveClass(/on/);
  await page.evaluate(() => window.__game.freeze(true));
  expect((await state(page)).state).toBe('PLAYING');
  // Seit 0.16 (Auftrag, Abschnitt 6): zwoelf Sekunden Luft, danach kommt binnen vierzig Sekunden der Naechste, und es ist nicht derselbe
  let s = await state(page);
  const t0 = s.time;
  while (s.time - t0 < 12) {
    s = await step(page, 60, {}, false);
    expect(s.talk).toBeNull();
  }
  while (s.time - t0 < 52 && !s.talk) s = await step(page, 30, {}, false);
  expect(s.talk).toBeTruthy();
  expect(s.talk!.line).not.toMatch(/^PENDLER_/);
  await page.evaluate(() => {
    const q = window.__game.app.session!;
    // Diese Unterhaltung ist hier nicht das Thema
    q.talk!.dur = 0;
    q.folk.update = () => undefined;
  });
  expect((await step(page, 10, {}, false)).talk).toBeNull();
  // Zweite Frage des Pendlers: niemand antwortet, das Fenster schliesst sich von selbst
  expect(await ask()).toBeTruthy();
  // Die Frist richtet sich nach der Laenge von Frage und Antworten
  const dur = await page.evaluate(() => window.__game.app.session!.talk!.dur);
  expect(dur).toBeLessThan(15);
  expect((await step(page, Math.ceil((dur - 1) * 60))).talk).toBeTruthy();
  expect((await step(page, 75)).talk).toBeNull();
  await expect(box).not.toHaveClass(/on/);
});

test('Mischa: zwei Begegnungen, zeigt jedes Mal den wirklichen Gewinn, Neustart gibt beide wieder frei', async ({ page }) => {
  await open(page, { seed: 2, save: all });
  /** Beide Vorraete nacheinander: am Start und nach dem siebten Plakat am Treffpunkt. */
  const take = async (energy: number, gain: number): Promise<void> => {
    await toMisha(page, energy);
    await step(page, 2);
    await expect(page.locator('.prm')).toContainText('Mit Mischa sprechen');
    await step(page, 1, { interact: true });
    await expect(page.locator('.talk')).toContainText(`Nehmen (+${gain} %)`);
    await step(page, 30);
    // E bestaetigt die erste Antwort
    const s = await step(page, 1, { interact: true });
    expect(s.talk).toBeNull();
    expect(Math.round(s.energy)).toBeGreaterThanOrEqual(energy + gain - 1);
    expect(s.energy).toBeLessThanOrEqual(100);
  };
  const met = (): Promise<[boolean, boolean]> =>
    page.evaluate(() => {
      const F = window.__game.app.session!.friend;
      return [F.first, F.second] as [boolean, boolean];
    });
  await play(page, 1);
  await take(18, 25);
  expect(await met()).toEqual([true, false]);
  // Zweite Anfrage am selben Ort: nur noch ein Rat
  await page.evaluate(() => (window.__game.app.session!.light.energy = 40));
  await step(page, 60);
  const q = await step(page, 1, { interact: true });
  expect(q.talk).toBeNull();
  expect(q.energy).toBeLessThan(41);
  // Ab 7/9 steht er am Treffpunkt und hat genau noch einen Vorrat
  await page.evaluate(() => {
    const s = window.__game.app.session!;
    for (let i = 1; i <= 7; i++) s.collected.add(`l01-p0${i}`);
    s.friend.setCount(7, false);
  });
  await take(90, 10);
  expect(await met()).toEqual([true, true]);
  await page.evaluate(() => window.__game.app.restart());
  expect(await met()).toEqual([false, false]);
  await page.evaluate(() => window.__game.app.toMenu());
  // Volle Lampe: er hebt die Batterie auf, es bleibt nur eine Antwort
  await play(page, 1);
  await toMisha(page, 100);
  await step(page, 2);
  await page.evaluate(() => (window.__game.app.session!.light.energy = 100));
  await step(page, 1, { interact: true });
  await step(page, 170);
  await expect(page.locator('.talk button')).toHaveCount(1);
  expect(await met()).toEqual([false, false]);
});

test('Abschluss mit offener Karte und gehaltenem E: genau einmal, Schein bleibt stehen, Wiederholen beginnt frisch', async ({ page }) => {
  await open(page, { seed: 2, save: all });
  await play(page, 2);
  await page.evaluate(() => window.__game.app.hud!.toggleMap(true));
  await toExit(page);
  await page.keyboard.down('e');
  let s = await step(page, 30, { interact: true });
  expect([s.state, s.finishes, s.map]).toEqual(['OUTRO', 1, null]);
  await expect(page.locator('.outro .name')).toContainText('Norilsk');
  // Das Schlussbild laeuft in Echtzeit weiter, obwohl E gedrueckt bleibt
  await page.evaluate(() => window.__game.freeze(false));
  await page.waitForFunction(() => window.__game.state().outro > 0.25, null, { timeout: 60_000 });
  expect((await state(page)).state).toBe('OUTRO');
  await page.keyboard.up('e');
  await page.evaluate(() => window.__game.freeze(true));
  s = await skipOutro(page);
  expect([s.state, s.finishes]).toEqual(['CHAPTER_COMPLETE', 1]);
  const slip = page.locator('.slip');
  await expect(slip).toContainText('Норильск');
  await expect(slip).toContainText('Norilsk');
  await expect(slip).toContainText('Квартал пройден');
  await expect(slip).toContainText('9/9');
  await expect(slip.locator('.btn.main')).toContainText('Nächste Mission: Wladiwostok');
  // Sofortiges Bestaetigen direkt nach dem Bildwechsel wird noch geschluckt, spaeter gilt die Taste
  await page.waitForTimeout(750);
  await slip.getByRole('button', { name: 'Noch einmal spielen' }).click();
  await waitPlaying(page, 2);
  s = await state(page);
  expect(s).toMatchObject({ collected: [], stage: 0, exit: false });
  expect(s.time).toBeLessThan(2);
});

test('Letztes Kapitel: eigener Abschluss mit Kampagnenzeit und Uebersicht, dann Abspann', async ({ page }) => {
  await open(page, {
    seed: 2,
    save: { ...all, stats: Object.fromEntries(CAMPAIGN.slice(0, 9).map((n, i) => [n, { best: 60 * (i + 1), runs: 1, deaths: 0 }])) },
  });
  await play(page, 10);
  await toExit(page);
  await step(page, 5);
  const s = await skipOutro(page);
  expect(s.state).toBe('CAMPAIGN_COMPLETE');
  const f = page.locator('.scr.end');
  await expect(f).toContainText('Neunzig');
  await expect(f).toContainText(/Kampagnenzeit.*45:0\d/);
  await expect(f).toContainText('Wladiwostok');
  await page.waitForTimeout(750);
  await f.locator('.btn.main').click();
  await expect(page.locator('.roll')).toBeVisible();
});

test('Spieltest-Szenen: starten aus der Kapitelauswahl und lassen den Spielstand unberuehrt', async ({ page }) => {
  test.setTimeout(300_000);
  await open(page, { seed: 2, save: { ...all, checkpoint: { level: 7, collected: ['l07-p01'], time: 77, difficulty: 'easy' } } });
  // Erster Start legt fehlende Felder an; ab hier darf sich nichts mehr aendern
  await page.evaluate(() => window.__game.app.save.write());
  const before = await saved(page);
  await page.getByRole('button', { name: /Kapitel auswählen/ }).click();
  for (const [name, level, n] of [
    ['Norilsk: Tor 4', 2, 8],
    ['Wolgograd: das wandernde Licht', 5, 8],
    ['Wolgograd: eine Kopeke', 5, 3],
    ['Sotschi: Spiegel', 11, 0],
    ['Workuta: der direkte Blick', 1, 4],
    ['Jekaterinburg: Hinterhalt', 6, 5],
    ['Nowosibirsk: im Takt', 7, 2],
    ['Nowosibirsk: gemeinsam', 7, 9],
  ] as const) {
    if (!(await page.locator('.probes').isVisible())) await page.getByRole('button', { name: /Kapitel auswählen/ }).click();
    await page.locator('.probes').getByRole('button', { name }).click();
    await waitPlaying(page, level);
    const s = await step(page, 120);
    expect(s.collected).toHaveLength(n);
    await expect(page.locator('.probe')).toContainText('SPIELTEST');
    if (level === 2) {
      await toExit(page);
      await step(page, 5);
      await skipOutro(page);
      await expect(page.locator('.slip')).toContainText('Nichts wurde gespeichert');
    }
    await page.evaluate(() => window.__game.app.toMenu());
    await expect(page.locator('.menu')).toBeVisible();
    expect(await saved(page)).toBe(before);
  }
});

test('Verweigerte Maussperre: der freie Zeiger lenkt den Blick, ein Hinweis erklaert es', async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('verweigert', 'NotAllowedError'));
  });
  await open(page);
  await playLive(page, 1);
  await page.mouse.move(200, 150);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator('.note').first()).toContainText('Mauszeiger');
  const yaw = (): Promise<number> => page.evaluate(() => window.__game.app.session!.player.yaw),
    a = await yaw();
  await page.mouse.move(300, 150, { steps: 6 });
  await expect.poll(async () => Math.abs((await yaw()) - a)).toBeGreaterThan(0.05);
});

test('Defekte Sprachdatei: Untertitel erscheint, das Spiel laeuft weiter', async ({ page }) => {
  await page.route('**/audio/voice.json', (r) =>
    r.fulfill({ json: { clips: { MISCHA_01: { hash: 'x', dur: 1 }, MISCHA_04: { hash: 'x', dur: 1 } } } }),
  );
  await page.route('**/audio/voice/*.mp3', (r) => r.fulfill({ contentType: 'audio/mpeg', body: 'kein Ton' }));
  await open(page, { seed: 2, save: all });
  await page.mouse.click(5, 5);
  await play(page, 1);
  await toMisha(page, 30);
  await step(page, 2);
  await step(page, 1, { interact: true });
  await expect(page.locator('.voice')).toContainText('Mischa');
  const s = await step(page, 200);
  expect([s.state, s.errors]).toEqual(['PLAYING', []]);
});
