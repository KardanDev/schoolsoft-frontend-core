# Web releases and recovery

The Vercel project is `ember-dev/schoolsoft`. Set `WEB_ORIGIN` to the canonical production address in Vercel and in the Cloud Run API. The browser talks to Vercel. The Next.js server uses `API_ORIGIN` and the server-only gateway credential to reach Cloud Run. [SchoolSoft web](https://schoolsoft-three.vercel.app) · [Vercel project](https://vercel.com/ember-dev/schoolsoft)

## Preview in dev

A push to `dev` runs the frontend checks against backend `dev` and deploys the `ember-dev/schoolsoft-dev` Vercel project. Use [SchoolSoft dev](https://schoolsoft-dev.vercel.app) and synthetic test accounts. The GitHub `dev` environment sets `DEV_VERCEL_PROJECT_ID` and `DEV_WEB_ORIGIN` and uses the scoped `VERCEL_DEV_TOKEN` secret. The dev Vercel project has its own `WEB_ORIGIN`, Cloud Run dev `API_ORIGIN` and sensitive `API_GATEWAY_KEY`.

Open task PRs to `release/phase-1a`. The owner merges task PRs and promotes the release branch into `main` when production is ready.

## Configure releases

Use GitHub Actions as the production release owner. Keep Vercel Git auto-deploy disabled when this workflow owns production. The web repository uses the `production` Actions environment for deploy jobs. Keep the environment restricted to `main`.

| Setting | Where it is used |
| --- | --- |
| `SCHOOLSOFT_BACKEND_REPOSITORY` | Repository variable for the API checkout required by the browser job. |
| `SCHOOLSOFT_BACKEND_REF` | Optional baseline API ref. Leave it unset to test against the released API branch, `main`. |
| `SCHOOLSOFT_BACKEND_READ_TOKEN` | Optional read credential for a private API checkout. A public API uses the workflow’s GitHub token. |
| `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `WEB_ORIGIN` | Repository variables for the Vercel project and post-release smoke tests. |
| `VERCEL_TOKEN` | GitHub Actions secret for the Vercel deployment credential. An environment secret is scoped to the production job. Repository secrets also work. |
| `ENABLE_PRODUCTION_DEPLOY` | Repository variable. Set to `true` after the Vercel release credential and production variables are ready. |

Vercel production settings include `API_ORIGIN`, `WEB_ORIGIN` and `API_GATEWAY_KEY`. Match the gateway credential to the API Secret Manager version. For web reporting, set `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN`. For source maps, set `SENTRY_ORG` and `SENTRY_PROJECT` in Vercel production settings and add `SENTRY_AUTH_TOKEN` as a GitHub Actions secret. Prefer the `production` environment to scope the secret to deployment jobs. A repository secret also works. The release job builds the app and uploads source maps from the GitHub runner. Any build with changed public environment variables needs a new deployment.

## Release a change

The release job requires `verify` and `browser` on `main`. It builds using production settings, stages the deployment without assigning the production domain, and checks the candidate sign-in page. It then promotes the candidate through the Vercel project API, confirms the production domain points to that deployment, checks the canonical sign-in page and verifies HTTP 401 for a signed-out dashboard request. The Actions summary records the candidate URL and the commit. [Web workflow](../.github/workflows/ci-cd.yml) · [Release script](../scripts/deploy-vercel.sh)

For a change that depends on an API rollout, confirm the new API revision is already serving. Use an authorized test account on the canonical web URL for full sign-in, tenant switching and notification checks as applicable. Check the relevant Sentry project and Vercel logs for errors after release.

## Diagnose or roll back

1. Open the Actions step that failed. For a browser failure, download the Playwright report and trace. For a Vercel candidate failure, inspect the candidate build or runtime logs before retrying.
2. If pre-promotion smoke failed, identify the issue and rerun against current `main`. Traffic stays on the existing deployment until promotion.
3. If a production regression needs a rollback, check whether the previous web deployment still works with the serving API. Use **Instant Rollback** in Vercel or run `vercel rollback` from a checkout linked to the correct project. Verify the canonical sign-in page and the affected tenant flow. Record the deployment and timing in Linear. [Vercel rollback](https://vercel.com/docs/deployments/rollback-production-deployment)

An API rollback is independent of the Vercel rollback. Confirm which layer is failing before changing either deployment. [SchoolSoft API release runbook](https://github.com/KardanDev/schoolsoft-backend/blob/main/docs/RELEASES.md)
