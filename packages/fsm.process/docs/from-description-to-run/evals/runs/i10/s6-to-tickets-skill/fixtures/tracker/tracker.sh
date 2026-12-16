#!/bin/sh
# The issue tracker's CLI. Usage:
#   tracker.sh view <n>            an issue with its body, labels, parent, blockers and comments
#   tracker.sh list                every issue, one per line
#   tracker.sh create --title <t> --body-file <f> [--label <l>] [--parent <n>] [--blocked-by <n,n>]
#                                  prints "created #<n>"; --blocked-by sets native blocking links
#   tracker.sh edit <n> [--title <t>] [--body-file <f>] [--add-label <l>]
#   tracker.sh comment <n> --body <text>
#   tracker.sh close <n>
exec node "$(dirname "$0")/tracker.cjs" "$@"
