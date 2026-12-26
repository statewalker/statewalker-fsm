#!/usr/bin/env bash
# check-c.sh <work> <report dir>: alternative C's check of a library, one run, no agent.
# Hard findings (the only ones that send work back without a review): a file that does not parse, a missing required
# output (MAPPING.md, a process chart), a validate error, a failed build. Everything else is advisory: validate
# --strict warnings, the layers (routes, rules), the route-sensitive data flow, the generated smoke paths, the mapping
# lint. Writes <report dir>/check.json { hard: [..], advisory: [{kind, text}], counts } and <report dir>/check.txt,
# keeps the logs in <work>/logs/check/ and the sequence diagram in <work>/logs/sequence.md.
# Env: FSM_CLI (the engine's CLI), SKILL_DIR (the skill's folder), CHECK_LIMIT (seconds per smoke path, 90).
set -u
work=$(mkdir -p "$1" && cd "$1" && pwd); rep=$(mkdir -p "$2" && cd "$2" && pwd)
here=$(cd "$(dirname "$0")" && pwd)
cli=${FSM_CLI:-/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs}
skill=${SKILL_DIR:-/home/user/statewalker-fsm/.claude/skills/fsm-process-from-description}
logs=$work/logs/check; mkdir -p "$logs" "$work/.home/_cli"
H=$rep/.hard; A=$rep/.advisory; : > "$H"; : > "$A"
hard() { echo "$*" >> "$H"; }; adv() { printf '%s\t%s\n' "$1" "$2" >> "$A"; }
txt=$rep/check.txt; : > "$txt"; say() { echo "$*" | tee -a "$txt" >/dev/null; }
# 1. required outputs and parsing
[ -f "$work/MAPPING.md" ] || hard "missing output: MAPPING.md"
ls "$work"/processes/*/process.fsm.json >/dev/null 2>&1 || hard "missing output: no processes/<Name>/process.fsm.json"
for f in $(find "$work/processes" "$work/paths" "$work/fixtures" -name '*.json' 2>/dev/null | grep -v '/smoke-'); do
  node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$f" 2>/dev/null || hard "does not parse: ${f#$work/}"
done
for f in "$work"/processes/*/process.fsm.json; do [ -f "$f" ] || continue; d=$(dirname "$f"); [ -f "$d/process.json" ] || hard "missing output: ${d#$work/}/process.json"; done
# C3: the short timer values live in processes/smoke-params.json; the skill's cases.mjs refuses any other key in
# cases.json, so a _shortParams the Designer put there is moved out first
[ -f "$work/processes/cases.json" ] && python3 - "$work/processes" <<'PY'
import json,os,sys
d=sys.argv[1]; f=os.path.join(d,"cases.json")
try: c=json.load(open(f))
except Exception: sys.exit(0)
if "_shortParams" in c:
  sp=os.path.join(d,"smoke-params.json"); old=json.load(open(sp)) if os.path.exists(sp) else {}
  old.update(c.pop("_shortParams")); json.dump(old,open(sp,"w"),indent=1); json.dump(c,open(f,"w"),indent=1)
PY
# 2. validate --strict: errors hard, warnings advisory
if ls "$work"/processes/*/process.fsm.json >/dev/null 2>&1; then
  node "$cli" validate "$work/processes" --strict > "$logs/validate-strict.txt" 2>&1
  grep -E '^error' "$logs/validate-strict.txt" | head -30 | while IFS= read -r l; do hard "validate: $l"; done
  grep -E '^warning' "$logs/validate-strict.txt" | head -30 | while IFS= read -r l; do adv validate "$l"; done
  say "validate --strict: $(grep -cE '^error' "$logs/validate-strict.txt") error(s), $(grep -cE '^warning' "$logs/validate-strict.txt") warning(s)"
  if ! grep -qE '^error' "$logs/validate-strict.txt"; then
    rm -rf "$work/.home/_build"
    node "$cli" build "$work/processes" --home "$work/.home/_build" > "$logs/build.txt" 2>&1 || hard "build failed: $(tail -3 "$logs/build.txt" | tr '\n' ' ')"
    say "build: $(grep -q . "$H" && grep -q '^build' "$H" && echo failed || echo ok)"
  fi
fi
# 3. static layers, data flow, smoke paths (only on a library that validates)
if ! grep -q . "$H"; then
  FSM_CLI="$cli" SKILL_DIR="$skill" ENGINE_CACHE="$work/.home/_cli" node "$here/static.mjs" "$work" --out "$logs" > "$logs/static.txt" 2>&1 \
    || hard "the static check (static.mjs) crashed: $(grep -m1 -E 'Error' "$logs/static.txt") (logs/check/static.txt): a fault of the check, reported so no run passes without it"
  grep -E '^(ROUTE|RULE|FLOW|STATIC)' "$logs/static.txt" | head -40 | while IFS= read -r l; do adv "$(echo "$l" | awk '{print $1"/"$2}')" "$l"; done
  grep -vE '^(ROUTE|RULE|FLOW|STATIC)' "$logs/static.txt" | while IFS= read -r l; do say "$l"; done
  # 4. the generated smoke paths, scripted stand-ins (CHECK_LAYERS=0: the layers ran above)
  smokes=$(ls "$work"/paths/smoke-*.json 2>/dev/null | xargs -n1 basename 2>/dev/null | sed 's/\.json$//' | tr '\n' ' ')
  if [ -n "$smokes" ]; then
    CHECK_LAYERS=0 CHECK_LIMIT=${CHECK_LIMIT:-90} FSM_CLI="$cli" "$skill/scripts/check.sh" "$work" $smokes > "$logs/smoke.txt" 2>&1
    grep -E '^(PASS|FAIL|REFUSED|NOT ENDED)' "$logs/smoke.txt" | while IFS= read -r l; do say "$l"; case "$l" in PASS*) ;; *) adv smoke "$l (logs/check/$(echo "$l" | awk '{print ($1=="NOT"?$3:$2)}').txt)";; esac; done
    grep -E '^(VALIDATE|BUILD|MISSING PROMPT)' "$logs/smoke.txt" | while IFS= read -r l; do adv smoke "$l"; done
    # C3: keep the generated paths that reproduce; a route the library does not follow moves to logs/check/unreproduced/
    # (still an advisory finding above: the Designer fixes the stand-ins or the chart, or contests it)
    mkdir -p "$logs/unreproduced"; rm -f "$logs/unreproduced"/*.json
    grep -E '^(FAIL|REFUSED|NOT ENDED)' "$logs/smoke.txt" | awk '{print ($1=="NOT"?$3:$2)}' | while read -r n; do [ -f "$work/paths/$n.json" ] && mv "$work/paths/$n.json" "$logs/unreproduced/"; done
    say "smoke kept: $(ls "$work"/paths/smoke-*.json 2>/dev/null | wc -l) path(s); unreproduced: $(ls "$logs/unreproduced"/*.json 2>/dev/null | wc -l) (logs/check/unreproduced/)"
  fi
  # a flat root (C3): more than eight leaves and no composite, advisory
  for f in "$work"/processes/*/process.fsm.json; do node -e 'const c=require(process.argv[1]);const leaves=(c.states??[]).filter(s=>!s.states?.length).length;const comps=(c.states??[]).filter(s=>s.states?.length).length;if(leaves>8&&!comps)console.log(`${c.key}: ${leaves} leaves at the root and no composite: group the phases (Design.md, Phases)`)' "$f"; done | while IFS= read -r l; do adv hierarchy "$l"; done
  # 5. the mapping lint and the sequence diagram
  node "$skill/scripts/mapping.mjs" "$work" > "$logs/mapping.txt" 2>&1 && echo "MAPPING.md: ok" >> "$logs/mapping.txt"
  grep -v '^MAPPING.md: ok' "$logs/mapping.txt" | grep . | head -20 | while IFS= read -r l; do adv mapping "$l"; done
  say "mapping: $(grep -q '^MAPPING.md: ok' "$logs/mapping.txt" && echo ok || echo "$(grep -vc '^MAPPING.md: ok' "$logs/mapping.txt") line(s)")"
  node "$cli" sequence "$work/processes" > "$work/logs/sequence.md" 2>&1 || true
  node "$cli" scopes "$work/processes" > "$work/logs/scopes.txt" 2>&1 || true
fi
python3 - "$H" "$A" "$rep/check.json" "$txt" <<'PY'
import json,sys
hard=[l for l in open(sys.argv[1]).read().splitlines() if l.strip()]
adv=[{"kind":l.split("\t",1)[0],"text":l.split("\t",1)[1]} for l in open(sys.argv[2]).read().splitlines() if "\t" in l]
txt=open(sys.argv[4]).read()
json.dump({"hard":hard,"advisory":adv,"counts":{"hard":len(hard),"advisory":len(adv)},"summary":txt},open(sys.argv[3],"w"),indent=1)
with open(sys.argv[4],"a") as f:
  f.write(f"hard: {len(hard)}\n"+"".join(f"  HARD {h}\n" for h in hard)+f"advisory: {len(adv)}\n"+"".join(f"  {a['kind']}: {a['text']}\n" for a in adv))
PY
rm -f "$H" "$A"
cat "$txt"
