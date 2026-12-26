#!/usr/bin/env bash
# log.sh "<what>" "<command>" "<result>": appends one entry to LOG.md
cd "$(dirname "$0")"; printf -- '- %s | %s | `%s` | %s\n' "$(date +%H:%M:%S)" "$1" "$2" "$3" >> LOG.md
