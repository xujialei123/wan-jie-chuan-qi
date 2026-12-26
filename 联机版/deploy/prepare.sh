#!/bin/bash
# Provision only new project-specific identities, on a machine that already runs PostgreSQL.
set -euo pipefail
test "$(id -u)" = 0
test -x /usr/local/bin/node
test -x /usr/bin/psql
test -f /etc/wanjie/game.env
test -f /etc/wanjie/edge.env
! systemctl is-active --quiet wanjie.service || exit 1
if id wanjie >/dev/null 2>&1 || id wanjie-edge >/dev/null 2>&1; then
 echo "Game identities already exist. Verify the installation and use activate.sh only." >&2
 exit 1
fi
names=$(runuser -u postgres -- psql -X -At -v ON_ERROR_STOP=1 -c "select (select count(*) from pg_roles where rolname='wanjie')+(select count(*) from pg_database where datname='wanjie_game');")
test "$names" = 0
useradd --system --user-group --home-dir /var/lib/wanjie --no-create-home --shell /usr/sbin/nologin wanjie
useradd --system --user-group --home-dir /var/lib/wanjie-edge --no-create-home --shell /usr/sbin/nologin wanjie-edge
install -d -o root -g root -m 755 /opt/wanjie /opt/wanjie/releases /opt/wanjie/bin
install -d -o wanjie -g wanjie -m 700 /var/lib/wanjie
install -d -o wanjie-edge -g wanjie-edge -m 700 /var/lib/wanjie-edge
install -d -m 700 /var/backups/wanjie
runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE wanjie LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
CREATE DATABASE wanjie_game OWNER wanjie ENCODING 'UTF8' TEMPLATE template0;
REVOKE ALL ON DATABASE wanjie_game FROM PUBLIC;
SQL
test "$(runuser -u wanjie -- psql -X -At -d wanjie_game -c 'select current_user')" = wanjie
