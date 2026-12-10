import path from "node:path";
import { defineConfig } from "@playwright/test";

const backendPath = path.resolve(process.env.SCHOOLSOFT_BACKEND_PATH ?? "../backend");
const webPort = process.env.SCHOOLSOFT_TEST_WEB_PORT ?? "3000";
const apiPort = process.env.SCHOOLSOFT_TEST_API_PORT ?? "4000";
const webOrigin = `http://localhost:${webPort}`;
const apiOrigin = `http://localhost:${apiPort}`;
const gatewayKey = "browser-tests-only-gateway-key-at-least-32-characters";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: webOrigin,
    browserName: "chromium",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      name: "NestJS",
      command: "node --import ./dist/instrument.js dist/main.js",
      cwd: backendPath,
      url: `${apiOrigin}/health/ready`,
      timeout: 60_000,
      env: {
        APP_ENV: "test",
        PORT: apiPort,
        DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://schoolsoft:schoolsoft@127.0.0.1:54329/schoolsoft",
        REDIS_URL: process.env.REDIS_URL ?? "redis://127.0.0.1:56379",
        BETTER_AUTH_SECRET: "browser-tests-only-secret-with-at-least-32-characters",
        EMAIL_MODE: "preview",
        WEB_ORIGIN: webOrigin,
        API_GATEWAY_KEY: gatewayKey,
        SENTRY_DSN: "",
      },
    },
    {
      name: "Next.js",
      command: `node node_modules/next/dist/bin/next start --port ${webPort}`,
      url: webOrigin,
      timeout: 60_000,
      env: { API_ORIGIN: apiOrigin, WEB_ORIGIN: webOrigin, API_GATEWAY_KEY: gatewayKey, SENTRY_DSN: "" },
    },
  ],
});
