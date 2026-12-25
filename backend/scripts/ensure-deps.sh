#!/bin/sh
set -eu

current_hash="$(sha256sum package.json package-lock.json | sha256sum | cut -d' ' -f1)"
hash_file="node_modules/.package-files-hash"

if [ ! -f "$hash_file" ] || [ "$(cat "$hash_file")" != "$current_hash" ]; then
  echo 'Backend dependency files changed; installing dependencies...'
  npm install
  current_hash="$(sha256sum package.json package-lock.json | sha256sum | cut -d' ' -f1)"
  printf '%s\n' "$current_hash" > "$hash_file"
fi

exec npm run start:dev -- --host 0.0.0.0
