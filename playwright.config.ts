import { defineConfig, devices } from '@playwright/test'

const isCi = Boolean(process.env.CI)
const url = 'http://localhost:4173'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  reporter: isCi ? 'github' : 'list',
  use: { baseURL: url, trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'phone', use: devices['Pixel 7'] },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url,
    reuseExistingServer: !isCi,
  },
})
