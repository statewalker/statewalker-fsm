#!/usr/bin/env bash
# expert.sh <questions.md> <answers.json>: the owner for ask-owner.sh (OWNER_CMD). A fresh claude -p session with
# evals/harness/expert-prompt.md and the scenario's source only (EXPERT_SOURCE); its stream goes to
# <answers>.stream.jsonl, so metrics.mjs adds its tokens and cost (owner waits are taken out of machine time).
set -u; q=$1; a=$2
E=$(cd "$(dirname "$0")/../../../evals" && pwd)
d=$(mktemp -d "${TMPDIR:-/tmp}/expert.XXXXXX"); cp "$EXPERT_SOURCE" "$d/source.md"; cp "$q" "$d/questions.md"
sed -e "s#{{SOURCE}}#source.md#g; s#{{QUESTIONS}}#questions.md#g; s#{{OUT}}#answers.json#g" "$E/harness/expert-prompt.md" > "$d/prompt.md"
(cd "$d" && claude -p "$(cat prompt.md)" --model "${EXPERT_MODEL:-sonnet}" --allowedTools Read Write --permission-mode acceptEdits \
   --output-format stream-json --verbose > "${OWNER_STREAM:-${a%.json}.stream.jsonl}" 2>&1)
[ -s "$d/answers.json" ] && cp "$d/answers.json" "$a"; rm -rf "$d"
