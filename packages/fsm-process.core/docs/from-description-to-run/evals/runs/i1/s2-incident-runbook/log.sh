#!/bin/sh
# usage: log.sh "action" "command" "result"
W=$(dirname "$0")
printf '| %s | %s | `%s` | %s |\n' "$(date +%H:%M:%S)" "$1" "$2" "$3" >> "$W/LOG.md"
