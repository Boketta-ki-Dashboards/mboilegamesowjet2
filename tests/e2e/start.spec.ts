import { expect, test } from './game';

/** Echter Start ohne Testadapter, mit Maus und Tastatur. */
test('Start: Splash, Menue, neue Kampagne, Warnung, Intro ueberspringen, Karte, Pause, Menue', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('.splash')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('.menu')).toBeVisible();
  await expect(page.locator('.menu .brand')).toContainText('Vorkuta');
  // Menue nur mit der Tastatur bedienen
  await page.getByRole('button', { name: 'Neue Kampagne' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.choice')).toHaveCount(3);
  await page.locator('.choice').first().click();
  await expect(page.getByText('Workuta', { exact: false }).or(page.locator('.narrow h2')).first()).toBeVisible();
  await page.locator('.narrow .btn.main').click();
  await expect(page.locator('.load')).toBeVisible();
  // Intro laeuft: Stadtname sichtbar, HUD aus
  await expect(page.locator('.obj b')).toHaveText('Workuta', { timeout: 60_000 });
  await page.keyboard.press('Escape');
  const hud = page.locator('.hud');
  await expect(hud).toBeVisible();
  await expect(hud).not.toHaveClass(/off/);
  await page.keyboard.press('m');
  await expect(page.locator('.map')).toHaveClass(/on/);
  await page.keyboard.press('m');
  await expect(page.locator('.map')).not.toHaveClass(/on/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.scr')).toContainText('Angehalten');
  await page.keyboard.press('Escape');
  await expect(hud).not.toHaveClass(/off/);
});

test('Einstellungen bleiben nach dem Neuladen erhalten, Sprache wechselt sofort', async ({ page }) => {
  await page.goto('?test=1');
  await expect(page.locator('.menu')).toBeVisible();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('button', { name: 'New campaign' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'New campaign' })).toBeVisible();
  await page.getByRole('button', { name: 'Русский' }).click();
  await expect(page.getByRole('button', { name: 'Новая кампания' })).toBeVisible();
});

test('gesperrte Kapitel lassen sich nicht starten', async ({ page }) => {
  await page.goto('?test=1');
  await page.getByRole('button', { name: 'Kapitel auswählen' }).click();
  await expect(page.locator('.card')).toHaveCount(10);
  await expect(page.locator('.card.lock')).toHaveCount(9);
  await page.locator('.card.lock').first().click();
  await expect(page.locator('.load')).toHaveCount(0);
  await expect(page.locator('.card')).toHaveCount(10);
});

test('beschaedigter Spielstand blockiert den Start nicht', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('vorkuta1976.save', '{kaputt'));
  await page.goto('?test=1');
  await expect(page.locator('.menu .warn')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Neue Kampagne' })).toBeVisible();
});

test('laeuft ohne nutzbaren Speicher', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('gesperrt');
    };
  });
  await page.goto('?test=1');
  await expect(page.getByRole('button', { name: 'Neue Kampagne' })).toBeVisible();
});
