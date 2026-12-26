#!/usr/bin/env bash
# ask-owner.sh <work> <questions.md>: put the session's questions to the process owner, print the answers.
# The owner is OWNER_CMD (given <questions file> <answers file>); the eval driver sets it to a fresh-context expert that
# read only the source. With no OWNER_CMD: "no owner" (decide, and record the choice as an assumption in RESULT.md).
# Answers go to <questions>.json; each call is logged in <work>/logs/owner.log. (After alternative A's ask-owner.sh.)
set -u
[ $# -ge 2 ] || { echo "usage: ask-owner.sh <work> <questions.md>"; exit 2; }
work=$(cd "$1" && pwd); q=$2; case "$q" in /*) ;; *) q="$work/$q";; esac
[ -s "$q" ] || { echo "ask-owner: $q is missing or empty"; exit 2; }
a="${q%.md}.json"; mkdir -p "$work/logs"
if [ -z "${OWNER_CMD:-}" ]; then echo "no owner: decide each question yourself and record it as an assumption in RESULT.md"; exit 0; fi
export OWNER_STREAM="$work/logs/owner-$(basename "$q" .md).stream.jsonl"
t0=$(date +%s); echo "$(date +%H:%M:%S) ask $(basename "$q")" >> "$work/logs/owner.log"
$OWNER_CMD "$q" "$a" > "$work/logs/owner-call-$(basename "$q" .md).txt" 2>&1
echo "$(date +%H:%M:%S) answered $(basename "$q") in $(( $(date +%s) - t0 )) s" >> "$work/logs/owner.log"
[ -s "$a" ] && cat "$a" || echo "no owner: no answer came back; decide each question yourself and record it as an assumption"
