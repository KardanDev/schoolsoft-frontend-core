# Develop the SchoolSoft web app

Use Node.js 24 and the pnpm version in [package.json](package.json). The Playwright configuration expects the real API in a sibling `backend` directory. You can set `SCHOOLSOFT_BACKEND_PATH` for a different checkout. [API repository](https://github.com/KardanDev/schoolsoft-backend)

## Start work

1. Open or select the Linear issue. Use the same issue in both repositories when a change affects an API contract.
2. Sync `main` and create a short-lived branch, for example `ss-123/show-the-current-organization`.
3. Start the API and its local data stores. Copy [.env.example](.env.example) to `.env.local` if you need a local configuration. Match `WEB_ORIGIN` and the optional API gateway key to the API setup.

~~~sh
git switch main
git pull --ff-only
git switch -c ss-123/show-the-current-organization
pnpm install --frozen-lockfile
pnpm dev
~~~

Open `http://localhost:3000`. Local email preview lets you verify the dashboard without sending mail. Use workspace URLs such as `/org/<slug>` for tenant navigation.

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

The `browser` job performs the same test on pull requests, using the configured backend repo and its `main` by default. For coordinated work, run **Web CI and Vercel** manually, select the web branch, and set the optional `backend_ref` to the API branch or commit. Use the browser job summary to confirm both commit SHAs. A run with an explicit API ref is a compatibility check. Only the regular checks for `main` can lead to a production release. [Web workflow](.github/workflows/ci-cd.yml)

## Commit and open a pull request

- Review the diff and stage only the intended files. Use an imperative commit title, for example `Show the current organization in the dashboard`. Include context in the commit body for changes that need it.
- Open a PR against `main` using the [PR template](.github/pull_request_template.md). Link the issue and any paired API PR. Record verification, rollout order and any configuration changes. Keep credentials, .env files and production account information out of commits and screenshots.
- Wait for the `verify` and `browser` checks and address review feedback. Use squash merge for issue-sized changes. Dependabot PRs follow these same checks.
- Ship backward-compatible API changes before a web app that depends on them. Retire old API behavior in a subsequent release.

See the [release and incident runbook](docs/RELEASES.md) and the [SchoolSoft web lifecycle skill](.agents/skills/schoolsoft-web-lifecycle/SKILL.md).
