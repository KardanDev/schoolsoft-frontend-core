<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## SchoolSoft development

Use [`schoolsoft-web-lifecycle`](.agents/skills/schoolsoft-web-lifecycle/SKILL.md) for repo-specific development, commits, PRs, and releases. See [CONTRIBUTING.md](CONTRIBUTING.md) for commands and checks. Merge task branches into `dev` for preview, open task PRs to `release/phase-1a`, and leave release and production merges to the owner.

Use `Select` from `@heroui/react` for all user-facing select fields. Do not author native `<select>` controls.

Apply the frontend UI engineering and design taste skills to UI changes. Review the rendered experience at narrow phone and desktop widths in English and European Portuguese. Check text wrapping, touch targets and keyboard focus.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
