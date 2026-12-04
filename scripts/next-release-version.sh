#!/usr/bin/env bash
# Prints the next release version, or nothing when no commit since the latest tag warrants a release.
set -euo pipefail

latest_tag=$(git describe --tags --abbrev=0 --match 'v*' 2>/dev/null || true)
if [ -z "$latest_tag" ]; then
  node -p "require('./package.json').version"
  exit 0
fi

subjects=$(git log "$latest_tag..HEAD" --format=%s)
if grep -Eq '^[a-z]+(\([^)]+\))?!:' <<<"$subjects"; then
  level=major
elif grep -Eq '^feat(\([^)]+\))?:' <<<"$subjects"; then
  level=minor
elif grep -Eq '^fix(\([^)]+\))?:' <<<"$subjects"; then
  level=patch
else
  exit 0
fi

npx semver --increment "$level" "${latest_tag#v}"
