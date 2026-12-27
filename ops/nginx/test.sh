#!/usr/bin/env bash
# Tests the two nginx files outside the server, on free ports and with a certificate of its own.
#   NGINX_BIN=/path/to/nginx ops/nginx/test.sh <port of a running site>
set -euo pipefail
NGINX_BIN=${NGINX_BIN:-nginx}
SITE_PORT=${1:?port of a running site}
HERE=$(cd "$(dirname "$0")" && pwd)
T=$(mktemp -d)
nginx_pid=
starter_pid=
trap 'kill $nginx_pid $starter_pid 2>/dev/null; wait; rm -rf "$T"' EXIT
chmod 755 "$T"    # started as root, nginx reads the files as another user

mkdir -p "$T/logs" "$T/tmp" "$T/media/uploads"
printf 'picture' > "$T/media/uploads/a.png"
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=autovibe.es -keyout "$T/key.pem" -out "$T/cert.pem" 2>/dev/null
for name in autovibe api.autovibe.es; do
  sed -E -e 's/listen 80;/listen 127.0.0.1:18080;/' -e 's/listen 443/listen 127.0.0.1:18443/' \
    -e "s#/etc/letsencrypt/live/autovibe.es/fullchain.pem#$T/cert.pem#; s#/etc/letsencrypt/live/autovibe.es/privkey.pem#$T/key.pem#" \
    -e '/options-ssl-nginx.conf|ssl_dhparam/d' -e "s#/var/www/autovibe-media#$T/media#" -e "s#(proxy_pass http://[^:]+):3001#\1:$SITE_PORT#" "$HERE/$name" > "$T/$name"
done
# The same site file once more, in front of a site that is just being restarted
sed -E -e 's/^map .request_uri .autovibe_path/map $request_uri $restart_path/; s/^map .autovibe_path .autovibe_address/map $restart_path $restart_address/; s/autovibe_address/restart_address/g' \
  -e "s#:$SITE_PORT;#:18090;#; s/127.0.0.1:18443/127.0.0.1:18444/; s/127.0.0.1:18080/127.0.0.1:18081/" "$T/autovibe" > "$T/restart"
cat > "$T/nginx.conf" <<END
pid $T/nginx.pid;
error_log $T/logs/error.log;
events {}
http {
  access_log off;
  types { image/png png; }
  client_body_temp_path $T/tmp; proxy_temp_path $T/tmp; fastcgi_temp_path $T/tmp; uwsgi_temp_path $T/tmp; scgi_temp_path $T/tmp;
  include $T/autovibe;
  include $T/api.autovibe.es;
  include $T/restart;
}
END
"$NGINX_BIN" -p "$T" -c "$T/nginx.conf" -t 2>&1 | tail -1
"$NGINX_BIN" -p "$T" -c "$T/nginx.conf" -g 'daemon off;' &
nginx_pid=$!
# nginx writes this file once it has its ports. Without it the test would talk to another server
for _ in $(seq 20); do [ -s "$T/nginx.pid" ] && break; sleep 0.25; done
[ -s "$T/nginx.pid" ] || { echo "nginx does not start, are its ports in use?" >&2; exit 1; }

problems=0
expect() { # what, expected, found
  if [ "$2" = "$3" ]; then echo "ok   $1: $3"; else echo "FAIL $1: expected $2, found $3"; problems=$((problems + 1)); fi
}
ask() { # curl format, address, more options
  local format=$1 address=$2; shift 2
  curl -sk --max-time 20 -o /dev/null -w "$format" --connect-to "::127.0.0.1:$([[ $address = https* ]] && echo 18443 || echo 18080)" "$@" "$address"
}

expect 'HTTP/2 on the site' '200 2' "$(ask '%{http_code} %{http_version}' https://autovibe.es/)"
expect 'HTTP/1.1 still works' '200 1.1' "$(ask '%{http_code} %{http_version}' https://autovibe.es/ --http1.1)"
expect 'old picture' '200 image/png' "$(ask '%{http_code} %{content_type}' https://api.autovibe.es/uploads/a.png)"
expect 'old picture, HEAD' '200' "$(ask '%{http_code}' https://api.autovibe.es/uploads/a.png -I)"
expect 'old picture that never was' '404' "$(ask '%{http_code}' https://api.autovibe.es/uploads/b.png)"
expect 'writing is closed' '403' "$(ask '%{http_code}' https://api.autovibe.es/uploads/a.png -X POST)"
expect 'folder list is closed' '403' "$(ask '%{http_code}' https://api.autovibe.es/uploads/)"
for path in / /admin /api/cars /uploads/../logs/error.log; do
  expect "api$path is closed" '404' "$(ask '%{http_code}' "https://api.autovibe.es$path" --path-as-is)"
done

expect 'leaving the folder is refused' '400' "$(ask '%{http_code}' https://api.autovibe.es/uploads/../../logs/error.log --path-as-is)"

# Every wrong form ends after one redirect, at the address the site itself names
for path in / /es /es/ /en /en/ /compra /compra/ '/compra?utm_source=x&b=2' /es/compra /es/compra/ /cars/18 '/cars/18/?fbclid=1' /en/cars/18 /en/compra/cars/3 /compra/cars/3 /empresas/cars/8/ \
  /suscripcion/requisitos /suscripcion/requisitos/ /es/suscripcion/requisitos /alquiler-coche-por-meses/valencia /ru/alquiler-coche-por-meses/valencia/ \
  /el-club /cars /es/cars /privacy-policy /terms-and-conditions /success '/?gclid=1' '/es?gclid=1' /sitemap.xml /robots.txt; do
  own=$(ask '%{http_code} %{redirect_url}' "https://autovibe.es$path")
  case $own in 30*) wanted=${own#* } ;; *) wanted="https://autovibe.es$path" ;; esac
  for start in http://autovibe.es http://www.autovibe.es https://www.autovibe.es; do
    got=$(ask '%{http_code} %{redirect_url}' "$start$path")
    [ "$got" = "301 $wanted" ] || expect "$start$path" "301 $wanted" "$got"
  done
  [ "$wanted" = "https://autovibe.es$path" ] || expect "https://autovibe.es$path leads to" '200' "$(ask '%{http_code}' "$wanted")"
done
expect 'line breaks in an address stay harmless' '301 https://autovibe.es/%0d%0aX:1' "$(ask '%{http_code} %{redirect_url}' 'http://autovibe.es/%0d%0aX:1')"

# A restart must not last longer than the site needs: nginx keeps a name with two addresses (localhost)
# switched off for ten seconds after both failed, a single address never.
again() { curl -sk --max-time 5 -o /dev/null -w '%{http_code}' --connect-to '::127.0.0.1:18444' https://autovibe.es/; }
expect 'site is down during a restart' '502' "$(again)"
node -e 'require("http").createServer((q, a) => a.end("up")).listen(18090)' &
starter_pid=$!
for _ in $(seq 40); do curl -s -o /dev/null http://127.0.0.1:18090/ && break; sleep 0.1; done
expect 'answers at once after a restart' '200' "$(again)"

echo "$problems problems"
exit "$((problems > 0))"
