import type { Page } from '@playwright/test';
import { expect, open, play, state, test } from './game';

/** Simulierter Standard-Controller (Gamepad-API). Echte Hardware wird damit nicht geprueft. */
async function pad(page: Page): Promise<(o: { axes?: number[]; press?: number[] }) => Promise<void>> {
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
  return (o) =>
    page.evaluate((q) => {
      const g = (window as unknown as { __pad: { axes: number[]; buttons: { pressed: boolean; value: number }[] } }).__pad;
      g.axes = q.axes ?? [0, 0, 0, 0];
      g.buttons.forEach((b, i) => {
        b.pressed = (q.press ?? []).includes(i);
        b.value = b.pressed ? 1 : 0;
      });
    }, o);
}
const focused = (page: Page): Promise<string> => page.evaluate(() => document.querySelector('.f')?.textContent ?? '');

test('Controller: Menue, Laufen, Blick, Licht, Karte und Pause', async ({ page }) => {
  const set = await pad(page);
  await open(page);
  await page.evaluate(() => window.__game.freeze(false));
  // Steuerkreuz bewegt die Auswahl, A oeffnet, B geht zurueck
  const first = await focused(page);
  await set({ press: [13] });
  await expect.poll(() => focused(page)).not.toBe(first);
  await set({});
  await play(page, 1);
  await page.evaluate(() => window.__game.freeze(false));
  const a = await state(page);
  await set({ axes: [0, -1, 0, 0] });
  await expect
    .poll(async () => {
      const b = await state(page);
      return Math.hypot(b.x! - a.x!, b.z! - a.z!);
    })
    .toBeGreaterThan(0.5);
  await set({});
  const yaw = (): Promise<number> => page.evaluate(() => window.__game.app.session!.player.yaw);
  const y0 = await yaw();
  await set({ axes: [0, 0, 1, 0] });
  await expect.poll(async () => (await yaw()) - y0).toBeLessThan(-0.2);
  await set({ press: [2] });
  await expect.poll(async () => (await state(page)).light).toBe(true);
  await set({});
  await expect.poll(() => page.evaluate(() => window.__game.app.input.device)).toBe('pad');
  await set({ press: [8] });
  await expect.poll(async () => (await state(page)).map !== null).toBe(true);
  await set({});
  await page.waitForTimeout(400);
  await set({ press: [9] });
  await expect.poll(async () => (await state(page)).state).toBe('PAUSED');
  await set({});
});

test('Fokusverlust pausiert und laesst keine Taste haengen; Pause haelt die Spielzeit an', async ({ page }) => {
  await open(page);
  await play(page, 1);
  await page.evaluate(() => window.__game.freeze(false));
  await page.keyboard.down('w');
  await expect.poll(async () => (await state(page)).time).toBeGreaterThan(0.2);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  const speed = (): Promise<number> => page.evaluate(() => window.__game.app.session!.player.speed);
  await expect.poll(speed).toBeLessThan(0.05);
  await page.evaluate(() => window.__game.app.pause());
  await page.waitForTimeout(200);
  const t = (await state(page)).time;
  await page.waitForTimeout(1200);
  expect((await state(page)).time).toBe(t);
  await page.evaluate(() => window.__game.app.resume());
  await expect.poll(async () => (await state(page)).time).toBeGreaterThan(t);
});

test('Tastenbelegung laesst sich aendern und wirkt', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.tab', { hasText: 'Steuerung' }).click();
  const row = page.locator('.opt', { hasText: 'Karte' }).first();
  await row.getByRole('button').first().click();
  await page.keyboard.press('k');
  await expect(page.locator('.opt', { hasText: 'Karte' }).first()).toContainText('K');
  await play(page, 1);
  await page.keyboard.press('k');
  await expect.poll(async () => (await state(page)).map !== null).toBe(true);
});

test.describe('Touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 640, height: 300 } });
  test('Bedienfelder erscheinen; Lampe, Karte und Pause reagieren auf Antippen', async ({ page }) => {
    await open(page);
    await play(page, 1);
    await page.evaluate(() => window.__game.freeze(false));
    await page.touchscreen.tap(320, 100);
    await expect(page.locator('.touch')).toHaveClass(/on/);
    // Echte Beruehrung auf die Bildschirmposition des Knopfs
    const tap = async (label: string): Promise<void> => {
      const b = (await page.locator('.tb', { hasText: label }).boundingBox())!;
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    };
    await tap('Karte');
    await expect.poll(async () => (await state(page)).map !== null).toBe(true);
    await tap('Lampe');
    await expect.poll(async () => (await state(page)).light).toBe(true);
    await tap('II');
    await expect.poll(async () => (await state(page)).state).toBe('PAUSED');
  });
});
