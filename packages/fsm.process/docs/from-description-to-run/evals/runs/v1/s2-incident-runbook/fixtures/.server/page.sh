#!/bin/sh
dir=$(dirname "$0")
code=0
if false; then code=1; fi
printf '{"tool":"page","recipient":"%s","exit":%s}\n' "$1" "$code" >> "$dir/log.jsonl"
[ $code = 0 ] && echo "page sent" || echo "page not sent" >&2
exit $code
