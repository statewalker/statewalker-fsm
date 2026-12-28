#!/bin/bash
# scr.sh <rep> <variant:scenario>…: screens, never more than two writers at once with the comparison's own
S=/tmp/claude-0/s/133118587787/scratchpad; rep=$1; shift
E=/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/evals
V=v14; case $rep in all*) V=v15;; esac
export GROUND_DIR=$S/ground; export S rep EVALS_DIR=$E MUTATIONS_DIR=$E/mutations SCREEN_LOG=$S/screen FORMALIZE3_DIR=$S/frozen/$V/packages/fsm.process/docs/from-description-to-run/formalize3/ NODE_NO_WARNINGS=1
mkdir -p $S/screen
one() { v=${1%%:*}; s=${1#*:}; d=$S/screen/$rep/$v/$s; [ -f $d/row.json ] && return
  while [ "$(( $(pgrep -fc 'formalize3/formalize.mjs source.md') + $(pgrep -fc '^node .*/screen.mjs ') ))" -ge 2 ]; do sleep $((3 + RANDOM % 5)); done
  mkdir -p $d; cd $d; timeout 2400 node $S/screen.mjs $v $s $d > $d/log 2>&1; [ -f $d/row.json ] || echo "NOROW $v $s: $(tail -c 300 $d/log)" >> $S/screen/rows.jsonl; }
export -f one
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c 'one {}'
echo "SCREENED $rep" >> $S/screen/rows.jsonl
