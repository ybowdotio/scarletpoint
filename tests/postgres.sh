#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
dir=$(mktemp -d /private/tmp/sp-audience.XXXXXXXX)
initdb-17 -D "$dir/data" --no-locale -E UTF8 -A trust >/dev/null
pg_ctl-17 -D "$dir/data" -l "$dir/log" -o "-h '' -k $dir" -w start
trap 'pg_ctl-17 -D "$dir/data" -m fast -w stop' EXIT
psql-17 -h "$dir" -d postgres -v ON_ERROR_STOP=1 -c 'create role anon; create role authenticated; create role service_role bypassrls;' -f supabase/migrations/*scarlet_audience_and_film.sql -f supabase/migrations/*scarlet_referrals.sql -f tests/report.sql
