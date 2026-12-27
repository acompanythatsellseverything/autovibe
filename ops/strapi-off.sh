#!/usr/bin/env bash
# Switches the former catalogue service off on the server. Once, after the release without it passed its checks.
#   strapi-off.sh run              old pictures as plain files, web server settings, archive, switch off, delete
#   strapi-off.sh undo <archive>   bring everything back from the archive folder that "run" printed
# "run" stops at the first problem. Nothing is deleted before the archive is complete and checked.
set -euo pipefail

SOURCE=${SOURCE:-/root/autovibe}
RELEASES=${RELEASES:-/root/autovibe-releases}
BACKUPS=${BACKUPS:-/root/backups}
MEDIA=${MEDIA:-/var/www/autovibe-media}
NGINX_SITES=${NGINX_SITES:-/etc/nginx/sites-available}
SITE=${SITE:-https://autovibe.es}
MEDIA_SITE=${MEDIA_SITE:-https://api.autovibe.es}
SERVICE_PORT=${SERVICE_PORT:-1337}
NODE_BIN=${NODE_BIN:-/root/.nvm/versions/node/v20.15.1/bin}
export PATH="$NODE_BIN:$PATH"

SERVICE=$SOURCE/autovibe-strapi
FILES=(autovibe api.autovibe.es)

say() { echo "[strapi-off] $*"; }
fail() { echo "[strapi-off] FAILED: $*" >&2; exit 1; }
listens() { curl -s -o /dev/null --max-time 5 "http://127.0.0.1:$SERVICE_PORT/"; }
checksums() { (cd "$1" && find . -type f ! -name .gitkeep -exec sha256sum {} + | sort -k2); }
reload_nginx() { nginx -t 2>/dev/null && nginx -s reload && sleep 1; }

check_site() { (cd "$RELEASES/current" && node ops/check-site.mjs "$SITE"); }

check_old_pictures() { # every file by its public address
  local bad=0 total=0 file
  while IFS= read -r file; do
    total=$((total + 1))
    curl -fs -o /dev/null --max-time 20 "$MEDIA_SITE/uploads/$file" || { echo "- $MEDIA_SITE/uploads/$file does not answer" >&2; bad=$((bad + 1)); }
  done < <(cd "$MEDIA/uploads" && find . -type f ! -name '.*' | sed 's#^\./##' | node -e '
    require("fs").readFileSync(0, "utf8").split("\n").filter(Boolean).forEach((f) => console.log(f.split("/").map(encodeURIComponent).join("/")))')
  say "$total old picture addresses, $bad without answer"
  [ "$total" -gt 0 ] && [ "$bad" = 0 ]
}

put_nginx() { # folder with the files
  local name
  for name in "${FILES[@]}"; do cat "$1/$name" > "$NGINX_SITES/$name"; done
  reload_nginx
}

run() {
  local new archive
  new=$(readlink "$RELEASES/current" || true)
  [ -d "$SERVICE" ] || fail "$SERVICE does not exist, there is nothing to switch off"
  [ -n "$new" ] && [ "$new" != "$SOURCE" ] || fail "the release without Strapi is not live"
  [ -f "$new/ops/nginx/autovibe" ] || fail "the live version has no web server files"
  check_site || fail "the site has problems. Nothing was changed"

  archive=$BACKUPS/$(date +%Y-%m-%d-%H%M)-before-strapi-off
  mkdir -p "$archive/nginx" "$MEDIA"
  chmod 700 "$archive"
  for name in "${FILES[@]}"; do cp -p "$NGINX_SITES/$name" "$archive/nginx/"; done
  cp -p "$SOURCE/.env.production" "$archive/env.production"
  [ ! -f "$SOURCE/ecosystem.config.js" ] || cp -p "$SOURCE/ecosystem.config.js" "$archive/"

  say "old pictures become plain files in $MEDIA"
  rsync -a --delete "$SERVICE/public/uploads/" "$MEDIA/uploads/"
  chmod -R a+rX "$MEDIA"
  [ "$(checksums "$SERVICE/public/uploads")" = "$(checksums "$MEDIA/uploads")" ] || fail "the picture copy is not equal"

  say "web server settings"
  if ! put_nginx "$new/ops/nginx" || ! check_old_pictures || ! check_site; then
    put_nginx "$archive/nginx" || true
    fail "the new web server settings. The old ones are on again, Strapi still runs"
  fi

  say "archive"
  pm2 stop strapi >/dev/null
  # Stopped, so the database file is complete
  tar -czf "$archive/autovibe-strapi.tar.gz" -C "$SOURCE" autovibe-strapi
  tar -tzf "$archive/autovibe-strapi.tar.gz" > "$archive/files.txt"
  if [ "$(grep -vc '/$' "$archive/files.txt")" != "$(find "$SERVICE" ! -type d | wc -l | tr -d ' ')" ] || ! grep -q '/\.tmp/data\.db$' "$archive/files.txt"; then
    pm2 restart strapi >/dev/null
    fail "the archive is not complete. Strapi runs again"
  fi
  (cd "$archive" && find . -type f ! -name SHA256SUMS -exec sha256sum {} + > SHA256SUMS && sha256sum --quiet -c SHA256SUMS)
  chmod -R go-rwx "$archive"

  say "switch off and delete"
  pm2 delete strapi >/dev/null
  pm2 save >/dev/null
  rm -rf "$SERVICE" "$SOURCE/ecosystem.config.js"
  # Only the two settings of the old service, without showing any content
  sed -i.old -E '/^(NEXT_PUBLIC_)?STRAPI_/d' "$SOURCE/.env.production"
  rm "$SOURCE/.env.production.old"

  ! listens || fail "port $SERVICE_PORT still answers"
  check_site || fail "the site has problems. Way back: strapi-off.sh undo $archive"
  check_old_pictures || fail "old pictures. Way back: strapi-off.sh undo $archive"
  say "done. Way back for 14 days: strapi-off.sh undo $archive"
}

undo() {
  local archive=$1
  [ -f "$archive/autovibe-strapi.tar.gz" ] || fail "$archive is not an archive of this script"
  (cd "$archive" && sha256sum --quiet -c SHA256SUMS) || fail "the archive is damaged"
  [ ! -e "$SERVICE" ] || fail "$SERVICE exists already"
  tar -xzf "$archive/autovibe-strapi.tar.gz" -C "$SOURCE"
  cp -p "$archive/env.production" "$SOURCE/.env.production"
  [ ! -f "$archive/ecosystem.config.js" ] || cp -p "$archive/ecosystem.config.js" "$SOURCE/"
  (cd "$SERVICE" && NODE_ENV=production pm2 start node_modules/@strapi/strapi/bin/strapi.js --name strapi --cwd "$SERVICE" --interpreter "$NODE_BIN/node" --max-memory-restart 1G -- start >/dev/null)
  pm2 save >/dev/null
  for _ in $(seq 60); do listens && break; sleep 1; done
  listens || fail "Strapi does not start, see: pm2 logs strapi"
  put_nginx "$archive/nginx" || fail "the web server refuses the old settings"
  say "Strapi runs again. To show the old pages as well: release.sh back"
}

main() {
  case "${1:-}" in
    run) run ;;
    undo) undo "${2:?the archive folder}" ;;
    *) sed -n '2,5s/^# *//p' "$0" ;;
  esac
}

main "$@"
