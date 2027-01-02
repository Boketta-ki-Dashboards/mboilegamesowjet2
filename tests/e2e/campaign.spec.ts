import { CAMPAIGN, FINALE } from '../../src/levels/order';
import { botUntil, expect, open, skipOutro, state, test, waitPlaying } from './game';

/** Ganze Kampagne in zwei Haelften: jedes Kapitel wird durchgespielt und ueber die echte Schaltflaeche verlassen. */
for (const [from, to] of [
  [1, 5],
  [6, 10],
])
  test(`Kampagne Kapitel ${from} bis ${to}`, async ({ page }) => {
    // Hier 3,5 Minuten; die Rechner von GitHub brauchen bis zum Doppelten
    test.setTimeout(600_000);
    const done = CAMPAIGN.slice(0, from - 1);
    await open(page, {
      seed: 2,
      save: {
        schemaVersion: 4,
        unlocked: CAMPAIGN.slice(0, from),
        completed: done,
        current: CAMPAIGN[from - 1],
        warned: true,
        settings: { lang: 'de', difficulty: 'easy', quality: 'low' },
      },
    });
    await page.getByRole('button', { name: from === 1 ? /Kapitel auswählen/ : /^Fortsetzen/ }).click();
    if (from === 1) await page.locator('.card').first().click();
    // Platz in der Kampagne und feste Kennung der Karte sind seit 0.17 zweierlei
    for (let k = from; k <= to; k++) {
      const n = CAMPAIGN[k - 1];
      await waitPlaying(page, n);
      let s = await botUntil(page, (q) => q.state === 'OUTRO');
      // Wird der Testspieler gefasst, versucht er es wie ein Mensch ueber "Wiederholen" erneut (hoechstens viermal)
      for (let i = 0; i < 4 && s.state === 'GAME_OVER'; i++) {
        await page.getByRole('button', { name: 'Wiederholen' }).click();
        await waitPlaying(page, n);
        s = await botUntil(page, (q) => q.state === 'OUTRO');
      }
      s = await skipOutro(page);
      expect([n, s.state, s.collected.length, s.errors, s.failed]).toEqual([
        n,
        n === FINALE ? 'CAMPAIGN_COMPLETE' : 'CHAPTER_COMPLETE',
        9,
        [],
        [],
      ]);
      await page.evaluate(() => window.__game.freeze(false));
      // Eine halbe Sekunde lang nimmt der Fahrschein keine Bestaetigung an, damit nichts durchrutscht
      await page.waitForTimeout(700);
      if (k < to) await page.locator('.slip .btn.main').click();
    }
    if (to === 10) {
      await page.locator('.scr.end .btn.main').click();
      await expect(page.locator('.roll')).toBeVisible();
      const save = await page.evaluate(
        () => JSON.parse(localStorage.getItem('vorkuta1976.save')!) as { finished: boolean; completed: number[]; archive: string[] },
      );
      expect(save.finished).toBe(true);
      expect(save.completed).toHaveLength(10);
      expect(save.archive.filter((i) => CAMPAIGN.slice(from - 1).includes(Number(i.slice(1, 3))))).toHaveLength(45);
    }
    // Zurueck im Menue ist die Welt freigegeben; uebrig bleibt nur der Modellspeicher der gespielten Kapitel
    // (eine einzige Stadt belegt rund 1000 Geometrien)
    await page.evaluate(() => window.__game.app.toMenu());
    await expect(page.locator('.menu')).toBeVisible();
    expect((await state(page)).mem.geometries).toBeLessThan(200);
  });
