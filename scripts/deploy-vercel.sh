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

vercel_api='https://api.vercel.com'
vercel_auth=(--header "Authorization: Bearer $VERCEL_TOKEN")
team="teamId=$VERCEL_ORG_ID"
candidate_host=${candidate_url#https://}
candidate_id=$(curl "${curl_options[@]}" --fail "${vercel_auth[@]}" \
  "$vercel_api/v13/deployments/$candidate_host?$team" \
  | jq -er --arg project "$VERCEL_PROJECT_ID" --arg host "$candidate_host" --arg sha "$GITHUB_SHA" \
    'select((.projectId // .project.id) == $project and .url == $host and .target == "production"
      and .readyState == "READY" and .meta.githubCommitSha == $sha) | .id')
curl "${curl_options[@]}" --fail "${vercel_auth[@]}" --header 'Content-Type: application/json' \
  --data '{}' --output /dev/null "$vercel_api/v10/projects/$VERCEL_PROJECT_ID/promote/$candidate_id?$team"

production_host=${WEB_ORIGIN#https://}
production_host=${production_host%/}
alias_url="$vercel_api/v4/aliases/$production_host?$team&projectId=$VERCEL_PROJECT_ID"
for attempt in {1..12}; do
  if curl "${curl_options[@]}" --fail "${vercel_auth[@]}" "$alias_url" \
    | jq -e --arg id "$candidate_id" '.deploymentId == $id' > /dev/null; then
    break
  fi
  if [[ "$attempt" == 12 ]]; then
    printf 'The production domain did not move to deployment %s.\n' "$candidate_id" >&2
    exit 1
  fi
  sleep 5
done

production_status=$(curl "${curl_options[@]}" --retry 5 --retry-delay 2 \
  --output "$smoke_page" --write-out '%{http_code}' "$WEB_ORIGIN")
check_sign_in_page Production "$production_status" "$smoke_page"
status=$(curl "${curl_options[@]}" \
  --output /dev/null --write-out '%{http_code}' "$WEB_ORIGIN/api/organizations/release-smoke/overview")
if [[ "$status" != 401 ]]; then
  printf 'Expected HTTP 401 for a signed-out dashboard request. Got %s.\n' "$status" >&2
  exit 1
fi
printf '\n[Production website](%s) serves deployment `%s`.\n' "$WEB_ORIGIN" "$candidate_id" >> "$GITHUB_STEP_SUMMARY"
