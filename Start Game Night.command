#!/bin/zsh
# Double-click to start. Close this window to stop.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  for d in /opt/homebrew/bin /usr/local/bin; do [ -x "$d/node" ] && PATH="$d:$PATH"; done
fi
command -v node >/dev/null || { echo "Node.js was not found. Install it from nodejs.org, then try again."; read -r; exit 1; }
exec caffeinate -di node server.js --open
