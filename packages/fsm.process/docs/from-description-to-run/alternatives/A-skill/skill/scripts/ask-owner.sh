#!/usr/bin/env bash
# ask-owner.sh <work> <questions.md>: put the session's questions to the process owner, print the answers.
# The owner is whatever OWNER_CMD names (a command given <questions file> <answers file>); the eval driver sets it to
# a fresh-context expert agent that read only the source. With no OWNER_CMD: prints "no owner" (keep your defaults as
# assumptions). The answers go to <questions>.json beside the questions; each call is logged in <work>/logs/owner.log.
set -u
[ $# -ge 2 ] || { echo "usage: ask-owner.sh <work> <questions.md>"; exit 2; }
work=$(cd "$1" && pwd); q=$2; case "$q" in /*) ;; *) q="$work/$q";; esac
[ -s "$q" ] || { echo "ask-owner: $q is missing or empty"; exit 2; }
a="${q%.md}.json"; mkdir -p "$work/logs"
if [ -z "${OWNER_CMD:-}" ]; then echo "no owner: decide each question yourself and record it as an assumption in RESULT.md"; exit 0; fi
t0=$(date +%s); echo "$(date +%H:%M:%S) ask $(basename "$q")" >> "$work/logs/owner.log"
$OWNER_CMD "$q" "$a" > "$work/logs/owner-call-$(basename "$q" .md).txt" 2>&1
echo "$(date +%H:%M:%S) answered $(basename "$q") in $(( $(date +%s) - t0 )) s" >> "$work/logs/owner.log"
[ -s "$a" ] && cat "$a" || { echo "no owner: no answer came back; decide each question yourself and record it as an assumption"; }
