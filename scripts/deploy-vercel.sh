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
  local label=$1 status=$2 page=$3
  if [[ "$status" != 200 ]]; then
    printf '%s sign-in page returned HTTP %s. Expected 200.\n' "$label" "$status" >&2
    return 1
  fi
  if ! grep -Fq 'Access your SchoolSoft organizations.' "$page"; then
    printf '%s returned HTTP 200 without the SchoolSoft sign-in page.\n' "$label" >&2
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
smoke_page=$(mktemp)
trap 'rm -f "$smoke_page"' EXIT
curl_options=(--silent --show-error --connect-timeout 8 --max-time 25)
candidate_status=$("${vercel[@]}" curl "$candidate_url/" -- "${curl_options[@]}" \
  --output "$smoke_page" --write-out '%{http_code}')
check_sign_in_page Candidate "$candidate_status" "$smoke_page"
require_current_main

"${vercel[@]}" promote "$candidate_url" --yes
production_status=$(curl "${curl_options[@]}" --retry 5 --retry-delay 2 \
  --output "$smoke_page" --write-out '%{http_code}' "$WEB_ORIGIN")
check_sign_in_page Production "$production_status" "$smoke_page"
status=$(curl "${curl_options[@]}" \
  --output /dev/null --write-out '%{http_code}' "$WEB_ORIGIN/api/organizations/release-smoke/overview")
if [[ "$status" != 401 ]]; then
  printf 'Expected HTTP 401 for a signed-out dashboard request. Got %s.\n' "$status" >&2
  exit 1
fi
printf '\n[Production website](%s) serves this deployment.\n' "$WEB_ORIGIN" >> "$GITHUB_STEP_SUMMARY"
