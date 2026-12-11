import { defineConfig } from '@playwright/test';

/**
 * Tests E2E : interface Vue réelle (Vite, port 5173) + API réelle sur une base
 * MongoDB éphémère (backend/test/support/e2e-server.mjs). Aucun test ne touche
 * la base de démonstration `tasktimer`.
 */
export default defineConfig({
  testDir: './e2e/tests',
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
    // Chromium complet installé par `npx playwright install chromium` : évite de
    // dépendre du paquet headless-shell, téléchargé séparément.
    channel: 'chromium',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  webServer: [
    {
      command: 'node backend/test/support/e2e-server.mjs',
      url: 'http://localhost:3000/api/tasks',
      reuseExistingServer: false,
      timeout: 60000,
      stdout: 'pipe',
      stderr: 'pipe'
    },
    {
      command: 'npm --prefix frontend run dev -- --port 5173 --strictPort',
      url: 'http://localhost:5173',
      reuseExistingServer: false,
      timeout: 120000,
      stdout: 'pipe',
      stderr: 'pipe'
    }
  ]
});
