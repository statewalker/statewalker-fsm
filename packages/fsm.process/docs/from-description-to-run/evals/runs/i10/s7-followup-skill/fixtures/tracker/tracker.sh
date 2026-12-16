#!/bin/sh
# The fake issue tracker. Usage: sh tracker.sh help
exec node "$(dirname "$0")/tracker.mjs" "$@"
