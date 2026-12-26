#!/usr/bin/env bash
# The layer checks against seeded faults: each fault is one edit to a copy of a library, and the layer must name it.
#   bash scripts/test/layers.test.sh            FSM_CLI: the CLI (default: the repository's packages/fsm.process/scripts/cli.mjs)
# Rule faults (layer 2, cases.mjs) on test/purchase (a tables-only library: Formalize's fz7 export of a purchase
# request); route faults (layer 1, routes.mjs) on the skill's example; a replay fault on test/purchase's trace; the
# data-flow picker (paths-needed.mjs); check.sh stopping before any path on a layer finding; and the static check
# (static.mjs: an unreachable state, a read before write, an event no input produces, a missing required output).
# Prints one line per case (ok or FAIL) and exits 1 when any fails.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; scripts="$here/.."
export FSM_CLI=${FSM_CLI:-"$(cd "$here/../../../../.." && pwd)/packages/fsm.process/scripts/cli.mjs"}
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

P="$here/purchase"; E="$here/../../example"
PR=processes/PurchaseRequest/process.fsm.json
fresh p "$P"; clean "purchase: routes and cases clean" "$tmp/p" "--routes --cases"
fresh e "$E"; clean "example: routes clean (code-style: no table leaf)" "$tmp/e" "--routes --cases"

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
gen=$(node -e 'console.log(JSON.stringify(require(process.argv[1]).Quote.filter((r)=>r.when?.path)))' "$QS")
if [ $st -eq 0 ] && grep -q "^paths: 13 generated for PurchaseRequest (13 pass, 0 fail), 1 not generated; ends 2/2, decision branches 15/15" <<<"$out" \
  && ! grep "not generated" <<<"$out" | grep -q Quote && grep -q '"item":"Delivery"' <<<"$gen" && ! grep -q '{{' <<<"$gen"; then
  echo "ok    --paths: a cross-field agent rule only a stand-in row meets, the row filled from the route's inputs"
else echo "FAIL  --paths with a cross-field agent rule: exit $st"; grep -E "^paths|^  " <<<"$out" | sed 's/^/        /' | head -8; fails=$((fails + 1)); fi
echo '{}' > "$QS"; rm -f "$tmp/p/paths"/gen-*.json
n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --paths "$tmp/p" 2>&1)
if grep -q "not generated end ordered (PurchaseRequest/Quote: no output of its agent takes quoted" <<<"$out"; then echo "ok      and named when no row meets it"
else echo "FAIL  cross-field rule without a row"; grep -E "^paths|not generated" <<<"$out" | sed 's/^/        /' | head -4; fails=$((fails + 1)); fi
# v1/s2's known fault: PageBackup and Escalate declare `event` required, already set by the agent before them, so their
# first visits fail (declared outputs did not change: event); four of its paths failed on it in the evaluation
S2="$here/../../../../../packages/fsm.process/docs/from-description-to-run/evals/runs/v1/s2-incident-runbook"
if [ -d "$S2/processes" ]; then
  rm -rf "${tmp:?}/s2"; mkdir -p "$tmp/s2"; cp -r "$S2/processes" "$S2/paths" "$tmp/s2/"
  sexpect "static: v1/s2's unchanged required output (PageBackup)" "$tmp/s2" 1 '^ERROR DATA +UNCHANGED OUTPUT +IncidentResponse/PageBackup event: to take notSent on its first visit .*PageOnCall'
  sexpect "  and Escalate" "$tmp/s2" 1 '^ERROR DATA +UNCHANGED OUTPUT +IncidentResponse/Escalate event: '
  node -e 'const fs=require("fs");const f=process.argv[1];const c=JSON.parse(fs.readFileSync(f,"utf8"));const w=(s)=>{if(["PageBackup","Escalate"].includes(s.key))for(const v of s.outputs.variables)if(v.name==="event")v.required=false;(s.states??[]).forEach(w)};w(c);fs.writeFileSync(f,JSON.stringify(c,null,1))' "$tmp/s2/processes/IncidentResponse/process.fsm.json"
  n=$((n + 1)); out=$(node "$scripts/static.mjs" "$tmp/s2" 2>&1)
  if ! grep -q "UNCHANGED OUTPUT" <<<"$out"; then echo "ok    s2: quiet once \"event\" is optional there (the evaluation's fix)"; else echo "FAIL  s2 fixed"; grep "UNCHANGED" <<<"$out" | head -3 | sed 's/^/        /'; fails=$((fails + 1)); fi
  n=$((n + 1)); out=$(bash "$scripts/check.sh" --static --paths "$tmp/s2" 2>&1)
  if grep -q "^paths: 14 generated for IncidentResponse (14 pass, 0 fail), 3 not generated; ends 3/3, decision branches 24/26" <<<"$out" && grep -q "not generated branch AcknowledgeOnCall:expired (a timer's event" <<<"$out" \
    && grep -q '"when": {' "$tmp/s2/processes/IncidentResponse/scripted/standins.json" && grep -c '"matches": "\^(gen-' "$tmp/s2/processes/IncidentResponse/scripted/standins.json" >/dev/null; then echo "ok    s2 --paths: every end and solvable branch, passing; timers named; rows gated beside the hand rows"
  else echo "FAIL  s2 --paths"; grep -E "^paths|^  " <<<"$out" | sed 's/^/        /' | head -24; fails=$((fails + 1)); fi
  # the generated paths pin their routes: none is AMBIGUOUS against s2's hand paths (some hand paths, which give no
  # visits, still pass on a generated path's trace: their own checks are too weak, which the hand files must fix)
  [ -d "$S2/fixtures" ] && cp -r "$S2/fixtures" "$tmp/s2/"
  n=$((n + 1)); out=$(bash "$scripts/check.sh" "$tmp/s2" 2>&1)
  if ! grep -qE "^(FAIL|NOT ENDED|REFUSED) +gen-" <<<"$out" && grep -q "^PASS .*gen-" <<<"$out" && ! grep -qE "^AMBIGUOUS +gen-" <<<"$out"; then echo "ok    s2: generated paths pass and none is AMBIGUOUS"
  else echo "FAIL  s2 generated paths in check.sh"; grep -E "^(FAIL|NOT|REFUSED|AMBIGUOUS)" <<<"$out" | sed 's/^/        /' | head -8; fails=$((fails + 1)); fi
fi

echo "$((n - fails)) of $n passed"
[ $fails -eq 0 ]
