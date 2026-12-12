# SchoolSoft web

Next.js App Router frontend with the default HeroUI theme and Lucide icons. The sample workspace covers account access, organization creation and switching, a member count, role display, and a gated test email action. TanStack Form handles form state, TanStack Query refreshes tenant-scoped data, and next-safe-action validates mutations.

Use the [contribution guide](CONTRIBUTING.md) for local checks, commits, pull requests and API compatibility testing. The [release runbook](docs/RELEASES.md) covers Vercel and recovery.

## Run locally

Use Node.js 24, pnpm 12.23.0 and Docker with Compose. Clone both repositories into a shared directory:

~~~sh
git clone https://github.com/KardanDev/schoolsoft-backend.git backend
git clone https://github.com/KardanDev/schoolsoft-frontend-core.git web
pnpm --dir backend install --frozen-lockfile
pnpm --dir web install --frozen-lockfile
cd web
pnpm dev:workspace
~~~

Use the same release or dev branch in both checkouts if you are testing work in flight. `pnpm dev:workspace` creates missing local env files with a random Better Auth secret, starts PostgreSQL and Redis, applies the API migrations and starts both apps in watch mode. It uses the local Compose database and email preview. Press Ctrl+C to stop the apps and confirm the batch prompt if Windows displays one. Stop the data stores with `docker compose down` in the API checkout. Set `SCHOOLSOFT_BACKEND_PATH` if the API checkout is elsewhere.

For a custom configuration, run the [API setup](https://github.com/KardanDev/schoolsoft-backend#run-locally) and `pnpm dev` separately. Copy [.env.example](.env.example) to `.env.local` and match `WEB_ORIGIN` and the optional gateway key to the API.

Open `http://localhost:3000`. Sign in with the email identifier of an existing account. For local use, [seed an account in the API database](https://github.com/KardanDev/schoolsoft-backend#seed-local-accounts). Open a school from **All schools**, its `/s/<subdomain>` link, or its local school hostname when configured.

Browser requests use the same web origin. Next.js forwards only the used auth routes, keeps the session cookie HTTP-only, and calls the API from the server. The organization dashboard renders from a private server request. Its browser refresh uses a query key scoped by the account and tenant. The underlying API checks the current role on every write.

The shared `WorkspaceShell` supplies the desktop sidebar, mobile navigation, account controls and language selector. Render it after the server authorizes the workspace, and add navigation destinations as their protected routes become available. Keep account and school context separate so links also work on school hostnames.

## Component reference

Open `/design-system` to preview the default HeroUI theme and an example school brand. Use `SchoolBrandScope` at a school layout boundary with an optional six-digit hex accent and a local raster logo under `/school-logos/`. The scope chooses readable button text and preserves the default theme outside that school. The reference uses sample content.

The sign-in screen uses English by default and supports European Portuguese. Add a language dictionary in [`lib/i18n/messages`](lib/i18n/messages) and register it in [`lib/i18n/index.ts`](lib/i18n/index.ts). The language preference follows the browser. Use the shared date and number formatters for localized values.

## Verify

~~~sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
~~~

Build the backend and migrate the local Compose database before running Playwright. Stop any dev servers listening on ports 3000 and 4000. Playwright starts both apps using test configuration and runs through them in Chromium. Use a disposable database for this suite. Set `SCHOOLSOFT_BACKEND_PATH` if the API checkout is somewhere other than `../backend`.

## Deploy to Vercel

Create a Vercel project with Next.js and Node.js 24. Set its production variables `API_ORIGIN` to the Cloud Run URL, `WEB_ORIGIN` to the canonical HTTPS web origin, and `API_GATEWAY_KEY` to the same value as Secret Manager. Use origins without trailing slashes.

Set `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` for server and browser error reporting. Follow the [web release runbook](docs/RELEASES.md#configure-releases) to enable source map uploads during the production build. Sentry excludes request contents and credentials from events.

The [GitHub Actions workflow](.github/workflows/ci-cd.yml) runs lint, types, unit tests and the Next.js build. Configure these repository variables and secrets for the browser and release jobs:

| Name | Configuration |
| --- | --- |
| `SCHOOLSOFT_BACKEND_REPOSITORY` | Backend repository in `owner/name` form. |
| `SCHOOLSOFT_BACKEND_REF` | Optional branch or ref for the browser tests. Defaults to `main`. |
| `SCHOOLSOFT_BACKEND_READ_TOKEN` | Read-only repository token if the web workflow needs access to a private backend. |
| `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` | Repository variables for the Vercel account or team and project. |
| `VERCEL_TOKEN` | Deployment token stored as a secret in the GitHub `production` environment. |
| `WEB_ORIGIN` | Repository variable used by the post-deploy smoke test. |
| `ENABLE_PRODUCTION_DEPLOY` | Repository variable. Set it to `true` after configuration. |

Use `main` as the release branch. Disable Vercel’s automatic Git deployment for the project when this workflow owns releases. The Vercel release runs after the web checks and the browser job with the real API pass. It checks a production candidate before assigning the live domain. [Vercel external pipelines](https://vercel.com/docs/git/external-pipelines)
