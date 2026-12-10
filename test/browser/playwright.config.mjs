import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.ECONSOLVE_TEST_PORT ?? 43178);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('ECONSOLVE_TEST_PORT must be a port between 1024 and 65535');
}
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: '.',
  testMatch: 'invitations.spec.mjs',
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: { baseURL, browserName: 'chromium', serviceWorkers: 'block', reducedMotion: 'reduce' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile-320', use: { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: 'node scripts/build.mjs && node scripts/preview.mjs',
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    env: { PORT: String(port) },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
