#!/bin/sh

set -e

DB_HOST=${DATABASE_HOST:-${PGHOST:-postgres}}
DB_PORT=${DATABASE_PORT:-${PGPORT:-5432}}
MAX_RETRIES=${DB_WAIT_RETRIES:-60}
RETRY_DELAY=${DB_WAIT_DELAY_SECONDS:-2}

echo "========== Awaiting for PostgreSQL to be available at $DB_HOST:$DB_PORT... =========="

i=1
until nc -z "$DB_HOST" "$DB_PORT"; do
  if [ "$i" -ge "$MAX_RETRIES" ]; then
    echo "========== Database did not become available after $MAX_RETRIES attempts =========="
    exit 1
  fi
  echo "========== Awaiting for $DB_HOST:$DB_PORT... (attempt $i/$MAX_RETRIES) =========="
  i=$((i + 1))
  sleep "$RETRY_DELAY"
done

echo "========== Database available, performing migrations... =========="
npm run migration:run

echo "========== Starting service... =========="
exec npm run start
