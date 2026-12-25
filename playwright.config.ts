import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4173', timezoneId: 'America/New_York', launchOptions: { executablePath: process.env.CHROMIUM_PATH } },
  // Ignores any names in .env.local, so the tests don't depend on them.
  webServer: { env: { VITE_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_URL: '', VITE_WELCOME_NAME: 'Asha', VITE_WELCOME_GREETING: '', VITE_WELCOME_FROM: 'Ravi' }, command: 'npx vite build && npx vite preview --port 4173', url: 'http://localhost:4173', reuseExistingServer: true },
  projects: [
    // iPhone size and touch input. Chromium by default so one browser download is enough.
    { name: 'phone', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', browserName: 'chromium' } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } } },
  ],
})
