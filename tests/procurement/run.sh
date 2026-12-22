#!/usr/bin/env bash
# Builds a throwaway Postgres, applies all migrations, runs the procurement access tests. Needs PostgreSQL 15+.
# Also checks that the procurement files change nothing in the existing "public" schema.
set -euo pipefail
cd "$(dirname "$0")/../.."
BIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin | tail -1)}"
DIR="$(mktemp -d /tmp/proc-test.XXXXXX)"
RUN=(); [ "$(id -u)" = 0 ] && { chown postgres "$DIR"; RUN=(runuser -u postgres --); }
trap '"${RUN[@]}" "$BIN/pg_ctl" -D "$DIR/data" -m fast stop >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT
"${RUN[@]}" "$BIN/initdb" -D "$DIR/data" -U postgres -A trust >/dev/null
"${RUN[@]}" "$BIN/pg_ctl" -D "$DIR/data" -o "-p 55433 -k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
P=(psql -X -h "$DIR" -p 55433 -U postgres -d postgres -v ON_ERROR_STOP=1)
"${P[@]}" -q < tests/procurement/shim.sql
for f in supabase/migrations/*.sql; do
  case "$f" in
    *_procurement_*) continue ;;
    *_reception_sheet.sql) echo "skipped (needs pg_net): $(basename "$f")"; continue ;;
  esac
  "${P[@]}" -q < "$f" >/dev/null 2>"$DIR/err" || { echo "FAILED: $f"; cat "$DIR/err"; exit 1; }
done
dump() { "${RUN[@]}" "$BIN/pg_dump" -h "$DIR" -p 55433 -U postgres -s -n public postgres | grep -vE '^\\(un)?restrict'; }
dump > "$DIR/before.sql"
for pass in 1 2; do for f in supabase/migrations/*_procurement_*.sql; do "${P[@]}" -q < "$f" >/dev/null 2>"$DIR/err" || { cat "$DIR/err"; exit 1; }; done; done
dump > "$DIR/after.sql"
diff "$DIR/before.sql" "$DIR/after.sql" && echo "public schema unchanged; procurement migrations applied twice"
if [ -n "${SEED:-}" ]; then
  "${P[@]}" -q < "$SEED" >/dev/null && "${P[@]}" -q < "$SEED" >/dev/null && echo "seed applied twice"
  "${P[@]}" -c "select s.name, count(*) as products from procurement.product_supplier_relationships r join procurement.suppliers s on s.id = r.supplier_id group by 1 order by 1"
fi
"${P[@]}" < tests/procurement/access.test.sql
