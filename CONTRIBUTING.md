# Develop the SchoolSoft web app

Use Node.js 24 and the pnpm version in [package.json](package.json). The Playwright configuration expects the real API in a sibling `backend` directory. You can set `SCHOOLSOFT_BACKEND_PATH` for a different checkout. [API repository](https://github.com/KardanDev/schoolsoft-backend)

## Start work

1. Open or select the Linear issue. Use the same issue in both repositories when a change affects an API contract.
2. Sync the active release branch and create an issue branch such as `sch-123/show-the-current-organization`.
3. Follow the [local setup](README.md#run-locally) to install both checkouts and start the workspace.

~~~sh
git fetch origin
git switch -c sch-123/show-the-current-organization origin/release/phase-1a
pnpm install --frozen-lockfile
pnpm dev:workspace
~~~

Open `http://localhost:3000`. Local email preview lets you verify the dashboard without sending mail.

The registered school link works at `/s/<subdomain>` on the shared host and at `<subdomain>.localhost:3000` locally. Use the school link from the workspace once you create or seed an organization. Subdomain sessions are scoped to the host where you sign in. Existing `/org/<slug>` links continue on the shared host.

The hosted preview uses paths on the default Vercel host. Configure `SCHOOL_PORTAL_DOMAIN` only after an owned wildcard domain is attached to the project and `WEB_ORIGIN` belongs to that domain. Keep the Vercel and Cloud Run gateway configuration in sync for that environment.

## Verify the change

| Change | Evidence to collect |
| --- | --- |
| Web code, server actions or config | Run `pnpm run check` for lint, types, unit tests and the production build. |
| Authentication or workspace flow | Run Playwright with the real API and disposable PostgreSQL and Redis. Cover loading and error states relevant to the change. |
| Tenant data, mutations or query keys | Exercise another organization or account. Verify the server asks the API to authorize each request. |
| UI layout or forms | Review keyboard navigation and representative mobile and desktop viewports. Add screenshots to the PR when they help review. |
| API contract in flight | Test the web and API commits together and record those SHAs in both PRs. |

From the API checkout, bring up the disposable data stores, apply migrations and build the API. Stop any development servers using ports 3000 and 4000 before running Playwright. From the web checkout:

~~~sh
pnpm run check
pnpm exec playwright install chromium
pnpm test:e2e
~~~

The `browser` job performs the same test on pull requests, using backend `dev` for dev builds, the matching backend release branch for release PRs, and `main` for production. For coordinated work, run **Web CI and Vercel** manually, select the web branch, and set the optional `backend_ref` to the API branch or commit. Use the browser job summary to confirm both commit SHAs. A run with an explicit API ref is a compatibility check. A push to `dev` can deploy only to dev. A push to `main` can deploy production. [Web workflow](.github/workflows/ci-cd.yml)

### Measure mobile sign-in

Run `node scripts/measure-sign-in.mjs https://schoolsoft-dev.vercel.app 5` after installing Chromium with Playwright. For a local comparison, give it the URL of a running production build. Each sample uses a fresh browser context and a disabled browser cache at 390 × 844, 1.6 Mbps down, 768 kbps up and 300 ms latency. The budget is below 3 seconds median Largest Contentful Paint (LCP) in both English and European Portuguese. The script also reports full load time and transferred JavaScript. Keep individual samples when reporting cold server outliers.

## Preview a task

Merge the issue branch into `dev` locally and push the resulting integration commit. That push deploys the preview after CI. Open the review PR from the original issue branch to `release/phase-1a`. Keep independent preview work out of the release by promoting individual task PRs.

For related changes, use a GitHub PR stack rooted in `release/phase-1a`. Base each child branch and PR on the layer below so it can use the parent work while keeping its own review diff. Integrate and verify ready layers on `dev` in order. The project owner lands the stack into the release branch.

~~~sh
git fetch origin
git switch dev
git pull --ff-only origin dev
git merge --no-ff sch-123/your-task
git push origin dev
~~~

## Commit and open a pull request

- Enable the repository’s staged whitespace check once per clone with `git config core.hooksPath .githooks`.
- Review the diff and stage only the intended files. Use an imperative commit title, for example `Show the current organization in the dashboard`. Include context in the commit body for changes that need it.
- Open a PR against `release/phase-1a` with `Refs SCH-123` in its body using the [PR template](.github/pull_request_template.md). Link the issue and any paired API PR. Record verification, rollout order and any configuration changes. Keep credentials, .env files and production account information out of commits and screenshots.
- Wait for the `verify` and `browser` checks and address review feedback. Leave the PR for the owner to merge. The owner promotes the release branch to `main`. Dependabot PRs follow these same checks.
- Ship backward-compatible API changes before a web app that depends on them. Retire old API behavior in a subsequent release.

See the [release and incident runbook](docs/RELEASES.md) and the [SchoolSoft web lifecycle skill](.agents/skills/schoolsoft-web-lifecycle/SKILL.md).
