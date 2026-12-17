#!/bin/sh
# Estado persistente: store, jobs e assets gerados vivem no volume /data/state
# quando montado — sem ele, caem no filesystem efêmero do container (comportamento
# anterior). Symlinks centralizam sem tocar na lógica da aplicação.
set -e
STATE=/data/state
mkdir -p "$STATE/data" "$STATE/jobs" "$STATE/generated" 2>/dev/null || true
if [ -d "$STATE/data" ]; then
  for pair in "data:$STATE/data" "jobs:$STATE/jobs" "public/generated:$STATE/generated"; do
    link=${pair%%:*}
    target=${pair##*:}
    if [ ! -L "/app/$link" ]; then
      if [ -d "/app/$link" ] && [ "$(ls -A "/app/$link" 2>/dev/null)" ] && [ ! "$(ls -A "$target" 2>/dev/null)" ]; then
        cp -r "/app/$link/." "$target/" 2>/dev/null || true
      fi
      rm -rf "/app/$link"
      ln -s "$target" "/app/$link"
    fi
  done
fi
exec node src/server.js
