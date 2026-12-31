#!/usr/bin/env bash
#
# Runs on the server. The deploy key can run only this script, and the commit
# to deploy arrives in SSH_ORIGINAL_COMMAND. A release that does not become
# healthy is replaced by the one before it.
set -euo pipefail

release() {
  git checkout --quiet --force "$1" &&
    echo "SONGLY_TAG=$1" >.env &&
    docker compose pull --quiet &&
    docker compose up -d --wait
}

# A function, so bash reads the whole file before git replaces it.
main() {
  local tag=${SSH_ORIGINAL_COMMAND:-} previous
  if [[ ! $tag =~ ^[0-9a-f]{40}$ ]]; then
    echo "Expected a full commit sha, got '$tag'" >&2
    exit 64
  fi

  cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")"
  previous=$(sed -n 's/^SONGLY_TAG=//p' .env 2>/dev/null || true)
  git fetch --quiet origin

  if release "$tag"; then
    echo "Deployed $tag"
    docker image prune --all --force \
      --filter label=org.opencontainers.image.source=https://github.com/arnasbertulis/songly
    exit 0
  fi

  echo "Release $tag failed" >&2
  if [[ -n $previous && $previous != "$tag" ]]; then
    release "$previous" && echo "Rolled back to $previous" >&2
  fi
  exit 1
}

main "$@"
