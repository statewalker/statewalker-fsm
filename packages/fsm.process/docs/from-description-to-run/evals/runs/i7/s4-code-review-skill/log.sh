#!/bin/sh
# log.sh "<action>" "<command>" "<result>"  — appends one LOG.md entry with the time
d=$(cd "$(dirname "$0")" && pwd)
printf -- '- %s — %s — `%s` — %s\n' "$(date +%H:%M:%S)" "$1" "$2" "$3" >> "$d/LOG.md"
