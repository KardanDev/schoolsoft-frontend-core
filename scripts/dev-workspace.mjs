import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";
import concurrently from "concurrently";

const web = resolve(import.meta.dirname, "..");
const api = resolve(web, process.env.SCHOOLSOFT_BACKEND_PATH || "../backend");
const database = "postgresql://schoolsoft:schoolsoft@127.0.0.1:54329/schoolsoft";
const redis = "redis://127.0.0.1:56379";
const webOrigin = "http://localhost:3000";
const apiOrigin = "http://localhost:4000";

function localEnv(directory, update = (example) => example) {
  const filename = join(directory, ".env.local");
  if (!existsSync(filename)) {
    const example = readFileSync(join(directory, ".env.example"), "utf8");
    writeFileSync(filename, update(example), { flag: "wx", mode: 0o600 });
  }
  return { ...process.env, ...parseEnv(readFileSync(filename, "utf8")) };
}

async function main() {
  if (!existsSync(join(api, "compose.yaml"))) {
    throw new Error("Clone the SchoolSoft API next to web or set SCHOOLSOFT_BACKEND_PATH.");
  }
  if (!existsSync(join(api, "node_modules", "prisma"))) {
    throw new Error("Run pnpm install --frozen-lockfile in the API checkout first.");
  }

  const apiEnv = localEnv(api, (example) =>
    example.replace(
      "replace-with-at-least-32-random-characters",
      randomBytes(48).toString("base64url"),
    ),
  );
  const webEnv = localEnv(web);
  if (apiEnv.DATABASE_URL !== database || apiEnv.REDIS_URL !== redis) {
    throw new Error("Use the PostgreSQL and Redis addresses in the API .env.example for workspace mode.");
  }
  const secret = apiEnv.BETTER_AUTH_SECRET ?? "";
  if (secret.length < 32 || secret === "replace-with-at-least-32-random-characters") {
    throw new Error("Set a random BETTER_AUTH_SECRET of at least 32 characters in the API .env.local.");
  }
  if (apiEnv.API_GATEWAY_KEY !== webEnv.API_GATEWAY_KEY) {
    throw new Error("Use the same optional API_GATEWAY_KEY in both .env.local files.");
  }

  const localApiEnv = {
    ...apiEnv,
    APP_ENV: "development",
    PORT: "4000",
    WEB_ORIGIN: webOrigin,
    ALLOW_SIGNUP: "true",
    EMAIL_MODE: "preview",
    MIGRATION_DATABASE_URL: database,
  };
  const apiCommand = { cwd: api, env: localApiEnv, stdio: "inherit" };
  execSync("docker compose up --detach --wait --wait-timeout 90", {
    cwd: api,
    stdio: "inherit",
  });
  execSync("pnpm db:migrate:deploy", apiCommand);
  execSync("pnpm db:generate", apiCommand);

  console.log(`SchoolSoft web at ${webOrigin} · API at ${apiOrigin}`);
  await concurrently(
    [
      { name: "api", command: "pnpm start:dev", cwd: api, env: localApiEnv },
      {
        name: "web",
        command: "pnpm dev --port 3000 --hostname localhost",
        cwd: web,
        env: { ...webEnv, API_ORIGIN: apiOrigin, WEB_ORIGIN: webOrigin },
      },
    ],
    { killOthersOn: ["failure", "success"] },
  ).result.catch(() => {
    process.exitCode = 1;
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
