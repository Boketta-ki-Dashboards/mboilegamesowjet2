import { defineConfig, devices } from '@playwright/test';
/** Prueft den Produktions-Build (dist) ueber `vite preview`; vorher `npm run build` ausfuehren. */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  timeout: 150_000,
  expect: { timeout: 20_000 },
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
  use: {
    baseURL: 'http://localhost:4173/',
    viewport: { width: 480, height: 300 },
    screenshot: 'only-on-failure',
    // Klicks warten auf zwei ruhige Bilder; ohne Grafikkarte kann das erste Bild laenger als 20 s brauchen
    actionTimeout: 60_000,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 480, height: 300 },
        locale: 'de-DE',
        launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
      },
    },
    // Weitere Browser-Engines nur auf Anforderung: E2E_ENGINES=1 (eigener CI-Auftrag)
    ...(process.env.E2E_ENGINES
      ? [
          {
            name: 'firefox',
            use: {
              ...devices['Desktop Firefox'],
              viewport: { width: 480, height: 300 },
              locale: 'de-DE',
              // Ohne Bildschirm hat Firefox kein WebGL: im CI laeuft er sichtbar unter xvfb
              headless: false,
              launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } },
            },
          },
          { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 480, height: 300 }, locale: 'de-DE' } },
        ]
      : []),
  ],
  webServer: { command: 'npm run preview', url: 'http://localhost:4173/', reuseExistingServer: !process.env.CI, timeout: 30_000 },
});
