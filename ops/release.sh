#!/usr/bin/env bash
# Releases the site on the server. See ops/README.md.
#   release.sh <commit>   build this commit in its own folder, check it, switch to it, check again
#   release.sh back       switch to the version before
#   release.sh list       show the versions
# When a check after switching fails, the version before is switched on again.
# Runs inside tmux, so that a lost connection does not stop it half way.
set -euo pipefail

SOURCE=${SOURCE:-/root/autovibe}                 # git copy; also holds .env.production
RELEASES=${RELEASES:-/root/autovibe-releases}
PORT=${PORT:-3001}
CHECK_PORT=${CHECK_PORT:-3002}
NODE_BIN=${NODE_BIN:-/root/.nvm/versions/node/v20.15.1/bin}
KEEP=3
export PATH="$NODE_BIN:$PATH"

say() { echo "[release] $*"; }
fail() { echo "[release] FAILED: $*" >&2; exit 1; }
target() { readlink "$RELEASES/$1" 2>/dev/null || true; }

wait_for() { # port
  for _ in $(seq 60); do curl -fs -o /dev/null "http://127.0.0.1:$1/" && return 0; sleep 0.5; done
  return 1
}

start_site() {
  (cd "$RELEASES/current" && {
    pm2 delete nextjs >/dev/null 2>&1 || true
    pm2 start node_modules/next/dist/bin/next --name nextjs --cwd "$RELEASES/current" --interpreter "$NODE_BIN/node" --max-memory-restart 1G -- start -p "$PORT" >/dev/null
    pm2 save >/dev/null
  })
  wait_for "$PORT"
}

switch_to() { # folder
  local before; before=$(target current)
  if [ "$before" != "$1" ]; then ln -sfn "$before" "$RELEASES/previous"; fi
  ln -sfn "$1" "$RELEASES/current"
  start_site
}

check_live() { # folder of the version that is on; the version with Strapi has no check
  [ ! -f "$1/ops/check-site.mjs" ] || (cd "$1" && node ops/check-site.mjs "http://127.0.0.1:$PORT")
}

back() {
  local before; before=$(target previous)
  [ -n "$before" ] && [ -d "$before/.next" ] || fail "there is no version before"
  [ "$before" != "$SOURCE" ] || [ -d "$SOURCE/autovibe-strapi" ] || fail "the version before needs Strapi, which is switched off. First: strapi-off.sh undo <archive folder>"
  switch_to "$before" || fail "the version before does not start: $before"
  check_live "$before" || fail "the version before is on, but has problems: $before"
  say "on: $before"
}

release() { # commit
  local commit new check_pid ok older
  [ -r "$SOURCE/.env.production" ] || fail "$SOURCE/.env.production is missing"
  if ! git -C "$SOURCE" fetch --quiet origin; then
    # A branch could be older here than on GitHub. A commit number is always the same commit.
    [[ $1 =~ ^[0-9a-f]{7,40}$ ]] && git -C "$SOURCE" cat-file -e "$1^{commit}" 2>/dev/null || fail "could not fetch from GitHub. The live site is unchanged"
  fi
  commit=$(git -C "$SOURCE" rev-parse --verify --quiet "origin/$1^{commit}" || git -C "$SOURCE" rev-parse --verify --quiet "$1^{commit}") || fail "unknown commit $1"
  new="$RELEASES/$(date +%Y%m%d-%H%M%S)-${commit:0:7}"
  # The first release: the version before is the old folder
  [ -n "$(target current)" ] || ln -sfn "$SOURCE" "$RELEASES/current"

  say "building $commit in $new"
  mkdir -p "$new"
  git -C "$SOURCE" archive "$commit" | tar -x -C "$new"
  ln -s "$SOURCE/.env.production" "$new/.env.production"
  if ! (cd "$new" && npm ci --no-audit --no-fund --loglevel=error && npm test && npm run build) >"$new/release.log" 2>&1; then
    tail -30 "$new/release.log" >&2
    rm -rf "$new"
    fail "the build or a test. The live site is unchanged"
  fi

  say "checking on port $CHECK_PORT"
  ok=yes
  # Started like the live site: with a host name (-H) Next.js would send the home page to itself.
  # The firewall keeps the port closed for visitors.
  (cd "$new" && exec node node_modules/next/dist/bin/next start -p "$CHECK_PORT") >>"$new/release.log" 2>&1 &
  check_pid=$!
  { wait_for "$CHECK_PORT" && (cd "$new" && node ops/check-site.mjs "http://127.0.0.1:$CHECK_PORT"); } || ok=no
  if grep -q '^NEXT_PUBLIC_GTM_ID=..' "$SOURCE/.env.production" && [[ $(curl -s "http://127.0.0.1:$CHECK_PORT/") != *GTM-* ]]; then
    echo "- the tracking tag is missing" >&2; ok=no
  fi
  kill "$check_pid" 2>/dev/null || true
  wait "$check_pid" 2>/dev/null || true
  [ "$ok" = yes ] || { rm -rf "$new"; fail "the check. The live site is unchanged"; }

  say "switching"
  older=$(target previous)
  if ! switch_to "$new" || ! check_live "$new"; then
    say "the new version has a problem on the live port, switching back"
    back
    # "back" must never lead to the broken version
    if [ -n "$older" ]; then ln -sfn "$older" "$RELEASES/previous"; else rm -f "$RELEASES/previous"; fi
    rm -rf "$new"
    fail "the new version, it was deleted. The version before is on again"
  fi
  say "on: $new"

  # Keep the newest versions, and always the current one and the one before
  local folder
  ls -1d "$RELEASES"/[0-9]*/ | sort -r | tail -n +$((KEEP + 1)) | while read -r folder; do
    folder=${folder%/}
    [ "$folder" = "$(target current)" ] || [ "$folder" = "$(target previous)" ] || { rm -rf "$folder"; say "deleted old version $folder"; }
  done
}

main() {
  case "${1:-}" in
    ''|help) sed -n '2,7s/^# *//p' "$0"; return ;;
    list) ls -1d "$RELEASES"/[0-9]*/ 2>/dev/null || true; echo "current:  $(target current)"; echo "previous: $(target previous)"; return ;;
  esac
  [ -n "${TMUX:-}${STY:-}${WITHOUT_TMUX:-}" ] || fail "start tmux first (ops/README.md), so that a lost connection does not stop this half way"
  mkdir -p "$RELEASES"
  mkdir "$RELEASES/lock" 2>/dev/null || fail "another release is running (or was stopped: remove $RELEASES/lock)"
  trap 'rmdir "$RELEASES/lock"' EXIT
  if [ "$1" = back ]; then back; else release "$1"; fi
}

main "$@"
