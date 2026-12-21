#!/bin/sh
# Build the site and publish dist/ to AWS Amplify Hosting as a manual deploy (no Git connection).
# The first run creates the app and the branch; later runs only upload a new version.
# Uploading is refused until password protection (basic auth) is enabled in Amplify.
# Usage: AWS_PROFILE=<profile> scripts/deploy-amplify.sh
set -efu
APP_NAME=${APP_NAME:-clinic-simulation}
BRANCH=${BRANCH:-main}
REGION=${AWS_REGION:-ap-northeast-1}

root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

app=$(aws amplify list-apps --region "$REGION" --query "apps[?name=='$APP_NAME'].appId | [0]" --output text)
if [ -z "$app" ] || [ "$app" = None ]; then
  app=$(aws amplify create-app --region "$REGION" --name "$APP_NAME" --platform WEB --query app.appId --output text)
  echo "created app $app"
fi
if ! aws amplify get-branch --region "$REGION" --app-id "$app" --branch-name "$BRANCH" >/dev/null 2>&1; then
  aws amplify create-branch --region "$REGION" --app-id "$app" --branch-name "$BRANCH" >/dev/null
  echo "created branch $BRANCH"
fi

# Limited access: Amplify may protect the whole app or this branch.
branch_auth=$(aws amplify get-branch --region "$REGION" --app-id "$app" --branch-name "$BRANCH" --query branch.enableBasicAuth --output text)
app_auth=$(aws amplify get-app --region "$REGION" --app-id "$app" --query app.enableBasicAuth --output text)
case "$app_auth/$branch_auth" in
  True/*|true/*|*/True|*/true) ;;
  *) echo "Enable password protection for this app or branch in Amplify before uploading." >&2; exit 1 ;;
esac

# Build only after the checks above, so a refused upload costs nothing.
(cd "$root" && npm run build)
(cd "$root/dist" && zip -qr "$work/site.zip" .)

# create-deployment hands back a job id and a one-time upload URL for the zip.
upload=$(aws amplify create-deployment --region "$REGION" --app-id "$app" --branch-name "$BRANCH" \
  --query '[jobId, zipUploadUrl]' --output text)
set -- $upload
if [ "$#" -ne 2 ]; then
  echo "Amplify did not return an upload URL and a job ID." >&2; exit 1
fi
curl -fsS -X PUT -H 'Content-Type: application/zip' --data-binary "@$work/site.zip" "$2"
aws amplify start-deployment --region "$REGION" --app-id "$app" --branch-name "$BRANCH" --job-id "$1" >/dev/null
echo "deploying job $1"
while :; do
  status=$(aws amplify get-job --region "$REGION" --app-id "$app" --branch-name "$BRANCH" --job-id "$1" --query job.summary.status --output text)
  case "$status" in
    SUCCEED) break ;;
    CREATED|PENDING|PROVISIONING|RUNNING) sleep 5 ;;
    *) echo "Deployment $1 ended with status $status" >&2; exit 1 ;;
  esac
done
domain=$(aws amplify get-app --region "$REGION" --app-id "$app" --query app.defaultDomain --output text)
url="https://$BRANCH.$domain"
for path in / /index.html /favicon.svg; do
  status=$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' "$url$path")
  if [ "$status" != 401 ]; then
    echo "Password check for $path expected HTTP 401, received $status" >&2
    exit 1
  fi
done
echo "$url"
