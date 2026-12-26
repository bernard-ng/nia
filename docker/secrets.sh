#!/bin/sh
# Creates the secrets of the production stack at its first start. Existing ones are never replaced.
set -eu
umask 022

cd /var/lib/nia/secrets

for name in \
    BETTER_AUTH_SECRET \
    POSTGRES_PASSWORD \
    S3_SECRET_ACCESS_KEY
do
    if [ ! -s "$name" ]; then
        od -An -N32 -tx1 /dev/urandom | tr -d ' \n' > "$name.new"
        mv "$name.new" "$name"
        echo "Created $name"
    fi
done
