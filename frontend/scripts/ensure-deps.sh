#!/bin/sh
set -eu

dependency_hash() {
  cat package.json package-lock.json 2>/dev/null | sha256sum | cut -d ' ' -f 1
}

current_hash="$(dependency_hash)"
marker="node_modules/.workbasis-dependency-hash"
if [ ! -d node_modules ] || [ ! -f "$marker" ] || [ "$(cat "$marker")" != "$current_hash" ]; then
  npm install
  mkdir -p node_modules
  dependency_hash > "$marker"
fi

exec npm run dev -- --hostname 0.0.0.0
