import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 50000,
  use: { baseURL: process.env.APP_URL || 'http://127.0.0.1:5178/', channel: 'chrome', headless: true },
})
