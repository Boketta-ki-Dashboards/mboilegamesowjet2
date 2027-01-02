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
  // Ohne Grafikkarte uebersetzt das erste Bild die Shader; auf ausgelasteten Rechnern dauert das ueber 20 s
  await expect(hud).not.toHaveClass(/off/, { timeout: 60_000 });
  await page.keyboard.press('m');
  await expect(page.locator('.map')).toHaveClass(/on/);
  await page.keyboard.press('m');
  await expect(page.locator('.map')).not.toHaveClass(/on/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.scr')).toContainText('Angehalten');
  await page.keyboard.press('Escape');
  await expect(hud).not.toHaveClass(/off/);
});

test('Vorspann: ein einziges Esc genuegt, auch wenn der Browser damit nur die Maus freigibt', async ({ page }) => {
  await page.addInitScript(() => {
    // Gesperrte Maus nachbilden: Esc erreicht die Seite dann nicht als Taste, sondern nur als Ende der Sperre
    let on: Element | null = null;
    Object.defineProperty(document, 'pointerLockElement', { get: () => on });
    const tell = (): boolean => document.dispatchEvent(new Event('pointerlockchange'));
    Element.prototype.requestPointerLock = () => {
      on = document.querySelector('#view');
      tell();
      return Promise.resolve();
    };
    document.exitPointerLock = () => {
      on = null;
      tell();
    };
  });
  await page.goto('');
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'Neue Kampagne' }).click();
  await page.locator('.choice').first().click();
  await page.locator('.narrow .btn.main').click();
  await expect(page.locator('.obj b')).toHaveText('Workuta', { timeout: 60_000 });
  await expect(page.locator('.hud')).toHaveClass(/off/);
  await page.evaluate(() => document.exitPointerLock());
  // Der ganze Vorspann dauert hier ohne Grafikkarte weit laenger als diese Frist
  await expect(page.locator('.hud')).not.toHaveClass(/off/, { timeout: 5_000 });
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
  // Zehn Kapitel und die versiegelte Akte; sie verraet weder Namen noch Bild
  await expect(page.locator('.card')).toHaveCount(11);
  await expect(page.locator('.card.lock')).toHaveCount(9);
  await expect(page.locator('.card.sealed')).not.toContainText(/Kasan|Казань/);
  for (const q of ['.card.lock', '.card.sealed']) {
    await page.locator(q).first().click();
    await expect(page.locator('.load')).toHaveCount(0);
    await expect(page.locator('.card')).toHaveCount(11);
  }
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
