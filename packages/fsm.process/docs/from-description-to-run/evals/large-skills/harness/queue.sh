#!/usr/bin/env bash
# queue.sh <slot name>: takes the lines of $SCRATCH/queue.txt one at a time (`<script> <arguments>`), until the file is
# empty. Run two of them: at most two heavy runs at once. Each job's output goes to $SCRATCH/jobs/.
set -u
cd "$(dirname "$0")"
mkdir -p "$SCRATCH/jobs"
while :; do
  job=$(flock "$SCRATCH/queue.lock" bash -c 'head -1 "$SCRATCH/queue.txt"; sed -i 1d "$SCRATCH/queue.txt"')
  [ -n "$job" ] || break
  echo "$(date -u +%FT%TZ) $1 start $job" >> "$SCRATCH/queue.log"
  # shellcheck disable=SC2086
  node $job > "$SCRATCH/jobs/$(echo "$job" | tr ' /' '__').log" 2>&1 < /dev/null
  echo "$(date -u +%FT%TZ) $1 end $? $job" >> "$SCRATCH/queue.log"
done
