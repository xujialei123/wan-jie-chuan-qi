#!/bin/bash
set -euo pipefail
test "$(id -u)" = 0
version="${1:?version required}"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
dir=/opt/wanjie
next="$dir/releases/$version"
test -f "$next/dist/serve.cjs"
test -f "$next/dist/pg.cjs"
test -f "$next/public/play.js"
test -f "$next/public/admit.html"
test -f /etc/wanjie/game.env
test "$(realpath "$next")" = "$next"
current=''
if [[ -L "$dir/current" ]]; then
 current=$(readlink -e "$dir/current")
 [[ "$current" =~ ^/opt/wanjie/releases/[0-9]+\.[0-9]+\.[0-9]+$ ]]
 test -f "$current/dist/serve.cjs"
elif [[ -e "$dir/current" ]]; then
 echo "Current path is not a release link." >&2
 exit 1
fi
status=http://127.0.0.1:18080/health
# Keep the old binary and verify an online backup before the handoff.
if [[ -n "$current" ]]; then
 if systemctl is-active --quiet wanjie.service; then
  curl -fsS --max-time 4 "$status" | /usr/local/bin/node -e 'const h=JSON.parse(require("fs").readFileSync(0));if(h.active||h.online!==0){console.error("Players online. Not switching.");process.exit(1)}'
 fi
 stamp=$(date -u +%Y%m%dT%H%M%SZ)
 tmp=$(mktemp /var/backups/wanjie/pre-"$stamp"-XXXXXX.dump)
 chmod 600 "$tmp"
 runuser -u wanjie -- pg_dump -Fc --no-owner --no-privileges -n wanjie wanjie_game > "$tmp"
 pg_restore --list "$tmp" | grep 'TABLE DATA wanjie heroes ' >/dev/null
 sha256sum "$tmp" | cut -d' ' -f1 > "$tmp.sha256"
fi
activate(){
 ln -s "$1" "$dir/.next-$$"
 mv -T "$dir/.next-$$" "$dir/current"
}
activate "$next"
systemctl restart wanjie.service || true
for step in {1..25}; do
 if curl --max-time 2 -fsS "$status" 2>/dev/null | /usr/local/bin/node -e 'const input=require("fs").readFileSync(0,"utf8");process.exit(input&&JSON.parse(input).version===process.argv[1]?0:1)' "$version";then
  echo "Healthy: $version"
  exit 0
 fi
 sleep 0.4
done
# Only additive migrations may be handed back to an older binary. An incompatible schema
# is rejected by the Store on startup; recover it into a fresh database for inspection.
systemctl stop wanjie.service
if [[ -n "$current" && "$current" != "$next" ]];then
 activate "$current"
 systemctl start wanjie.service
elif [[ -z "$current" && -L "$dir/current" && "$(readlink "$dir/current")" = "$next" ]]; then
 unlink "$dir/current"
fi
exit 1
