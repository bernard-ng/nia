#!/bin/sh
# Adds the generated secrets of the production stack to the environment, then runs the command.
set -eu

secrets=/var/lib/nia/secrets

# PostgreSQL and Silo belong to the stack, so only their generated credentials are valid.
if [ -s "$secrets/POSTGRES_PASSWORD" ]; then
    DATABASE_URL="postgresql://nia:$(cat "$secrets/POSTGRES_PASSWORD")@postgres:5432/nia"
    S3_SECRET_ACCESS_KEY="$(cat "$secrets/S3_SECRET_ACCESS_KEY")"
    export DATABASE_URL S3_SECRET_ACCESS_KEY
fi

# A configured value wins, so that an instance can move with its sessions.
if [ -z "${BETTER_AUTH_SECRET:-}" ] && [ -s "$secrets/BETTER_AUTH_SECRET" ]; then
    BETTER_AUTH_SECRET="$(cat "$secrets/BETTER_AUTH_SECRET")"
    export BETTER_AUTH_SECRET
fi

exec "$@"
