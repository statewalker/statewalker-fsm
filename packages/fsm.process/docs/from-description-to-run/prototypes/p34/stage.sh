#!/usr/bin/env bash
# stage.sh <tag P3|P4> <scenario>: the driver's final check of the branch's model, staged in evals/runs/<tag>/<sc>
set -u
tag=$1; sc=$2; repo=/home/user/statewalker-fsm; E=$repo/packages/fsm.process/docs/from-description-to-run/evals
SCR=/tmp/claude-0/s/844160452701/scratchpad/p34; D=$SCR/D; W=$SCR/run/$sc; L=$W/.p
br=$(echo "$tag" | tr A-Z a-z); M=$W/$br; F=$SCR/final/$tag/$sc; out=$E/runs/$tag/$sc
export D_REPO=$repo D_SKILL_SCRIPTS=$repo/.claude/skills/fsm-process-from-description/scripts FSM_CLI=$repo/packages/fsm.process/scripts/cli.mjs
[ -n "$tag" ] && [ -n "$sc" ] || exit 2
rm -rf "${F:?}"; mkdir -p "$F"; cp "$M/model.json" "$M/source.md" "$F/"
for x in questions.json answers.json; do [ -f "$M/$x" ] && cp "$M/$x" "$F/"; done
(cd "$F" && "$D/check.sh" model.json . source.md > final-check.txt 2>&1); echo "final rc=$?"
node "$SCR/costs.mjs" "$L" > "$F/costs.json"
if [ "$tag" = P3 ]; then calls="model expert p3fix"; else calls="model expert p4r1 p4r2"; fi
node "$SCR/log.mjs" "$F/costs.json" "$F/final-check.txt" "$calls" "$tag" "$sc" "$F/LOG.md"
rm -rf "${out:?}"; mkdir -p "$out/logs/p"
for f in MAPPING.md RESULT.md LOG.md model.json questions.json answers.json source.md; do [ -f "$F/$f" ] && cp "$F/$f" "$out/"; done
for d in processes paths fixtures logs; do [ -d "$F/$d" ] && cp -r "$F/$d" "$out/"; done
mkdir -p "$out/logs/p"; cp "$F/costs.json" "$F/final-check.txt" "$out/logs/p/"
cp "$L"/driver.log "$L"/stages.txt "$L"/findings-* "$L"/prompt-*.md "$out/logs/p/" 2>/dev/null
cp -r "$L/expert" "$out/logs/p/" 2>/dev/null
for c in $calls; do [ -f "$L/$c.jsonl" ] && node "$SCR/transcript.mjs" "$L/$c.jsonl" "$out/logs/p/$c-transcript.txt"; done
echo "staged $out ($(tail -1 "$F/final-check.txt"))"
