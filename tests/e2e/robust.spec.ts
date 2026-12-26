import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { expect, open, play, type State, state, step, test } from './game';

test('20 Neustarts und wiederholte Kapitelwechsel hinterlassen keine Reste im Grafikspeicher', async ({ page }) => {
  test.setTimeout(600_000);
  await open(page);
  // Aufwaermen: die Modelle beider Kapitel liegen danach dauerhaft im Speicher
  const visit = async (n: number): Promise<State> => {
    await play(page, n);
    // Wie im echten Spiel alles vorab laden, sonst zaehlen spaeter auftretende Figuren als Zuwachs
    await page.evaluate(async () => {
      const A = window.__game.app as unknown as { view: { warm(r: unknown): Promise<void> }; r: unknown };
      await A.view.warm(A.r);
    });
    return step(page, 2);
  };
  await visit(1);
  await visit(3);
  const a = await visit(1);
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => window.__game.app.restart());
    await step(page, 2, { mz: -1 }, i % 5 === 4);
  }
  const b = await state(page);
  expect(b.mem.geometries).toBeLessThanOrEqual(a.mem.geometries + 2);
  expect(b.mem.textures).toBeLessThanOrEqual(a.mem.textures + 2);
  await visit(3);
  await visit(1);
  await visit(3);
  const c = await visit(1);
  expect(c.mem).toEqual(a.mem);
  expect(c.errors).toEqual([]);
});

test('Fenstergroessen vom Handy bis 4K: Bild fuellt das Fenster, nichts laeuft ueber', async ({ page }) => {
  await open(page);
  await play(page, 1);
  for (const [w, h] of [
    [844, 390],
    [390, 844],
    [1280, 800],
    [3440, 1440],
    [3840, 2160],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await step(page, 1);
    const r = await page.evaluate(() => {
      const c = document.getElementById('view')!.getBoundingClientRect();
      return [c.width, c.height, document.documentElement.scrollWidth, document.documentElement.scrollHeight];
    });
    expect(r).toEqual([w, h, w, h]);
  }
});

test('Hauptmenue: jeder Punkt ist auf jeder Fenstergroesse frei anklickbar, auch mit grosser Schrift', async ({ page }) => {
  // Voller Spielstand: das laengste Menue
  await open(page, {
    save: { schemaVersion: 3, unlocked: [1, 2], completed: [1], current: 2, warned: true, settings: { lang: 'de', quality: 'low' } },
  });
  for (const big of [false, true])
    for (const [w, h] of [
      [480, 300],
      [667, 375],
      [844, 390],
      [1024, 520],
      [1024, 600],
      [1280, 720],
      [1440, 900],
      [390, 844],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      const bad = await page.evaluate((b) => {
        document.documentElement.classList.toggle('big', b);
        return [...document.querySelectorAll<HTMLElement>('.menu .mi, .menu .foot .tab')].flatMap((e) => {
          const r = e.getBoundingClientRect(),
            ok = [0.15, 0.5, 0.85].every((u) => {
              const t = document.elementFromPoint(r.left + r.width * 0.5, r.top + r.height * u);
              return !!t && (t === e || e.contains(t));
            });
          return ok ? [] : [e.textContent];
        });
      }, big);
      expect([w, h, big, bad]).toEqual([w, h, big, []]);
    }
});

test('laeuft unter einem Unterpfad wie auf GitHub Pages', async ({ page }) => {
  const types: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
  };
  const base = '/mboilegamesowjet2/';
  const srv = createServer((q, r) => {
    const u = decodeURIComponent((q.url ?? '/').split('?')[0]);
    if (u === '/favicon.ico') return void r.writeHead(204).end();
    const f = join('dist', normalize(u.slice(base.length) || 'index.html'));
    if (!u.startsWith(base) || !existsSync(f) || !statSync(f).isFile()) return void r.writeHead(404).end();
    r.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' });
    createReadStream(f).pipe(r);
  });
  await new Promise<void>((ok) => srv.listen(0, ok));
  try {
    await page.goto(`http://localhost:${(srv.address() as AddressInfo).port}${base}?test=1`);
    await expect(page.locator('.menu')).toBeVisible();
    await play(page, 1);
    const s = await step(page, 5);
    expect([s.errors, s.failed]).toEqual([[], []]);
    expect(s.gl.calls).toBeGreaterThan(50);
  } finally {
    srv.close();
  }
});
