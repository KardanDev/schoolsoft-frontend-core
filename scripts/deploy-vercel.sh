#!/usr/bin/env bash
set -euo pipefail

: "${VERCEL_ORG_ID:?}" "${VERCEL_PROJECT_ID:?}" "${WEB_ORIGIN:?}"
: "${GITHUB_SHA:?}" "${GITHUB_STEP_SUMMARY:?}" "${GITHUB_REF:?}"

case "$GITHUB_REF" in
  refs/heads/main) branch=main; environment=Production ;;
  refs/heads/dev)
    branch=dev
    environment=Dev
    : "${DEV_VERCEL_PROJECT_ID:?}" "${DEV_WEB_ORIGIN:?}"
    if [[ "$DEV_VERCEL_PROJECT_ID" == "$VERCEL_PROJECT_ID" || "$DEV_WEB_ORIGIN" != https://schoolsoft-dev.vercel.app ]]; then
      printf 'Dev requires its own Vercel project and canonical origin.\n' >&2
      exit 1
    fi
    export VERCEL_PROJECT_ID="$DEV_VERCEL_PROJECT_ID"
    export VERCEL_TOKEN="${DEV_VERCEL_TOKEN:?Configure the dev GitHub environment VERCEL_DEV_TOKEN secret.}"
    unset DEV_VERCEL_TOKEN
    WEB_ORIGIN="$DEV_WEB_ORIGIN"
    ;;
  *) printf 'Web deployment requires main or dev.\n' >&2; exit 1 ;;
esac
: "${VERCEL_TOKEN:?Configure the GitHub Actions VERCEL_TOKEN secret.}"

require_current_branch() {
  local branch_sha
  branch_sha=$(git ls-remote --exit-code origin "refs/heads/$branch" | cut -f1)
  if [[ "$branch_sha" != "$GITHUB_SHA" ]]; then
    printf 'Skipping deployment because %s has advanced beyond %s.\n' "$branch" "$GITHUB_SHA" >> "$GITHUB_STEP_SUMMARY"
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

require_current_branch

vercel=(npx --yes vercel@68.6.0 --token "$VERCEL_TOKEN")
"${vercel[@]}" pull --yes --environment=production
"${vercel[@]}" build --prod
candidate_url=$("${vercel[@]}" deploy --prebuilt --prod --skip-domain)
if [[ ! "$candidate_url" =~ ^https://[a-z0-9-]+\.vercel\.app$ ]]; then
  printf 'Vercel did not return a deployment URL.\n' >&2
  exit 1
fi
printf '[Candidate deploy](%s) for commit `%s`.\n' "$candidate_url" "$GITHUB_SHA" >> "$GITHUB_STEP_SUMMARY"
smoke_page=$(mktemp)
trap 'rm -f "$smoke_page"' EXIT
curl_options=(--silent --show-error --connect-timeout 8 --max-time 25)

vercel_api='https://api.vercel.com'
vercel_auth=(--header "Authorization: Bearer $VERCEL_TOKEN")
team="teamId=$VERCEL_ORG_ID"
candidate_host=${candidate_url#https://}
candidate_id=$(curl "${curl_options[@]}" --fail "${vercel_auth[@]}" \
  "$vercel_api/v13/deployments/$candidate_host?$team" \
  | jq -er --arg project "$VERCEL_PROJECT_ID" --arg host "$candidate_host" --arg sha "$GITHUB_SHA" \
    'select((.projectId // .project.id) == $project and .url == $host and .target == "production"
      and .readyState == "READY" and .meta.githubCommitSha == $sha) | .id')

# A new automation bypass can take time to reach the deployment. Never follow the SSO redirect.
for attempt in {1..5}; do
  candidate_status=$("${vercel[@]}" curl "$candidate_url/" -- "${curl_options[@]}" \
    --output "$smoke_page" --write-out '%{http_code}')
  if [[ "$candidate_status" != 302 || "$attempt" == 5 ]]; then
    break
  fi
  printf 'Candidate still redirects through Deployment Protection. Retrying the smoke check.\n'
  sleep 8
done
check_sign_in_page Candidate "$candidate_status" "$smoke_page"
require_current_branch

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
check_sign_in_page "$environment" "$production_status" "$smoke_page"
status=$(curl "${curl_options[@]}" \
  --output /dev/null --write-out '%{http_code}' "$WEB_ORIGIN/api/organizations/release-smoke/overview")
if [[ "$status" != 401 ]]; then
  printf 'Expected HTTP 401 for a signed-out dashboard request. Got %s.\n' "$status" >&2
  exit 1
fi

status=$(curl "${curl_options[@]}" --header "Origin: $WEB_ORIGIN" \
  --header 'Content-Type: application/json' --data '{"email":"invalid-email","password":"smoke-test-not-a-credential"}' \
  --output /dev/null --write-out '%{http_code}' "$WEB_ORIGIN/api/auth/sign-in/email")
if [[ "$status" != 400 ]]; then
  printf 'Expected HTTP 400 from the API for an invalid sign-in form. Got %s.\n' "$status" >&2
  exit 1
fi
printf '\n[%s website](%s) serves deployment `%s`.\n' "$environment" "$WEB_ORIGIN" "$candidate_id" >> "$GITHUB_STEP_SUMMARY"
