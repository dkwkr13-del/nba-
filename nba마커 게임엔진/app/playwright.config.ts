import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
const executablePath =
  process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
export default defineConfig({
  testDir: 'e2e',
  timeout: 90000,
  expect: { timeout: 15000 },
  workers: 2,
  use: {
    baseURL: 'http://127.0.0.1:4381',
    launchOptions: { executablePath, args: ['--disable-dev-shm-usage'] },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: process.env.PLAYWRIGHT_BUILD
      ? 'npm run preview -- --host 127.0.0.1 --port 4381 --strictPort --bypass-lock'
      : 'npm run dev -- --host 127.0.0.1 --port 4381 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4381',
    reuseExistingServer: !process.env.CI,
  },
})
