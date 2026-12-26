import { readFileSync } from 'node:fs';
import type { WebGLRenderer, WebGLRenderTarget } from 'three';
import type { GameSession } from '../../src/gameplay/session';
import type { BuiltLevel } from '../../src/levels/types';
import type { GameView } from '../../src/render/gameview';
import { botUntil, expect, open, play, state, step, test } from './game';

const VERSION = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;

/** Innenleben der App, das nur dieser Bildtest braucht. */
interface Inner {
  session: GameSession;
  view: GameView;
  built: BuiltLevel;
  r: WebGLRenderer;
  pipe: { hdr: WebGLRenderTarget };
}

test('Version, neue Einstellungen und deren Speicherung', async ({ page }) => {
  await open(page);
  await expect(page.locator('.menu')).toContainText(`V${VERSION} — DIE AUGEN DES STAATES`);
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('button', { name: 'Barrierearmut' }).click();
  for (const n of ['Weniger Lichtblitze', 'Weniger Kamerabewegung'])
    await page.locator('.opt', { hasText: n }).getByRole('button', { name: 'An', exact: true }).click();
  await page.getByRole('button', { name: 'Audio', exact: true }).click();
  await page.getByLabel('Miliz und Geist').fill('0.4');
  await page.reload();
  await expect(page.locator('.menu')).toBeVisible();
  const s = await page.evaluate(() => ({ s: window.__game.app.settings, v: window.__game.app.viewSettings() }));
  expect(s.s).toMatchObject({ calmFlash: true, calmCam: true, enemy: 0.4 });
  expect(s.v).toMatchObject({ calm: true });
  expect(s.v.headBob).toBeLessThan(0.3);
  expect(s.v.glitch).toBeLessThan(0.5);
});

test('23: offene Taschen, HUD und Karte zeigen immer denselben Stand', async ({ page }) => {
  await open(page, { seed: 2, difficulty: 'easy' });
  await play(page, 1);
  const inv = page.locator('.inv'),
    count = page.locator('.cnt b');
  for (const n of [1, 2, 3]) {
    await page.evaluate(() => window.__game.app.hud!.toggleInventory(true));
    await expect(inv).toContainText(`${n - 1} / 9`);
    await botUntil(page, (q) => q.collected.length >= n);
    // Eine beginnende Jagd schliesst die Taschen; ansonsten muessen sie ohne erneutes Oeffnen stimmen
    if (!(await inv.isVisible())) await page.evaluate(() => window.__game.app.hud!.toggleInventory(true));
    await expect(count).toHaveText(String(n));
    await expect(inv).toContainText(`${n} / 9`);
    await expect(inv.locator('.pp canvas')).toHaveCount(n);
  }
  const energy = await page.evaluate(() => {
    const L = window.__game.app.session!.light;
    L.energy = 57;
    return L.energy;
  });
  await step(page, 1);
  await expect(inv).toContainText(`${energy} %`);
  await expect(page.locator('.bat span')).toHaveText(`${energy}%`);
  // Karte und Taschen verdecken sich nie gegenseitig
  await page.evaluate(() => window.__game.app.hud!.toggleMap(true));
  await expect(inv).toHaveCount(0);
  await expect(page.locator('.map')).toHaveClass(/on/);
});

test('17, 18 und 27: Geist, Zitat, Pause und Neustart', async ({ page }) => {
  await open(page, { seed: 4, difficulty: 'easy' });
  await play(page, 1);
  await page.evaluate(() => {
    const s = window.__game.app.session!,
      p = s.player,
      f = p.forward();
    Object.assign(s.ghost, { state: 'RUSH', t: 0.6, x: p.x + f[0] * 2.4, y: p.y, z: p.z + f[2] * 2.4, lift: 1 });
  });
  await step(page, 110);
  const q = page.locator('.quote');
  await expect(q).toHaveClass(/on/);
  await expect(q.locator('.q')).toHaveText(/^«.*[а-яё].*»$/i);
  await expect(q.locator('.by')).not.toBeEmpty();
  expect((await state(page)).state).toBe('PLAYING');
  // Pause: Spielzeit und Zustand bleiben stehen
  const t = await page.evaluate(() => {
    const A = window.__game.app;
    A.pause();
    return A.session!.time;
  });
  await page.evaluate(() => window.__game.freeze(false));
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__game.app.session!.time)).toBe(t);
  await page.evaluate(() => {
    window.__game.freeze(true);
    window.__game.app.resume();
  });
  await step(page, 420, {}, false);
  await step(page, 0);
  await page.evaluate(() => window.__game.app.restart());
  await step(page, 1);
  expect(
    await page.evaluate(() => {
      const s = window.__game.app.session!;
      return [s.ghost.state, s.daze, s.lampOut, s.light.energy, s.enemy.state, s.collected.size];
    }),
  ).toEqual(['NONE', 0, 0, expect.closeTo(100, 0), 'DORMANT', 0]);
  await expect(page.locator('.quote')).not.toHaveClass(/on/);
});

test('25 und 26: keine ungueltigen Lichtwerte an Laternen und beim Blenden, auch auf Apple-Grafik', async ({ page }) => {
  test.slow();
  // Echte GPUs liefern fuer pow(negativ, x) NaN, die Softwaregrafik dieses Tests nicht. Deshalb wird genau das nachgebildet:
  // Ohne die Korrektur aus 0.9.1 entstehen hier 114 bis 249 ungueltige Pixel, aus denen das Bloom die Lichtringe machte.
  await page.addInitScript(() => {
    const P = WebGL2RenderingContext.prototype,
      o = P.shaderSource;
    P.shaderSource = function (s, src) {
      const m = /(?:varying|in) (?:highp |mediump )?float h;/.exec(src);
      if (m && /pow\(/.test(src) && this.getShaderParameter(s, this.SHADER_TYPE) === this.FRAGMENT_SHADER) {
        const i = src.lastIndexOf(m[0]);
        src =
          src.slice(0, i) +
          'float powG(float x, float y){ return x < 0.0 ? uintBitsToFloat(0x7fc00000u) : pow(x, y); }\n' +
          src.slice(i).replace(/\bpow\(/g, 'powG(');
        (window as unknown as { swapped: number }).swapped = ((window as unknown as { swapped?: number }).swapped ?? 0) + 1;
      }
      return o.call(this, s, src);
    };
  });
  await open(page, {
    save: { schemaVersion: 3, unlocked: [1], completed: [], current: 1, warned: true, settings: { lang: 'de', quality: 'medium' } },
  });
  await play(page, 1);
  const bad = await page.evaluate(() => {
    const A = window.__game.app as unknown as Inner,
      s = A.session,
      v = A.view,
      b = A.built.b,
      P = s.player,
      out: number[] = [];
    const shot = (): void => {
      v.render();
      const h = A.pipe.hdr,
        px = new Uint16Array(h.width * h.height * 4);
      A.r.readRenderTargetPixels(h, 0, 0, h.width, h.height, px);
      let n = 0;
      for (let i = 0; i < px.length; i++) if (i % 4 < 3 && ((px[i] >> 10) & 31) === 31) n++;
      out.push(n);
    };
    const l = b.lamps.filter((q) => q.cone).sort((a, c) => Math.hypot(a.x + 28, a.z - 44) - Math.hypot(c.x + 28, c.z - 44))[0];
    for (const d of [5, 9, 24]) {
      const x = l.x + d * 0.7,
        z = l.z + d * 0.7;
      P.place(x, b.col.height(x, z), z, Math.atan2(-(l.x - x), -(l.z - z)));
      for (let i = 0; i < 6; i++) v.update(0.05, s, { map: false, intro: 0, paused: false });
      shot();
    }
    s.light.on = true;
    for (const f of [1, 0.5]) {
      for (let i = 0; i < 6; i++) v.update(0.05, s, { map: false, intro: 0, paused: false });
      (v as unknown as { flashV: number }).flashV = f;
      v.update(0.001, s, { map: false, intro: 0, paused: false });
      shot();
    }
    return { out, swapped: (window as unknown as { swapped: number }).swapped };
  });
  expect(bad.swapped, 'Nachbildung greift').toBeGreaterThanOrEqual(2);
  expect(bad.out).toEqual([0, 0, 0, 0, 0]);
});
