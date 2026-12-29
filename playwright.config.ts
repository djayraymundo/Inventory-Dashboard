import { defineConfig } from "@playwright/test";

// Runs a production build against tests/e2e/supabase.mjs, never a real Supabase project.
// These values win over .env.local, and the build uses them too.
const env = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:55480",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
};

export default defineConfig({
  testDir: "tests/e2e",
  // One database shared by all tests, so they run in order.
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    // The Chrome already installed on this computer, cut off from every other address.
    channel: "chrome",
    launchOptions: { args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1"] },
    trace: "retain-on-failure",
  },
  // reuseExistingServer stays off: a server that is already running may be using the live database.
  webServer: [
    { command: "node tests/e2e/supabase.mjs", url: "http://127.0.0.1:55480/ready", reuseExistingServer: false },
    {
      command: "npx next build && npx next start -p 3100",
      url: "http://localhost:3100/welcome",
      env,
      timeout: 240_000,
      reuseExistingServer: false,
    },
  ],
});
