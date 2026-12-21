#!/bin/sh
# Build the site and publish dist/ with AWS Amplify (aws amplifygen3). The site is public: no sign-in.
# The first run creates the app; later runs only publish a new version.
# Usage: AWS_PROFILE=<profile> scripts/deploy-amplify.sh
set -efu
APP_NAME=${APP_NAME:-clinic-simulation}
ENVIRONMENT=${ENVIRONMENT:-production}
REGION=${AWS_REGION:-ap-northeast-1}

if ! aws amplifygen3 help >/dev/null 2>&1; then
  echo "This AWS CLI has no 'amplifygen3' command. Update AWS CLI v2 to the latest version." >&2
  exit 1
fi

cd "$(dirname "$0")/.."
npm run build

# Only dist/ is uploaded. deploy waits for the result, prints the URL (Visit:) and exits non-zero on failure.
aws amplifygen3 deploy --prebuilt dist --app "$APP_NAME" -e "$ENVIRONMENT" --region "$REGION"
