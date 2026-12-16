#!/bin/sh
# Issue tracker command line (GitHub-like). Usage: tracker.sh help
exec node "$(dirname "$0")/tracker.cjs" "$@"
