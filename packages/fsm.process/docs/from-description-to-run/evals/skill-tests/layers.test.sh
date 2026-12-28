#!/usr/bin/env bash
# The layer checks against seeded faults: each fault is one edit to a copy of a library, and the layer must name it.
#   bash packages/fsm.process/docs/from-description-to-run/evals/skill-tests/layers.test.sh            FSM_CLI: the CLI (default: the repository's packages/fsm.process/scripts/cli.mjs)
# Rule faults (layer 2, cases.mjs) on skill-tests/purchase (kept out of the skill folder: it is a solved s1; a tables-only library: Formalize's fz7 export of a purchase
# request); route faults (layer 1, routes.mjs) on the skill's example; a replay fault on test/purchase's trace; the
# data-flow picker (paths-needed.mjs); check.sh stopping before any path on a layer finding; and the static check
# (static.mjs: an unreachable state, a read before write, an event no input produces, a missing required output).
# Prints one line per case (ok or FAIL) and exits 1 when any fails.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; root="$(cd "$here/../../../../../.." && pwd)"
skill="$root/.claude/skills/fsm-process-from-description"; scripts="$skill/scripts"
export FSM_CLI=${FSM_CLI:-"$root/packages/fsm.process/scripts/cli.mjs"}
tmp=$(mktemp -d "${TMPDIR:-/tmp}/layers-test.XXXXXX"); trap 'rm -rf "${tmp:?}"' EXIT
export ENGINE_CACHE="$tmp/_cli"
fails=0; n=0
# fresh <name> <library>: a copy of the library at $tmp/<name>
fresh() { rm -rf "${tmp:?}/$1"; cp -r "$2" "$tmp/$1"; }
# edit <file> <js>: runs the js with `c` the parsed JSON file (and `leaf(key)`, `parent(key)`), then writes `c` back
edit() { node -e 'const fs=require("fs");const f=process.argv[1];const c=JSON.parse(fs.readFileSync(f,"utf8"));
  const all=[];const walk=(s,p)=>{all.push([s,p]);(s.states??[]).forEach(x=>walk(x,s))};walk(c);
  const leaf=(k)=>all.find(([s])=>s.key===k)[0];const parent=(k)=>all.find(([s])=>s.key===k)[1];
  eval(process.argv[2]);fs.writeFileSync(f,JSON.stringify(c,null,1))' "$1" "$2"; }
# expect <label> <work> <flags> <pattern>: the layers exit 1 and print a line matching the pattern
expect() { local out; n=$((n + 1)); out=$(node "$scripts/layers.mjs" "$2" $3 2>&1); local st=$?
  if [ $st -ne 0 ] && grep -qE "$4" <<<"$out"; then echo "ok    $1"; else echo "FAIL  $1 (exit $st; wanted /$4/)"; sed 's/^/        /' <<<"$out" | head -8; fails=$((fails + 1)); fi; }
clean() { local out; n=$((n + 1)); out=$(node "$scripts/layers.mjs" "$2" $3 2>&1)
  if [ $? -eq 0 ]; then echo "ok    $1"; else echo "FAIL  $1 (findings on a clean library)"; sed 's/^/        /' <<<"$out" | head -8; fails=$((fails + 1)); fi; }

P="$here/purchase"; E="$skill/example"
PR=processes/PurchaseRequest/process.fsm.json
fresh p "$P"; clean "purchase: routes and cases clean" "$tmp/p" "--routes --cases"
fresh e "$E"; clean "example: routes clean (code-style: no table leaf)" "$tmp/e" "--routes --cases"

# A timer's event has a rule that is `false`, and a withdraw form beside a timer may be declined: neither is a finding.
WAITS='const l=leaf("CheckAmount");const e=l.events.at(-1).event;for(const k of Object.keys(l))if(!["key","description","outcome"].includes(k))delete l[k];
  const p=parent("CheckAmount");const gone=(p.transitions??[]).filter(t=>t[0]==="CheckAmount"&&t[1]!==e).map(t=>t[1]);
  l.after={"3d":e};l.asks={leave:{kind:"questions",message:"Leave?",schema:{type:"object",properties:{}}}};
  l.events=[{event:e,description:"Three days passed.",when:"false"},...gone.map(x=>({event:x,description:"Left.",when:"forms.leave.status == \"answered\""}))]'
fresh p "$P"; edit "$tmp/p/$PR" "$WAITS"; clean "a wait whose event only the clock sends, its withdraw form declined" "$tmp/p" --cases
cp "$tmp/p/$PR" "$tmp/wait.json"
edit "$tmp/p/$PR" 'const l=leaf("CheckAmount");delete l.asks;l.events.length=1;const p=parent("CheckAmount");p.transitions=p.transitions.filter(t=>t[0]!=="CheckAmount"||t[1]===l.events[0].event)'
clean "  and with no form at all, no gap" "$tmp/p" --cases
cp "$tmp/wait.json" "$tmp/p/$PR"; edit "$tmp/p/$PR" 'const l=leaf("CheckAmount");delete l.after'
expect "  and without its timer, both are findings" "$tmp/p" --cases 'RULE +(NO CASE|DECLINE) +PurchaseRequest/CheckAmount'

# A withdraw form beside a question: declined with an incomplete answer, the question is asked again; no finding.
SIDE='const l=leaf("ManagerReview");l.asks.leave={kind:"questions",message:"Leave?",schema:{type:"object",properties:{}}};
  l.events.push({event:l.events.at(-1).event,description:"Left.",when:"forms.leave.status == \"answered\""})'
fresh p "$P"; edit "$tmp/p/$PR" "$SIDE"; clean "a withdraw form beside a question, declined" "$tmp/p" --cases

# Layer 2, rule faults (cases.mjs), as VERIFICATION.md seeded them on this library.
fresh p "$P"; edit "$tmp/p/$PR" 'for(const r of leaf("ManagerReview").events) r.when=r.when.replace(`== "approve"`,`== "aprove"`)'
expect "a literal outside its enum (a typo)" "$tmp/p" --cases 'RULE +ENUM +PurchaseRequest/ManagerReview: .*"aprove"'
expect "  and the event it guards, produced by no case" "$tmp/p" --cases 'RULE +NO CASE +PurchaseRequest/ManagerReview: approved'
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("CheckAmount").events.reverse()'
expect "rules in the wrong order (a catch-all first)" "$tmp/p" --cases 'NO CASE +PurchaseRequest/CheckAmount: aboveThreshold'
fresh p "$P"; edit "$tmp/p/$PR" 'const r=leaf("FinanceReview").events.find(r=>r.event==="rejected");r.when=r.when.replace(/forms\.financeReview\.status == "declined" \|\| /,"")'
expect "a decline no rule takes (re-asked forever)" "$tmp/p" --cases 'RULE +DECLINE +PurchaseRequest/FinanceReview'
fresh p "$P"; edit "$tmp/p/$PR" 'const r=leaf("Order").events[0];r.when+=` && state.enteredAt > 0`'
expect "a rule reading the clock" "$tmp/p" --cases 'RULE +IMPURE +PurchaseRequest/Order'
fresh p "$P"; edit "$tmp/p/$PR" 'const r=leaf("Order").events[0];r.when=`(${r.when}) || vars.request.what == "apply-now"`'
noline() { local out; n=$((n + 1)); out=$(node "$scripts/layers.mjs" "$2" $3 2>&1)
  if ! grep -qE "$4" <<<"$out"; then echo "ok    $1"; else echo "FAIL  $1 (a line matches /$4/)"; grep -E "$4" <<<"$out" | sed 's/^/        /' | head -4; fails=$((fails + 1)); fi; }
noline "a literal holding \"now\" (\"apply-now\") is no clock" "$tmp/p" --cases 'IMPURE'
fresh p "$P"; edit "$tmp/p/$PR" 'const o=leaf("Order");o.events=o.events.filter(r=>r.event!=="ordered")'
expect "an event the chart routes and no rule sends" "$tmp/p" --cases 'NO CASE +PurchaseRequest/Order: ordered: no rule'
fresh p "$P"; edit "$tmp/p/$PR" 'const r=leaf("CheckAmount").events.find(r=>r.event==="withinThreshold");r.when="vars.request.amount <= params.financeThresholdEur - 1"'
expect "a gap between two bounds (the threshold itself)" "$tmp/p" --cases 'RULE +GAP +PurchaseRequest/CheckAmount'
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("FillIn").events[0].set={request:"forms.fillIn.value.nothing.amount"}'
expect "a set that fails where its rule holds" "$tmp/p" --cases 'RULE +SET FAILS +PurchaseRequest/FillIn: submitted'
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("Order").events[0].set={request:"{\"what\": params.site, \"why\": \"w\", \"amount\": 1}"}'
edit "$tmp/p/processes/PurchaseRequest/process.json" 'c.parameters.properties.site={type:"string"}'
expect "a set reading a parameter a run may start without" "$tmp/p" --cases 'RULE +SET FAILS +PurchaseRequest/Order: '
edit "$tmp/p/processes/PurchaseRequest/process.json" 'c.parameters.required=["site"]'
clean "  and passing once the parameter is required" "$tmp/p" --cases
fresh p "$P"; cat > "$tmp/p/processes/cases.json" <<'EOF'
{ "CheckAmount": [ { "name": "exactly at the threshold", "vars": { "request": { "what": "a", "why": "b", "amount": 5000 } }, "expect": "aboveThreshold" } ] }
EOF
edit "$tmp/p/processes/PurchaseRequest/process.json" 'c.parameters.properties.financeThresholdEur.default=5000'
expect "a hand case of cases.json the rules do not meet" "$tmp/p" --cases 'RULE +CASE FAILS +PurchaseRequest/CheckAmount: case "exactly at the threshold": expected aboveThreshold, got withinThreshold'
sed -i 's/"aboveThreshold"/"withinThreshold"/' "$tmp/p/processes/cases.json"
clean "  and passing once it says what the rules do" "$tmp/p" --cases

# warns <label> <work> <flags> <pattern>: the layers pass (exit 0) and print a warning line matching the pattern
warns() { local out; n=$((n + 1)); out=$(node "$scripts/layers.mjs" "$2" $3 2>&1); local st=$?
  if [ $st -eq 0 ] && grep -qE "$4" <<<"$out"; then echo "ok    $1"; else echo "FAIL  $1 (exit $st; wanted /$4/)"; sed 's/^/        /' <<<"$out" | head -8; fails=$((fails + 1)); fi; }
fresh p "$P"; edit "$tmp/p/$PR" 'const r=leaf("ManagerReview").events[0];r.when+=` && forms.managerReview.value.decision != ""`'
warns "a non-empty test on a required enum field (redundant)" "$tmp/p" --cases '^  redundant +PurchaseRequest/ManagerReview: forms.managerReview.value.decision != ""'
fresh p "$P"; edit "$tmp/p/$PR" 'const l=leaf("ManagerReview");l.asks.managerReview.schema.properties.question.minLength=1;const r=l.events[1];r.when=r.when.replace(` && has(forms.managerReview.value.question) && trim(forms.managerReview.value.question) != ""`,` && has(forms.managerReview.value.question)`)'
clean "a value the schema refuses (an empty question under minLength) is no gap" "$tmp/p" --cases

# Layer 1, route faults (routes.mjs) on the example (Talk: Propose, Chair, Length, Committee, Blurb, Confirm, Schedule).
TK=processes/Talk/process.fsm.json
fresh e "$E"; edit "$tmp/e/$TK" 'c.transitions=c.transitions.filter(t=>!(t[0]==="Length"&&t[1]==="long"))'
expect "a state nothing enters" "$tmp/e" --routes 'ROUTE +UNREACHABLE +Talk/Committee'
fresh e "$E"; edit "$tmp/e/$TK" 'for(const t of c.transitions)if(t[0]==="Schedule")t[2]="Schedule"'
expect "a loop with no way out" "$tmp/e" --routes 'ROUTE +DEAD END +Talk/Schedule'
# a composite G around Length that routes short out of it, but not long: long leaves G unrouted (the root takes it)
fresh e "$E"; edit "$tmp/e/$TK" 'const i=c.states.findIndex(s=>s.key==="Length");c.states[i]={key:"G",description:"Read the length.",outcome:"The length was read.",transitions:[["","*","Length"],["Length","short",""]],states:[c.states[i]]};c.transitions=c.transitions.map(t=>t[2]==="Length"?[t[0],t[1],"G"]:t[0]==="Length"?["G",t[1],t[2]]:t)'
expect "an event no level routes" "$tmp/e" --routes 'ROUTE +NO EXIT +Talk/G/Length: long'
fresh e "$E"; edit "$tmp/e/$TK" 'c.transitions=c.transitions.filter(t=>t[0]!=="Schedule")'
expect "a state left with no transition (its events end the process unrouted)" "$tmp/e" --routes 'ROUTE +(NO EXIT|DEAD END) +Talk'

# Replay: the walker against the engine's trace, on a chart changed since the trace was recorded.
fresh p "$P"; mkdir -p "$tmp/p/logs/check"; cp "$P/traces/blank-answers.trace.json" "$tmp/p/logs/check/"
clean "a trace the walker replays as the engine ran it" "$tmp/p" --routes
edit "$tmp/p/$PR" 'for(const t of c.transitions){if(t[0]==="CheckAmount")t[2]=t[2]==="Order"?"FinanceReview":"Order"}'
expect "a trace the chart no longer gives" "$tmp/p" --routes 'ROUTE +REPLAY +PurchaseRequest: trace blank-answers'

# The data-flow picker.
fresh p "$P"; n=$((n + 1)); out=$(node "$scripts/layers.mjs" "$tmp/p" --paths-needed)
if grep -q "paths-needed: 2 crossings, 2 covered, 0 no path checks; keep 1 of 6 paths: blank-answers" <<<"$out"; then echo "ok    paths-needed keeps one path of six"; else echo "FAIL  paths-needed: $out"; fails=$((fails + 1)); fi
for f in "$tmp"/p/paths/*.json; do edit "$f" 'delete c.forms;delete c.vars;delete c.files'; done
n=$((n + 1)); out=$(node "$scripts/layers.mjs" "$tmp/p" --paths-needed)
if grep -q "NEEDED .*PurchaseRequest: var managerQuestion (ManagerReview → AnswerQuestion)" <<<"$out"; then echo "ok    paths-needed names a crossing no path checks"; else echo "FAIL  paths-needed with no checks: $out"; fails=$((fails + 1)); fi

# check.sh: a layer finding stops it before any path.
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("CheckAmount").events.reverse()'
n=$((n + 1)); out=$(bash "$scripts/check.sh" "$tmp/p" 2>&1); st=$?
if [ $st -ne 0 ] && grep -q "^LAYERS FAILED" <<<"$out" && ! grep -qE "^(PASS|FAIL) " <<<"$out"; then echo "ok    check.sh stops on a layer finding"; else echo "FAIL  check.sh: exit $st"; sed 's/^/        /' <<<"$out" | tail -8; fails=$((fails + 1)); fi
n=$((n + 1)); out=$(bash "$scripts/check.sh" --routes --cases "$tmp/p" 2>&1); st=$?
if [ $st -ne 0 ] && grep -q "^RULE  NO CASE" <<<"$out" && grep -q "^routes: ok" <<<"$out"; then echo "ok    check.sh --routes --cases"; else echo "FAIL  check.sh --routes --cases: exit $st"; sed 's/^/        /' <<<"$out" | tail -8; fails=$((fails + 1)); fi

# A run the engine refuses to start fails its path at once, with the reason (it was waited on to the limit).
fresh p "$P"; edit "$tmp/p/processes/PurchaseRequest/process.json" 'c.parameters.properties.site={type:"string"};c.parameters.required=["site"]'
n=$((n + 1)); first=$(basename "$(ls "$tmp/p/paths"/*.json | head -1)" .json); out=$(CHECK_LAYERS=0 CHECK_LIMIT=20 bash "$scripts/check.sh" "$tmp/p" scripted "$first" 2>&1)
if grep -q "^FAIL .*the run did not start: .*site is required" <<<"$out"; then echo "ok    a run that does not start fails its path, with the reason"; else echo "FAIL  a run that does not start"; sed 's/^/        /' <<<"$out" | tail -4; fails=$((fails + 1)); fi

# sealed.sh: a real agent's run reaches a faked tool only by its name, and no credentials.
mkdir -p "$tmp/fakes" "$tmp/real"; printf '#!/bin/sh\necho fake\n' > "$tmp/fakes/tracker"; printf '#!/bin/sh\necho "real $GH_TOKEN"\n' > "$tmp/real/tracker"; chmod +x "$tmp/fakes/tracker" "$tmp/real/tracker"
n=$((n + 1)); out=$(GH_TOKEN=secret PATH="$tmp/fakes:$tmp/real:$PATH" bash "$scripts/sealed.sh" "$tmp/fakes" sh -c "tracker; $tmp/real/tracker; echo \$GH_HOST; exit 3" 2>&1); st=$?
if [ $st -eq 3 ] && grep -qx "fake" <<<"$out" && grep -qx "fake.invalid" <<<"$out" && ! grep -q secret <<<"$out" && { grep -q "can still be called by path" <<<"$out" || grep -q "out of reach" <<<"$out"; }; then echo "ok    sealed.sh: no real tool, no credentials"; else echo "FAIL  sealed.sh: exit $st"; sed 's/^/        /' <<<"$out"; fails=$((fails + 1)); fi

# The static check (static.mjs, check.sh --static): reachability with witnesses, triggers, data flow; no run.
# sexpect <label> <work> <exit> <pattern>: static.mjs exits <exit> and prints a line matching the pattern
sexpect() { local out; n=$((n + 1)); out=$(node "$scripts/static.mjs" "$2" 2>&1); local st=$?
  if [ $st -eq "$3" ] && grep -qE "$4" <<<"$out"; then echo "ok    $1"; else echo "FAIL  $1 (exit $st, wanted $3 and /$4/)"; sed 's/^/        /' <<<"$out" | head -8; fails=$((fails + 1)); fi; }
fresh p "$P"; sexpect "static: purchase clean" "$tmp/p" 0 '^static: ok, 0 warning'
fresh e "$E"; sexpect "static: example clean" "$tmp/e" 0 '^static: ok, 0 warning'
fresh p "$P"; n=$((n + 1)); out=$(node "$scripts/static.mjs" "$tmp/p" --witness)
if grep -q "witness PurchaseRequest/Order: FillIn:submitted ManagerReview:approved CheckAmount:withinThreshold" <<<"$out" && grep -q "witness PurchaseRequest end ordered:" <<<"$out"; then echo "ok    static --witness: a shortest event sequence per state and end"; else echo "FAIL  static --witness"; sed 's/^/        /' <<<"$out" | head -12; fails=$((fails + 1)); fi
# an event no input produces: its rule can never hold (an error), and the state only it leads to is unreachable
fresh p "$P"; edit "$tmp/p/$PR" 'for(const t of c.transitions) if(t[0]==="ManagerReview"&&t[1]==="sendBack") t[2]="FillIn"; leaf("CheckAmount").events.unshift({event:"exactlyAt",when:"vars.request.amount > 10 && vars.request.amount < 5"}); c.transitions.push(["CheckAmount","exactlyAt","AnswerQuestion"])'
sexpect "static: an event no input produces" "$tmp/p" 1 '^ERROR RULE +NO CASE +PurchaseRequest/CheckAmount: exactlyAt: .*nor with the data its witness route leaves'
sexpect "  and an unreachable state (reached only through it)" "$tmp/p" 1 '^warn +REACH +UNREACHABLE +PurchaseRequest/AnswerQuestion: reached only through an event no input produces \(CheckAmount:exactlyAt\)'
# a cell read before any write on every route (an error), and on one branch only (a warning)
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("FillIn").inputs={variables:[{name:"orderNumber"}]}'
sexpect "static: a read before any write" "$tmp/p" 1 '^ERROR DATA +READ BEFORE WRITE +PurchaseRequest/FillIn orderNumber: .*\(route: \(start\)\)'
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("Order").inputs.variables.push({name:"managerQuestion"})'
sexpect "static: a read before write on one branch" "$tmp/p" 0 '^warn +DATA +READ BEFORE WRITE +PurchaseRequest/Order managerQuestion: .*\(route: FillIn:submitted ManagerReview:approved CheckAmount:withinThreshold\)'
edit "$tmp/p/$PR" 'leaf("Order").inputs.variables.at(-1).required=false'
sexpect "  and quiet once the read is guarded (required: false)" "$tmp/p" 0 '^static: ok, 0 warning'
# a required output a table leaf leaves without writing
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("CheckAmount").outputs={variables:[{name:"route",schema:{type:"string"}}]}'
sexpect "static: a missing required output" "$tmp/p" 1 '^ERROR DATA +MISSING OUTPUT +PurchaseRequest/CheckAmount route: a required output that withinThreshold leaves without writing'
edit "$tmp/p/$PR" 'leaf("CheckAmount").events.forEach(r=>r.set={route:JSON.stringify(r.event)})'
sexpect "  and quiet once every rule sets it" "$tmp/p" 0 '^static: ok, 0 warning'
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("CheckAmount").outputs={variables:[{name:"route",schema:{type:"string"}}]}'
mkdir -p "$tmp/p/processes/PurchaseRequest/handlers/main"; printf 'export async function CheckAmount(ctx: any) {\n  ctx.variables.route = "checked";\n}\n' > "$tmp/p/processes/PurchaseRequest/handlers/main/purchase.ts"
sexpect "  and quiet when a handler beside the table writes it (it runs before the table)" "$tmp/p" 0 '^static: ok, 0 warning'
fresh p "$P"; n=$((n + 1)); out=$(bash "$scripts/check.sh" --static "$tmp/p" 2>&1); st=$?
if [ $st -eq 0 ] && grep -q "^static: ok" <<<"$out" && [ -f "$tmp/p/logs/check/static.json" ]; then echo "ok    check.sh --static (logs/check/static.json)"; else echo "FAIL  check.sh --static: exit $st"; sed 's/^/        /' <<<"$out" | tail -6; fails=$((fails + 1)); fi
# regressions from v1/s4: a start parameter is free (its default "" is one sample, not its value), in the rule cases,
# the reachability pruning and the generated paths; and data flow over a pruned graph whose composite the fixpoint never reached
fresh p "$P"; rm -rf "$tmp/p/paths"; edit "$tmp/p/processes/PurchaseRequest/process.json" 'c.parameters.properties.costCentre={type:"string",description:"The cost centre, empty when none.",default:""}'
edit "$tmp/p/$PR" 'const r=leaf("Order").events.find(r=>r.event==="ordered");r.when+=" && trim(params.costCentre) != \"\""'
sexpect "static: a start parameter read by a rule is free (default \"\" is one sample)" "$tmp/p" 0 '^static: ok, 0 warning'
n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --smoke "$tmp/p" 2>&1)
if grep -q "^smoke: PASS" <<<"$out" && grep -q '"costCentre": "x"' "$tmp/p/logs/check/smoke.path.json"; then echo "ok      and the smoke path sets it (params in the path file)"; else echo "FAIL  smoke with a free parameter"; grep "^smoke" <<<"$out" | sed 's/^/        /'; fails=$((fails + 1)); fi
fresh p "$P"; edit "$tmp/p/$PR" 'const i=c.states.findIndex(s=>s.key==="FinanceReview");c.states[i]={key:"G",description:"Finance.",outcome:"Finance decided.",transitions:[["","*","FinanceReview"],["FinanceReview","approved",""],["FinanceReview","rejected",""]],states:[c.states[i]]};c.transitions=c.transitions.map(t=>t[2]==="FinanceReview"?[t[0],t[1],"G"]:t[0]==="FinanceReview"?["G",t[1],t[2]]:t);leaf("CheckAmount").events.find(r=>r.event==="aboveThreshold").when="vars.request.amount > 10 && vars.request.amount < 5"'
sexpect "static: data flow over a composite the pruning cut off (no TypeError)" "$tmp/p" 1 '^ERROR RULE +NO CASE +PurchaseRequest/CheckAmount: aboveThreshold'
n=$((n + 1)); if ! node "$scripts/static.mjs" "$tmp/p" 2>&1 | grep -q TypeError; then echo "ok      and no crash"; else echo "FAIL  dataflow crashes on a pruned composite"; fails=$((fails + 1)); fi
# --paths (smoke.mjs generatePaths): a generated path per end, uncovered decision branch and loop through a person
fresh p "$P"; n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --paths "$tmp/p" 2>&1); st=$?
if [ $st -eq 0 ] && grep -q "^paths: 13 generated for PurchaseRequest (13 pass, 0 fail), 1 not generated; ends 2/2, decision branches 15/15" <<<"$out" \
  && [ -f "$tmp/p/paths/gen-ordered-1.json" ] && [ -f "$tmp/p/paths/gen-rejected-5.json" ] && ! grep -qE "^  (FAIL|WRITTEN)" <<<"$out"; then echo "ok    --paths: purchase, every end and decision branch a generated path, each passing"
else echo "FAIL  --paths on purchase: exit $st"; grep -E "^paths|^  " <<<"$out" | sed 's/^/        /' | head -16; fails=$((fails + 1)); fi
n=$((n + 1)); if grep -q "loop AnswerQuestion:submitted ManagerReview:sendBack (ordered, 6 steps" <<<"$out" && grep -q "not generated loop FinanceReview:reask" <<<"$out"; then echo "ok    --paths: a send-back taken once then accepted; an unsolvable re-ask named"
else echo "FAIL  --paths loops"; grep -E "loop" <<<"$out" | sed 's/^/        /'; fails=$((fails + 1)); fi
cp -r "$tmp/p/paths" "$tmp/p-gen1"; bash "$scripts/check.sh" --static --paths "$tmp/p" >/dev/null 2>&1
hand_same=1; for f in "$P"/paths/*.json; do cmp -s "$f" "$tmp/p/paths/$(basename "$f")" || hand_same=; done
n=$((n + 1)); if diff -r "$tmp/p-gen1" "$tmp/p/paths" >/dev/null && [ -n "$hand_same" ]; then echo "ok    --paths: byte-identical on a second run, hand paths untouched"
else echo "FAIL  --paths not reproducible"; diff -r "$tmp/p-gen1" "$tmp/p/paths" | head -8 | sed 's/^/        /'; fails=$((fails + 1)); fi
# a generated path a session took over is never replaced or removed: one without the mark (adopted as it stands) and
# one edited since keep their bytes and names, the new paths take the next free gen-<end>-<n>, every other gen-* marked
fresh q "$tmp/p"; n=$((n + 1))
gen_ok=$(node -e 'const fs=require("fs"),d=process.argv[1];const ps=fs.readdirSync(d).filter(f=>f.startsWith("gen-")).map(f=>require(d+"/"+f));
  console.log(ps.length&&ps.every(p=>p.generated===true&&/^[0-9a-f]{64}$/.test(p.hash))?1:0)' "$tmp/q/paths")
edit "$tmp/q/paths/gen-ordered-1.json" 'delete c.generated'
edit "$tmp/q/paths/gen-rejected-5.json" 'c.note="taken over"'
cp "$tmp/q/paths/gen-ordered-1.json" "$tmp/q-adopted.json"; cp "$tmp/q/paths/gen-rejected-5.json" "$tmp/q-edited.json"
outq=$(bash "$scripts/check.sh" --static --paths "$tmp/q" 2>&1)
if [ "$gen_ok" = 1 ] && grep -q "^paths: 13 generated for PurchaseRequest (13 pass, 0 fail)" <<<"$outq" \
  && cmp -s "$tmp/q/paths/gen-ordered-1.json" "$tmp/q-adopted.json" && cmp -s "$tmp/q/paths/gen-rejected-5.json" "$tmp/q-edited.json" \
  && node -e 'const fs=require("fs"),d=process.argv[1];const fsn=fs.readdirSync(d).filter(f=>f.startsWith("gen-"));
    const marked=fsn.filter(f=>require(d+"/"+f).generated===true&&!require(d+"/"+f).note);
    process.exit(fsn.length===15&&marked.length===13&&fsn.includes("gen-ordered-2.json")&&fsn.includes("gen-rejected-6.json")?0:1)' "$tmp/q/paths"; then
  echo "ok    --paths: each generated path marked; a path taken over (unmarked or edited) kept, bytes and name, the rest regenerated beside it"
else echo "FAIL  --paths over paths a session took over (marked $gen_ok)"; grep -E "^paths" <<<"$outq" | sed 's/^/        /'; ls "$tmp/q/paths" | sed 's/^/        /'; fails=$((fails + 1)); fi
# cases.json rows' vars that name start parameters are start-parameter samples (libraryParams, given the library)
echo '{ "CheckAmount": [ { "name": "a raised threshold", "vars": { "financeThresholdEur": 1234, "request": { "what": "a", "why": "b", "amount": 2000 } }, "expect": "aboveThreshold" } ] }' > "$tmp/q/processes/cases.json"
n=$((n + 1)); outq=$(node --input-type=module -e '
  const [scripts, work] = process.argv.slice(1);
  const { libraryParams } = await import(`${scripts}/smoke.mjs`); const { loadLibrary } = await import(`${scripts}/routes.mjs`);
  const loaded = await loadLibrary(work);
  const s = libraryParams(work, "PurchaseRequest", { lib: loaded.lib }).find((x) => x.from.startsWith("processes/cases.json CheckAmount"));
  console.log(JSON.stringify(s));' "$scripts" "$tmp/q" 2>&1)
if grep -q '"params":{"financeThresholdEur":1234},' <<<"$outq" && grep -q '"sample":true' <<<"$outq" && grep -q '"route":\["CheckAmount:aboveThreshold"\]' <<<"$outq"; then
  echo "ok    cases.json rows: the vars naming start parameters are start-parameter samples, routed by their leaf and event"
else echo "FAIL  cases.json rows as start-parameter samples"; sed 's/^/        /' <<<"$outq" | head -4; fails=$((fails + 1)); fi
# regressions from the evaluation of an alternative library:
# (1) a rule taking its event both by a decline and by an answer (`status == "declined" || value.decision == "reject"`)
# is two branches, each a path of its own: the decline, and an answer that satisfies the other side
n=$((n + 1)); if grep -q "PASS paths/gen-.*branch ManagerReview:rejected (declined)" <<<"$out" && grep -q "PASS paths/gen-.*branch ManagerReview:rejected (answered)" <<<"$out" \
  && grep -q "PASS paths/gen-.*branch FinanceReview:rejected (answered)" <<<"$out" \
  && node -e 'const fs=require("fs"),d=process.argv[1];const ps=fs.readdirSync(d).filter(f=>f.startsWith("gen-")).map(f=>require(d+"/"+f));
    const by=(id,t)=>ps.some(p=>p.route.includes(id[0].toUpperCase()+id.slice(1)+":rejected")&&p.answers.some(a=>a.request===id&&t(a)));
    process.exit(["managerReview","financeReview"].every(id=>by(id,a=>a.decline)&&by(id,a=>a.value?.decision==="reject"))?0:1)' "$tmp/p/paths"
then echo "ok    --paths: a decline-or-answer rule gets both a decline path and an answer (decision reject) path"
else echo "FAIL  --paths: decline-or-answer branches"; grep -E "rejected" <<<"$out" | sed 's/^/        /'; fails=$((fails + 1)); fi
# (2) a generated path pins its own route: the visits its walk made and the variables its decisions read (CheckAmount's
# vars.request.amount), so no AMBIGUOUS line names a generated path (a hand path of the same end passed its checks)
n=$((n + 1)); if node -e 'const fs=require("fs"),d=process.argv[1];const ps=fs.readdirSync(d).filter(f=>f.startsWith("gen-")).map(f=>[f,require(d+"/"+f)]);
    const bad=ps.filter(([f,p])=>!p.visits||!Object.keys(p.visits).length||(p.route.some(r=>r.startsWith("CheckAmount:"))&&typeof p.vars?.["request.amount"]!=="number"));
    if(bad.length){console.log(bad.map(([f])=>f).join(" "));process.exit(1)}' "$tmp/p/paths"
then echo "ok    --paths: each generated path has the visits of its walk and the variables its decisions read"
else echo "FAIL  --paths: generated paths without visits or vars"; fails=$((fails + 1)); fi
n=$((n + 1)); out2=$(bash "$scripts/check.sh" "$tmp/p" 2>&1); st=$?
if [ $st -eq 0 ] && [ "$(grep -c '^PASS ' <<<"$out2")" = 19 ] && ! grep -q "^AMBIGUOUS" <<<"$out2"; then echo "ok    check.sh: hand and generated paths all pass, none AMBIGUOUS"
else echo "FAIL  check.sh with generated paths: exit $st"; grep -vE "^PASS" <<<"$out2" | grep -E "^(FAIL|NOT|REFUSED|AMBIGUOUS)" | sed 's/^/        /' | head -8; fails=$((fails + 1)); fi
# (3) the flags in any position (check.sh <work> --static ran agent "--static" and hung), an unknown --flag a usage error
n=$((n + 1)); out2=$(timeout 120 bash "$scripts/check.sh" "$tmp/p" --static 2>&1); st=$?
if [ $st -eq 0 ] && grep -q "^static: ok" <<<"$out2"; then echo "ok    check.sh <work> --static (the flag after the folder)"; else echo "FAIL  check.sh <work> --static: exit $st"; sed 's/^/        /' <<<"$out2" | tail -4; fails=$((fails + 1)); fi
n=$((n + 1)); out2=$(timeout 120 bash "$scripts/check.sh" "$tmp/p" --mapping 2>&1); st=$?
if [ $st -eq 0 ] && grep -q "^MAPPING.md: ok" <<<"$out2"; then echo "ok    check.sh <work> --mapping"; else echo "FAIL  check.sh <work> --mapping: exit $st"; sed 's/^/        /' <<<"$out2" | tail -4; fails=$((fails + 1)); fi
for args in "$tmp/p --bogus" "--bogus $tmp/p" "$tmp/p scripted blank-answers --x" "$tmp/p --static --routes" "--static"; do
  n=$((n + 1)); out2=$(timeout 30 bash "$scripts/check.sh" $args 2>&1); st=$?
  if [ $st -eq 2 ] && grep -q "^usage: check.sh" <<<"$out2"; then echo "ok    check.sh ${args//$tmp\//}: a usage error (exit 2), no hang"
  else echo "FAIL  check.sh ${args//$tmp\//}: exit $st (124: it hung)"; sed 's/^/        /' <<<"$out2" | tail -3; fails=$((fails + 1)); fi
done
# an approval ask with no schema of its own: the engine's (decision approve|reject, comment) is the one solved
# (no hand paths: their answers are samples the walker would find the decision in)
fresh p "$P"; rm -rf "$tmp/p/paths"; edit "$tmp/p/$PR" 'delete leaf("FinanceReview").asks.financeReview.schema; for(const t of c.transitions) if(t[0]==="CheckAmount") t[2]="FinanceReview"'
n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --smoke --paths "$tmp/p" 2>&1)
if grep -q "^smoke: PASS" <<<"$out" && grep -q "decision branches 15/15" <<<"$out" && ! grep -q "takes approved" <<<"$out"; then echo "ok    an approval ask without a schema takes the engine's (smoke and --paths)"
else echo "FAIL  approval ask without a schema"; grep -E "^smoke|^paths|FinanceReview" <<<"$out" | sed 's/^/        /' | head -6; fails=$((fails + 1)); fi
# an agent leaf whose acceptance rule is cross-field (B1/s5's Outline: sizes and items matched against the inputs): no
# schema-minimal output takes it, the library's stand-in row does once filled from the route's inputs ({{inputs.…}})
fresh p "$P"; rm -rf "$tmp/p/paths"; edit "$tmp/p/$PR" 'const i=c.states.findIndex(s=>s.key==="CheckAmount");
  c.states.splice(i,0,{key:"Quote",roles:["assistant"],description:"Split the amount into a quote.",outcome:"lines hold the item and its delivery, adding up to the amount.",
    inputs:{variables:[{name:"request",description:"The request."}]},
    outputs:{variables:[{name:"event",description:"quoted, once the quote is made."},{name:"lines",description:"The quote lines: { item, amount }.",creates:true,schema:{type:"array",items:{type:"object",properties:{item:{type:"string"},amount:{type:"number"}},required:["item","amount"]}}}]},
    agent:{tools:["read_data"]},rounds:{max:3,onExhausted:"checkFailed"},
    events:[{event:"quoted",description:"The quote passed the check.",message:"Check: two lines, one of them Delivery, adding up to the amount.",
      when:"outputs.event == \"quoted\" && size(outputs.lines) == 2 && outputs.lines.exists(l, l.item == \"Delivery\") && outputs.lines[0].amount + outputs.lines[1].amount == vars.request.amount"}]});
  c.transitions=c.transitions.map(t=>t[0]==="ManagerReview"&&t[1]==="approved"?[t[0],t[1],"Quote"]:t);
  c.transitions.push(["Quote","quoted","CheckAmount"],["Quote","revise","Quote"],["Quote","checkFailed",""],["Quote","failed",""])'
mkdir -p "$tmp/p/processes/PurchaseRequest/prompts" "$tmp/p/processes/PurchaseRequest/scripted"
echo 'Split the `request` amount into two quote lines, the item and `Delivery`, adding up to it. Return `lines` and `event`: `quoted`.' > "$tmp/p/processes/PurchaseRequest/prompts/Quote.md"
QS="$tmp/p/processes/PurchaseRequest/scripted/standins.json"
cat > "$QS" <<'EOF'
{ "Quote": [ { "outputs": { "event": "quoted", "lines": [ { "item": "{{inputs.request.what}}", "amount": "{{inputs.request.amount}}" }, { "item": "Delivery", "amount": 0 } ] } } ] }
EOF
n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --paths "$tmp/p" 2>&1); st=$?
gen=$(node -e 'console.log(JSON.stringify(require(process.argv[1]).Quote.filter((r)=>r.when?.path)))' "${QS%.json}.gen.json")
if [ $st -eq 0 ] && grep -q "^paths: 13 generated for PurchaseRequest (13 pass, 0 fail), 1 not generated; ends 2/2, decision branches 15/15" <<<"$out" \
  && ! grep "not generated" <<<"$out" | grep -q Quote && grep -q '"item":"Delivery"' <<<"$gen" && ! grep -q '{{' <<<"$gen"; then
  echo "ok    --paths: a cross-field agent rule only a stand-in row meets, the row filled from the route's inputs"
else echo "FAIL  --paths with a cross-field agent rule: exit $st"; grep -E "^paths|^  " <<<"$out" | sed 's/^/        /' | head -8; fails=$((fails + 1)); fi
echo '{}' > "$QS"; rm -f "$tmp/p/paths"/gen-*.json
n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --paths "$tmp/p" 2>&1)
if grep -q "not generated end ordered (PurchaseRequest/Quote: no output of its agent takes quoted" <<<"$out"; then echo "ok      and named when no row meets it"
else echo "FAIL  cross-field rule without a row"; grep -E "^paths|not generated" <<<"$out" | sed 's/^/        /' | head -4; fails=$((fails + 1)); fi
# a cases.json row of the agent leaf is an output sample after the stand-in rows (none here): a rule only a fixed
# output meets (a desk and its delivery adding up to 100), taken from the row's outputs (its declared outputs given in
# `vars`, as the rule cases read them)
edit "$tmp/p/$PR" 'const r=leaf("Quote").events[0];r.when="outputs.event == \"quoted\" && size(outputs.lines) == 2 && outputs.lines.exists(l, l.item == \"Delivery\") && outputs.lines[0].amount + outputs.lines[1].amount == 100 && outputs.lines[0].item == \"Desk\""'
rm -f "$tmp/p/paths"/gen-*.json; out=$(bash "$scripts/check.sh" --static --paths "$tmp/p" 2>&1)
n=$((n + 1)); if grep -q "not generated end ordered (PurchaseRequest/Quote: no output of its agent takes quoted" <<<"$out"; then echo "ok    --paths: a fixed cross-field agent rule, no row: not generated"
else echo "FAIL  fixed cross-field rule without a row"; grep -E "^paths|not generated" <<<"$out" | sed 's/^/        /' | head -4; fails=$((fails + 1)); fi
echo '{ "Quote": [ { "name": "a desk and its delivery", "vars": { "event": "quoted", "lines": [ { "item": "Desk", "amount": 60 }, { "item": "Delivery", "amount": 40 } ] }, "expect": "quoted" } ] }' > "$tmp/p/processes/cases.json"
cp "$QS" "$tmp/qs-before.json"; rm -f "$tmp/p/paths"/gen-*.json
n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --paths "$tmp/p" 2>&1)
gen=$(node -e 'console.log(JSON.stringify(require(process.argv[1]).Quote??[]))' "${QS%.json}.gen.json")
if grep -qE "^paths: [0-9]+ generated for PurchaseRequest \([0-9]+ pass, 0 fail\)" <<<"$out" && ! grep "not generated" <<<"$out" | grep -q Quote \
  && grep -q '"item":"Desk"' <<<"$gen" && cmp -s "$QS" "$tmp/qs-before.json"; then echo "ok      and taken from a cases.json row's outputs, standins.json untouched"
else echo "FAIL  cases.json row as an output sample"; grep -E "^paths|not generated" <<<"$out" | sed 's/^/        /' | head -6; fails=$((fails + 1)); fi
# a path playing generated rows, taken over: on the next run its rows stay in standins.gen.json, gated to it alone,
# and a hand row a session gated to it in standins.json is not moved out
taken=none; for f in "$tmp/p/paths"/gen-*.json; do grep -q '"Quote:quoted"' "$f" && { taken=$(basename "$f" .json); break; }; done
edit "$tmp/p/paths/$taken.json" 'delete c.generated'
node -e 'const fs=require("fs"),f=process.argv[1];const c=JSON.parse(fs.readFileSync(f,"utf8"));c.Quote=[{when:{path:{matches:`^(${process.argv[2]})$`}},outputs:{event:"quoted",lines:[{item:"Desk",amount:50},{item:"Delivery",amount:50}]}}];fs.writeFileSync(f,JSON.stringify(c,null,1))' "$QS" "$taken"
cp "$QS" "$tmp/qs-before.json"; rm -f "$tmp/p/processes/cases.json"
n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --paths "$tmp/p" 2>&1)
if [ -f "$tmp/p/paths/$taken.json" ] && cmp -s "$QS" "$tmp/qs-before.json" && node -e 'const g=require(process.argv[1]).Quote??[];process.exit(g.some(r=>r.when?.path?.matches===`^(${process.argv[2]})$`&&r.outputs?.lines?.[1]?.amount===40)?0:1)' "${QS%.json}.gen.json" "$taken"; then
  echo "ok      and a path taken over keeps its generated rows (gated to it) and its hand rows in standins.json"
else echo "FAIL  rows of a path taken over ($taken)"; grep -E "^paths" <<<"$out" | sed 's/^/        /'; fails=$((fails + 1)); fi
# v1.3 regressions from the evaluations of alternative B (B2/s3, s4, s6, s7):
# (1) both check modes give a rule finding one severity: a set that fails is an error to the layers and to static
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("FillIn").events[0].set={...leaf("FillIn").events[0].set,n:"int(forms.fillIn.value.what)"}'
expect "a set that fails at run time (int of a text)" "$tmp/p" --cases 'RULE +SET FAILS +PurchaseRequest/FillIn: submitted'
sexpect "static: a set that fails is an error there too (as in the layers)" "$tmp/p" 1 '^ERROR RULE +SET FAILS +PurchaseRequest/FillIn: submitted'
# (1) a set is evaluated only where the engine reaches it: a catch-all after rules that hold first is not blamed
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("CheckAmount").events.push({event:"withinThreshold",description:"Fallback.",when:"true",set:{route:"vars.nothing[0]"}})'
noline "a catch-all's set the engine never reaches is no SET FAILS" "$tmp/p" --cases 'SET FAILS'
# (1) the cases take the values the routes leave: a list FillIn sets, appended to by Order
fresh p "$P"; edit "$tmp/p/$PR" 'leaf("FillIn").events[0].set={...leaf("FillIn").events[0].set,log:"[]"};leaf("FillIn").outputs={variables:[...(leaf("FillIn").outputs?.variables??[]),{name:"log",required:false}]};const r=leaf("Order").events.find(r=>r.event==="ordered");r.set={...(r.set??{}),log:"vars.log + [1]"};leaf("Order").inputs.variables.push({name:"log"})'
clean "a variable every route sets is seeded with the value it gets (a list, not \"\")" "$tmp/p" --cases
n=$((n + 1)); out=$(CASES_NO_SEEDS=1 node "$scripts/layers.mjs" "$tmp/p" --cases 2>&1)
if grep -qE "SET FAILS +PurchaseRequest/Order: ordered" <<<"$out"; then echo "ok      and without the route seeds the typed default fails (the regression)"; else echo "FAIL  seeds: no SET FAILS without them"; fails=$((fails + 1)); fi
# (6) a list of objects is filled from its items' schema, not with "x"
fresh p "$P"; edit "$tmp/p/$PR" 'const fi=leaf("FillIn");fi.outputs={variables:[...(fi.outputs?.variables??[]),{name:"lines",required:false,schema:{type:"array",items:{type:"object",properties:{qty:{type:"integer",minimum:1},item:{type:"string"}},required:["qty","item"]}}}]};fi.events[0].set={...fi.events[0].set,lines:"[{\"qty\": 1, \"item\": \"a\"}]"};const o=leaf("Order");o.inputs.variables.push({name:"lines"});const r=o.events.find(r=>r.event==="ordered");r.when+=" && vars.lines.all(l, l.qty > 0 && l.item != \"\")"'
clean "a list of objects gets items built from its schema (no false NO CASE)" "$tmp/p" --cases
# (2) the generated paths start from fixtures/smoke-params.json, never from a hand path's params
fresh p "$P"; mkdir -p "$tmp/p/fixtures"; echo '{ "params": { "financeThresholdEur": 777 }, "expect": "ordered" }' > "$tmp/p/fixtures/smoke-params.json"
edit "$tmp/p/paths/blank-answers.json" 'c.params={financeThresholdEur:4242}'
bash "$scripts/check.sh" --static --paths "$tmp/p" >/dev/null 2>&1
n=$((n + 1)); if node -e 'const fs=require("fs"),d=process.argv[1];const ps=fs.readdirSync(d).filter(f=>f.startsWith("gen-")).map(f=>require(d+"/"+f));
    process.exit(ps.length&&ps.some(p=>p.params?.financeThresholdEur===777)&&!ps.some(p=>p.params?.financeThresholdEur===4242)?0:1)' "$tmp/p/paths"
then echo "ok    --paths: start parameters from fixtures/smoke-params.json, none from a hand path"; else echo "FAIL  --paths start parameters"; grep -h financeThreshold "$tmp"/p/paths/gen-*.json | sort | uniq -c | sed 's/^/        /'; fails=$((fails + 1)); fi
# (2) a refused route is repaired: the other events into the refused state, nearest first
n=$((n + 1)); out=$(node --input-type=module -e '
  const [scripts, work] = process.argv.slice(1);
  const { repairRoutes } = await import(`${scripts}/smoke.mjs`); const { processGraph } = await import(`${scripts}/witness.mjs`); const { loadLibrary } = await import(`${scripts}/routes.mjs`);
  const loaded = await loadLibrary(work); const g = processGraph(loaded.lib.PurchaseRequest.chart).g;
  const route = ["PurchaseRequest/FillIn:submitted", "PurchaseRequest/ManagerReview:approved", "PurchaseRequest/CheckAmount:withinThreshold", "PurchaseRequest/Order:ordered"];
  for (const r of repairRoutes(g, route, 1)) console.log(r.map((p) => p.split("/").at(-1)).join(" "));' "$scripts" "$P" 2>&1)
if grep -q "^FillIn:submitted ManagerReview:sendBack AnswerQuestion:submitted ManagerReview:approved CheckAmount:withinThreshold Order:ordered$" <<<"$out"; then echo "ok    repairRoutes: another way into the refused state (the send-back's answer into ManagerReview)"
else echo "FAIL  repairRoutes"; sed 's/^/        /' <<<"$out" | head -6; fails=$((fails + 1)); fi
# (5) a join's children each walked to their own ends: a rule over a mix of ends is reached
n=$((n + 1)); out=$(node --input-type=module -e '
  const [scripts, work] = process.argv.slice(1);
  const { loadLibrary, routesOf } = await import(`${scripts}/routes.mjs`); const { Walker } = await import(`${scripts}/smoke.mjs`); const { loadStaticEngine } = await import(`${scripts}/static-engine.mjs`);
  const engine = await loadStaticEngine(); const loaded = await loadLibrary(work, engine); const routes = routesOf(work, loaded, { replay: false });
  const r = routes.processes.Parent.routes.find((x) => x.end === "mixed");
  try { Walker(loaded, engine, routes, work).walkRoute("Parent", r.route, {}); console.log("walked"); } catch (e) { console.log(e.message); }' "$scripts" "$here/join" 2>&1)
if [ "$out" = walked ]; then echo "ok    a join over children at different ends (one ok, one bad) is walked"; else echo "FAIL  join over mixed ends: $out"; fails=$((fails + 1)); fi
# (4) an agent rule reading an optional output its empty value satisfies, with no has() guard (UNGUARDED, an error)
fresh p "$P"; edit "$tmp/p/$PR" 'const i=c.states.findIndex(s=>s.key==="CheckAmount");
  c.states.splice(i,0,{key:"Pick",roles:["assistant"],description:"Pick the items taken.",outcome:"taken lists the items taken.",
    inputs:{variables:[{name:"request"}]},
    outputs:{variables:[{name:"event",description:"picked."},{name:"taken",required:false,description:"The items taken.",schema:{type:"array",items:{type:"string"}}}]},
    agent:{tools:["read_data"]},rounds:{max:3,onExhausted:"checkFailed"},
    events:[{event:"picked",description:"Picked.",message:"Pick.",when:"outputs.event == \"picked\" && outputs.taken.all(t, t != \"\")"}]});
  c.transitions=c.transitions.map(t=>t[0]==="ManagerReview"&&t[1]==="approved"?[t[0],t[1],"Pick"]:t);
  c.transitions.push(["Pick","picked","CheckAmount"],["Pick","revise","Pick"],["Pick","checkFailed",""],["Pick","failed",""])'
mkdir -p "$tmp/p/processes/PurchaseRequest/prompts"; echo 'Pick the items taken; return `taken` and `event`: `picked`.' > "$tmp/p/processes/PurchaseRequest/prompts/Pick.md"
echo 'You are one worker of a purchase process.' > "$tmp/p/processes/PurchaseRequest/prompts/_system.md"
expect "an optional output read with no has() guard (UNGUARDED)" "$tmp/p" --cases 'RULE +UNGUARDED +PurchaseRequest/Pick: picked: .*optional output taken'
sexpect "  an error in static too" "$tmp/p" 1 '^ERROR RULE +UNGUARDED +PurchaseRequest/Pick'
edit "$tmp/p/$PR" 'leaf("Pick").events[0].when="outputs.event == \"picked\" && (!has(outputs.taken) || outputs.taken.all(t, t != \"\"))"'
noline "  and quiet once guarded" "$tmp/p" --cases 'UNGUARDED'
# (5) a shared prompt (prompts/_system.md) is no state: no stand-in export, and the generated rows go to
# scripted/standins.gen.json, never into the hand rows of standins.json
QS="$tmp/p/processes/PurchaseRequest/scripted/standins.json"; mkdir -p "$(dirname "$QS")"
echo '{ "Pick": [ { "outputs": { "event": "picked", "taken": ["a"] } } ] }' > "$QS"; cp "$QS" "$tmp/qs-before.json"
n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --paths "$tmp/p" 2>&1)
if grep -qE "^paths: [0-9]+ generated for PurchaseRequest \([0-9]+ pass, 0 fail\)" <<<"$out" && cmp -s "$QS" "$tmp/qs-before.json" \
  && grep -q '"matches": "\^(gen-' "${QS%.json}.gen.json" && ! grep -q "_system" "$tmp/p/.home/_paths/processes/PurchaseRequest/scripted/index.ts"; then
  echo "ok    --paths with a _system.md prompt: no _system stand-in, rows in standins.gen.json, standins.json untouched"
else echo "FAIL  --paths: _system prompt or standins.gen.json"; grep -E "^paths|^  " <<<"$out" | sed 's/^/        /' | head -8; fails=$((fails + 1)); fi
# (7) a validate warning (strict: a D5) is printed and the paths still run
fresh p "$P"; edit "$tmp/p/$PR" 'const i=c.states.findIndex(s=>s.key==="Order");c.states[i]={key:"G",description:"Ordering.",outcome:"Ordered.",transitions:[["","*","Order"],["Order","ordered",""],["Order","rejected",""]],states:[c.states[i]]};c.transitions=c.transitions.map(t=>t[2]==="Order"?[t[0],t[1],"G"]:t[0]==="Order"?["G",t[1],t[2]]:t)'
n=$((n + 1)); out=$(bash "$scripts/check.sh" "$tmp/p" blank-answers 2>&1)
if grep -q "^VALIDATE WARNINGS" <<<"$out" && grep -q "^PASS .*blank-answers" <<<"$out"; then echo "ok    check.sh: a validate warning is printed and the paths still run"
else echo "FAIL  check.sh with a validate warning"; grep -E "^(VALIDATE|PASS|FAIL|warning|LAYERS)" <<<"$out" | sed 's/^/        /' | head -6; fails=$((fails + 1)); fi

# v1/s2's known fault: PageBackup and Escalate declare `event` required, already set by the agent before them, so their
# first visits fail (declared outputs did not change: event); four of its paths failed on it in the evaluation
S2="$root/packages/fsm.process/docs/from-description-to-run/evals/runs/v1/s2-incident-runbook"
if [ -d "$S2/processes" ]; then
  rm -rf "${tmp:?}/s2"; mkdir -p "$tmp/s2"; cp -r "$S2/processes" "$S2/paths" "$tmp/s2/"
  sexpect "static: v1/s2's unchanged required output (PageBackup)" "$tmp/s2" 1 '^ERROR DATA +UNCHANGED OUTPUT +IncidentResponse/PageBackup event: to take notSent on its first visit .*PageOnCall'
  sexpect "  and Escalate" "$tmp/s2" 1 '^ERROR DATA +UNCHANGED OUTPUT +IncidentResponse/Escalate event: '
  node -e 'const fs=require("fs");const f=process.argv[1];const c=JSON.parse(fs.readFileSync(f,"utf8"));const w=(s)=>{if(["PageBackup","Escalate"].includes(s.key))for(const v of s.outputs.variables)if(v.name==="event")v.required=false;(s.states??[]).forEach(w)};w(c);fs.writeFileSync(f,JSON.stringify(c,null,1))' "$tmp/s2/processes/IncidentResponse/process.fsm.json"
  n=$((n + 1)); out=$(node "$scripts/static.mjs" "$tmp/s2" 2>&1)
  if ! grep -q "UNCHANGED OUTPUT" <<<"$out"; then echo "ok    s2: quiet once \"event\" is optional there (the evaluation's fix)"; else echo "FAIL  s2 fixed"; grep "UNCHANGED" <<<"$out" | head -3 | sed 's/^/        /'; fails=$((fails + 1)); fi
  n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --paths "$tmp/s2" 2>&1)
  if grep -q "^paths: 14 generated for IncidentResponse (14 pass, 0 fail), 3 not generated; ends 3/3, decision branches 24/26" <<<"$out" && grep -q "not generated branch AcknowledgeOnCall:expired (a timer's event" <<<"$out" \
    && grep -q '"when": {' "$tmp/s2/processes/IncidentResponse/scripted/standins.gen.json" && grep -q '"matches": "\^(gen-' "$tmp/s2/processes/IncidentResponse/scripted/standins.gen.json" \
    && ! grep -q '"matches": "\^(gen-' "$tmp/s2/processes/IncidentResponse/scripted/standins.json"; then echo "ok    s2 --paths: every end and solvable branch, passing; timers named; rows gated beside the hand rows"
  else echo "FAIL  s2 --paths"; grep -E "^paths|^  " <<<"$out" | sed 's/^/        /' | head -24; fails=$((fails + 1)); fi
  # the generated paths pin their routes: none is AMBIGUOUS against s2's hand paths (some hand paths, which give no
  # visits, still pass on a generated path's trace: their own checks are too weak, which the hand files must fix)
  [ -d "$S2/fixtures" ] && cp -r "$S2/fixtures" "$tmp/s2/"
  # s2's lib/standins.ts predates standins.gen.json: check.sh names it (STALE PLAYER), and a fresh copy plays the rows
  n=$((n + 1)); out=$(CHECK_LAYERS=0 timeout 120 bash "$scripts/check.sh" "$tmp/s2" scripted no-such-path 2>&1)
  if grep -q "^STALE PLAYER .*IncidentResponse/lib/standins.ts" <<<"$out"; then echo "ok    s2: an old stand-in player is named (STALE PLAYER)"; else echo "FAIL  s2 stale player"; fails=$((fails + 1)); fi
  cp "$scripts/standins.ts" "$tmp/s2/processes/IncidentResponse/lib/standins.ts"
  n=$((n + 1)); out=$(bash "$scripts/check.sh" "$tmp/s2" 2>&1)
  if ! grep -qE "^(FAIL|NOT ENDED|REFUSED) +gen-" <<<"$out" && grep -q "^PASS .*gen-" <<<"$out" && ! grep -qE "^AMBIGUOUS +gen-" <<<"$out"; then echo "ok    s2: generated paths pass and none is AMBIGUOUS"
  else echo "FAIL  s2 generated paths in check.sh"; grep -E "^(FAIL|NOT|REFUSED|AMBIGUOUS)" <<<"$out" | sed 's/^/        /' | head -8; fails=$((fails + 1)); fi
fi

# the search for the data a state starts from counts its children's own walks: a deeply nested library would never end
n=$((n + 1)); mkdir -p "$tmp/nested/logs/check"
node "$here/../../formalize3/compiler/compile.ts" "$here/../runs/r1/s5-report-generation/model.json" "$tmp/nested" source.md > /dev/null 2>&1
out=$(CASES_WORK=20 CASES_DEBUG=1 timeout 60 node "$scripts/layers.mjs" "$tmp/nested" --cases 2>&1); st=$?
most=$(grep -oE "[0-9]+ with the children's" <<<"$out" | cut -d' ' -f1 | sort -n | tail -1)
if [ $st -ne 124 ] && [ "${most:-0}" -ge 20 ] && [ "$most" -le 21 ] && grep -q "^cases:" <<<"$out"; then echo "ok    --cases: the search stops at its work limit, children included"
else echo "FAIL  --cases work limit (exit $st, most ${most:-none})"; fails=$((fails + 1)); fi

echo "$((n - fails)) of $n passed"
[ $fails -eq 0 ]
