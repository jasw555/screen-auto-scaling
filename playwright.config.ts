/** 独立 Vite 端口，浏览器只访问当前示例服务。 */
import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5317';
export default defineConfig({
  testDir: './tests/browser',
  reporter: 'list',
  workers: 2,
  use: {
    channel: process.platform === 'win32' ? 'chromium' : undefined,
    baseURL,
    viewport: { width: 1440, height: 900 },
  },
  webServer: { command: 'pnpm dev --host 127.0.0.1 --port 5317 --strictPort', url: baseURL },
});
