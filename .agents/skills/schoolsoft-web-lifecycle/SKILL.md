---
name: schoolsoft-web-lifecycle
description: Use when developing, testing, committing, reviewing, releasing, or recovering changes in the SchoolSoft Next.js web repository, including compatibility testing with the SchoolSoft API.
---

# SchoolSoft web lifecycle

- Use the active issue and [contribution guide](../../../CONTRIBUTING.md) for the branch, test selection, commits and PR. Check which API checkout the browser suite will start.
- Run `pnpm run check` for ordinary changes. Use Playwright with the real API for auth, organization switching, query or mutation changes. Test at relevant viewports for UI changes.
- Keep authenticated requests server-side where expected and maintain account and tenant scoping in query keys. Test the API boundary for tenant access, even when the UI hides the action.
- For paired API work, run **Web CI and Vercel** against the proposed web branch and set `backend_ref` to the API branch or SHA. Record both SHAs. Include the compatible API-first release order in the [PR template](../../../.github/pull_request_template.md).
- For deployment or recovery, read the [release runbook](../../../docs/RELEASES.md). Check GitHub gates, the exact Vercel deployment, the candidate smoke test and the canonical production response. Keep deployment credentials in the configured secret store.
