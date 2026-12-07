#!/usr/bin/env bash
set -euo pipefail

: "${VERCEL_ORG_ID:?}" "${VERCEL_PROJECT_ID:?}" "${WEB_ORIGIN:?}"
: "${VERCEL_TOKEN:?Configure the GitHub Actions VERCEL_TOKEN secret.}"
: "${GITHUB_SHA:?}" "${GITHUB_STEP_SUMMARY:?}"

require_current_main() {
  local main_sha
  main_sha=$(git ls-remote --exit-code origin refs/heads/main | cut -f1)
  if [[ "$main_sha" != "$GITHUB_SHA" ]]; then
    printf 'Skipping the release because main has advanced beyond %s.\n' "$GITHUB_SHA" >> "$GITHUB_STEP_SUMMARY"
    exit 0
  fi
}

check_sign_in_page() {
  if ! grep -Fq 'Access your SchoolSoft organizations.' <<< "$1"; then
    printf 'The smoke test did not find the SchoolSoft sign-in page.\n' >&2
    return 1
  fi
}

require_current_main

vercel=(npx --yes vercel@68.6.0 --token "$VERCEL_TOKEN")
"${vercel[@]}" pull --yes --environment=production
"${vercel[@]}" build --prod
candidate_url=$("${vercel[@]}" deploy --prebuilt --prod --skip-domain)
if [[ "$candidate_url" != https://*.vercel.app ]]; then
  printf 'Vercel did not return a deployment URL.\n' >&2
  exit 1
fi
printf '[Candidate deploy](%s) for commit `%s`.\n' "$candidate_url" "$GITHUB_SHA" >> "$GITHUB_STEP_SUMMARY"
candidate_page=$("${vercel[@]}" curl / --deployment "$candidate_url" -- --fail --silent --show-error --max-time 25)
check_sign_in_page "$candidate_page"
require_current_main

"${vercel[@]}" promote "$candidate_url" --yes
production_page=$(curl --fail --silent --show-error --retry 5 --retry-delay 2 \
  --connect-timeout 8 --max-time 25 "$WEB_ORIGIN")
check_sign_in_page "$production_page"
status=$(curl --silent --show-error --connect-timeout 8 --max-time 25 \
  --output /dev/null --write-out '%{http_code}' "$WEB_ORIGIN/api/organizations/release-smoke/overview")
if [[ "$status" != 401 ]]; then
  printf 'Expected HTTP 401 for a signed-out dashboard request. Got %s.\n' "$status" >&2
  exit 1
fi
printf '\n[Production website](%s) serves this deployment.\n' "$WEB_ORIGIN" >> "$GITHUB_STEP_SUMMARY"
