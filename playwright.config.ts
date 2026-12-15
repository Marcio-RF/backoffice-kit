import { defineConfig } from "@playwright/test"

// PW_PORT lets parallel worktrees run the suite side by side.
const port = Number(process.env.PW_PORT ?? 3100)

export default defineConfig({
  testDir: "./tests",
  reporter: "list",
  // A busy machine (parallel builds, many workers) makes the app slow, not wrong: give the assertions room.
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    viewport: { width: 375, height: 812 },
  },
  projects: [
    // Everything that only reads the example's 2,000 orders (and the screenshots).
    { name: "read", testIgnore: /mutations\.spec\.ts/ },
    // Creates and deletes orders on the shared fake server, so it runs after the rest.
    { name: "mutations", testMatch: /mutations\.spec\.ts/, dependencies: ["read"] },
  ],
  webServer: {
    command: `pnpm build && pnpm start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 300_000,
  },
})
