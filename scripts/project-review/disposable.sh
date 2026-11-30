#!/bin/sh
# A fresh local cluster only; never accepts DATABASE_URL or an existing data directory.
set -eu
export LC_ALL=C LANG=C
unset PGHOST PGHOSTADDR PGPORT PGDATABASE PGUSER PGPASSWORD PGPASSFILE PGSERVICE PGSERVICEFILE PGOPTIONS PGSSLMODE PGTARGETSESSIONATTRS
: "${DXT_PG_BIN:?Set DXT_PG_BIN to a PostgreSQL 15+ bin directory}"
report_dir=${1:?Supply a new report directory}
[ ! -e "$report_dir" ] || { echo 'Report directory already exists' >&2; exit 2; }
mkdir -p "$report_dir"
report_dir=$(cd "$report_dir" && pwd)
script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repo=$(CDPATH= cd -- "$script_dir/../.." && pwd)
export PATH="$DXT_PG_BIN:$PATH"
cluster=$(mktemp -d /private/tmp/dxt-leave-races.XXXXXX)
# Explicit distinct local test port; never connect to a preexisting service on collision.
port=55439
started=0
cleanup() { if [ "$started" = 1 ]; then pg_ctl -D "$cluster/data" -m fast -w stop >> "$report_dir/server.log" 2>&1; fi; }
trap cleanup EXIT HUP INT TERM
initdb -D "$cluster/data" -U postgres -A trust --locale=C -E UTF8 > "$report_dir/init.log" 2>&1
pg_ctl -D "$cluster/data" -l "$report_dir/server.log" -o "-h 127.0.0.1 -p $port -k $cluster" -w start
started=1
psql -X -w -h 127.0.0.1 -p "$port" -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE dxt_leave_race_disposable;" -c "COMMENT ON DATABASE dxt_leave_race_disposable IS 'DXT_DISPOSABLE_LEAVE_RACE_DATABASE';" > "$report_dir/bootstrap.log"
psql -X -w -h 127.0.0.1 -p "$port" -U postgres -d dxt_leave_race_disposable -v ON_ERROR_STOP=1 -f "$script_dir/bootstrap.sql" >> "$report_dir/bootstrap.log" 2>&1
psql -X -w -h 127.0.0.1 -p "$port" -U postgres -d dxt_leave_race_disposable -v ON_ERROR_STOP=1 -f "$script_dir/security.sql" > "$report_dir/security.log" 2>&1
printf 'Stopped disposable cluster retained for inspection: %s\n' "$cluster"
