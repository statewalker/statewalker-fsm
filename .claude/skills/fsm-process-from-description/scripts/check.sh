#!/usr/bin/env bash
[ -z "${BASH_VERSION:-}" ] && exec bash "$0" "$@"   # run with sh: restart in bash
# Validates, builds and runs the paths of a work folder, CHECK_JOBS paths at a time (default: the CPUs less one).
#   check.sh <work> [<agent>] [<path name>…]     agent: scripted (default), claude, codex; no names: every path
#   check.sh --mapping <work>                     only the MAPPING.md lint (mapping.mjs): runs before validate, prints MAPPING.md: ok or the problems
#   check.sh --static [--witness] [--smoke] [--paths] <work>   the static verification (static.mjs), no run: validate --strict,
#                     reachability with witnesses, triggers, data flow along routes; --smoke adds one generated path, run once;
#                     --paths writes paths/gen-<end>[-<n>].json (one per reachable end, uncovered decision branch, loop
#                     through a person), writes their stand-in rows (gated to them) to scripted/standins.gen.json, and runs
#                     each once (CHECK_LIMIT=30, 2 at a time) in a copy (<work>/.home/_paths)
#   check.sh --routes|--cases|--paths-needed <work>   only those layers (layers.mjs; several flags together), no run:
#     --routes        layer 1 (routes.mjs): every state reachable, every configuration with a way to an end, every event
#                     routed at its own level, child ends tested exist, the chart's moves the model's (logs/model/states.json);
#                     covering routes up to the loop bounds; replays logs/check/*.trace.json; the pairs no trace takes
#     --cases         layer 2 (cases.mjs): each table leaf evaluated by the engine's evaluateTable over generated cases and
#                     processes/cases.json: an event no case produces, a gap (answered, no rule, no re-ask), a decline
#                     re-asked, nondeterministic or impure rules, set failures; rules no case reaches (warnings)
#     --paths-needed  the variables, files and spawn parameters that cross a state boundary, and those no path checks
# The default run does --routes and --cases (and prints paths-needed) after build and before any path, and stops there on
# a finding (LAYERS FAILED); after the paths it replays their traces (a REPLAY line: the walker and the engine disagree).
# CHECK_LAYERS=0 skips the layers. Their JSON goes to logs/check/{routes,cases,paths-needed}.json.
# Each <work>/paths/<name>.json holds { "process", "expect", "params"?, "answers", and optional checks
# "route", "visits", "children", "files" (see trace.mjs) }.
# "$NOW" or "$NOW+<ms>" (with its quotes) in a path file becomes the epoch milliseconds when the path starts: absolute dates.
# "$FIXTURES" anywhere in a path file is replaced by a fresh copy of <work>/fixtures made for that run (<home>/world: a neutral name, since an agent sees the path)
# (after the copy, fixtures/setup.sh runs in it when present: build a git repository, a fake tracker; fixtures/bin/ is first on the run's PATH).
# Prints the lint's lines (mapping.mjs, a warning: its header lists the checks), then one line
# per path (PASS, FAIL, REFUSED or NOT ENDED); when every path ran, also AMBIGUOUS for a path whose checks pass on another
# path with the same end. Exits 1 when any path line is not PASS.
# Outputs: <work>/logs/check/<name>.txt (with the route taken), summary.txt (summary-some.txt when paths are named, summary-<agent>.txt with an agent); run homes: <work>/.home/<name>.
# Runs set GIT_CEILING_DIRECTORIES to the work folder's parent, so no agent finds a git repository around the work folder.
# CHECK_LIMIT: seconds a path may take (300 scripted; with a real agent 600 plus 300 per agent state); a path waiting on a form
# its scripted answers no longer reach (every one played) stops after 6 quiet seconds, and so does a scripted run waiting
# on an answered form no rule left (NOT ENDED: answered form <id> matched no rule), and so does a run that waits on nothing
# (no form open, no job running, no timer armed on its active states: trace.mjs waits; NOT ENDED: waits on nothing: <state>,
# inspect's lines indented below it in the summary). FSM_CLI: the CLI, when the script is
# copied (a CLI run from source is bundled once, into <work>/.home/_cli). CHECK_JOBS: paths run at once (the CPUs less one).
# Scripted paths run many at once in one process first (batch.mjs, about seven times faster), which only ever says PASS; a path
# it leaves (another end, a check that fails, 4 quiet seconds) runs again on its own, so every other verdict comes from
# there. logs/check/batch.log says which were left. CHECK_BATCH=0: every path on its own from the start.
# Flags go in any position (check.sh <work> --static is check.sh --static <work>); an unknown --flag is a usage error (exit 2).
# CHECK_FROM_STAGE=1: a Formalize stage's call: 1 or 2 named paths (else REFUSED, exit 2), CHECK_LIMIT 30 by default.
set -u
usage_line="usage: check.sh <work> [scripted|claude|codex|<command>] [<path name>…] | check.sh --static [--witness] [--smoke] [--paths] <work> | check.sh --mapping <work> | check.sh --routes|--cases|--paths-needed <work>  (flags in any position)"
usage() { [ $# -gt 0 ] && echo "check.sh: $*"; echo "$usage_line"; exit 2; }
[ $# -ge 1 ] || usage
# The flags in any position (check.sh <work> --static as check.sh --static <work>); an unknown --flag is a usage error,
# never an agent (an agent "--x" waited on a run that never started); "--" ends the flags.
mapping=; static=; sflags=(); layer_flags=(); pos=(); dashdash=
for a in "$@"; do
  if [ -n "$dashdash" ]; then pos+=("$a"); continue; fi
  case "$a" in
    --) dashdash=1;;
    --mapping) mapping=1;;
    --static) static=1;;
    --witness|--smoke|--paths) static=1; sflags+=("$a");;   # each implies --static
    --routes|--cases|--paths-needed) layer_flags+=("$a");;
    --*) usage "unknown flag $a (an agent is scripted, claude, codex or a command, never a --flag)";;
    *) pos+=("$a");;
  esac
done
modes=$(( ${mapping:+1}+0 + ${static:+1}+0 + (${#layer_flags[@]} > 0 ? 1 : 0) ))
[ "$modes" -le 1 ] || usage "--mapping, --static (--witness, --smoke, --paths) and --routes/--cases/--paths-needed do not go together"
[ ${#pos[@]} -ge 1 ] || usage "no work folder"
[ -d "${pos[0]}" ] || usage "no work folder ${pos[0]}"
if [ "$modes" = 1 ] && [ ${#pos[@]} -gt 1 ]; then usage "one work folder only with --mapping, --static or a layer flag (got: ${pos[*]})"; fi
if [ -n "$mapping" ]; then
  node "$(cd "$(dirname "$0")" && pwd)/mapping.mjs" "$(cd "${pos[0]}" && pwd)" && echo "MAPPING.md: ok"; exit; fi
if [ -n "$static" ]; then
  sw=$(cd "${pos[0]}" && pwd); mkdir -p "$sw/.home/_cli" "$sw/logs/check"
  FSM_CLI=${FSM_CLI:-"$(cd "$(dirname "$0")/../../../.." && pwd)/packages/fsm.process/scripts/cli.mjs"} ENGINE_CACHE="$sw/.home/_cli" \
    node "$(cd "$(dirname "$0")" && pwd)/static.mjs" "$sw" ${sflags[@]+"${sflags[@]}"} --json "$sw/logs/check/static.json" | tee "$sw/logs/check/static.txt"; exit "${PIPESTATUS[0]}"; fi
if [ ${#layer_flags[@]} -gt 0 ]; then
  lw=$(cd "${pos[0]}" && pwd); lcli=${FSM_CLI:-"$(cd "$(dirname "$0")/../../../.." && pwd)/packages/fsm.process/scripts/cli.mjs"}; mkdir -p "$lw/.home/_cli" "$lw/logs/check"
  FSM_CLI="$lcli" ENGINE_CACHE="$lw/.home/_cli" node "$(cd "$(dirname "$0")" && pwd)/layers.mjs" "$lw" "${layer_flags[@]}" --out "$lw/logs/check"; exit; fi
set -- "${pos[@]}"
work=$(cd "$1" && pwd); agent=${2:-scripted}; shift; [ $# -gt 0 ] && shift
[ -f "$work/paths/$agent.json" ] && { set -- "$agent" "$@"; agent=scripted; }   # check.sh <work> <path>: scripted
# CHECK_FROM_STAGE=1 (a Formalize stage's agent: WritePaths): at most 2 named paths a call, CHECK_LIMIT 30 unless given
# (fz8/s3: a call of every path at 300 s each outran the stage's timeout and lost its work).
if [ "${CHECK_FROM_STAGE:-}" = 1 ]; then
  [ $# -ge 1 ] && [ $# -le 2 ] || { echo "REFUSED: CHECK_FROM_STAGE=1 runs 1 or 2 named paths a call (got $#): run the happy path first, then the rest in pairs"; exit 2; }
  : "${CHECK_LIMIT:=30}"; echo "CHECK_FROM_STAGE: $# path(s), CHECK_LIMIT=${CHECK_LIMIT}s each"
fi
here="$(cd "$(dirname "$0")" && pwd)"
cli=${FSM_CLI:-"$(cd "$here/../../../.." && pwd)/packages/fsm.process/scripts/cli.mjs"}
src_cli=$cli   # the layers bundle the engine's table functions from the CLI's sources (engine.mjs)
logs="$work/logs/check"; mkdir -p "$logs"; status=0; export FSM_LIBRARY="$work/processes"
limit=${CHECK_LIMIT:-$([ "$agent" = scripted ] && echo 300 || echo $((600 + 300 * $(ls "$work"/processes/*/prompts/*.md 2>/dev/null | wc -l))))}   # seconds per path: 600 + 300 per agent state
# Build once: a CLI run from source (scripts/cli.mjs bundles itself on every call) is bundled here, and every call runs the bundle.
mkdir -p "$work/.home/_cli"; bin=$(CLI="$cli" OUT="$work/.home/_cli/bin.mjs" node --input-type=module -e 'const m=await import(process.env.CLI);if(typeof m.bundleCli==="function")console.log(await m.bundleCli(process.env.OUT))' 2>/dev/null) && [ -f "$bin" ] && cli=$bin
node "$cli" validate "$work/processes" > "$logs/validate.txt" 2>&1
# Errors stop here; a warning (a strict D or X finding, such as D5) is printed and the paths still run.
if ! grep -q "^valid:" "$logs/validate.txt" || grep -qE "^error" "$logs/validate.txt"; then
  echo "VALIDATE FAILED (logs/check/validate.txt):"; grep -E "^(error|warning)" "$logs/validate.txt" | head -20; exit 1
fi
grep -qE "^warning" "$logs/validate.txt" && { echo "VALIDATE WARNINGS (logs/check/validate.txt; the paths still run):"; grep -E "^warning" "$logs/validate.txt" | head -20; }
# lib/standins.ts plays scripted/standins.gen.json (the --paths rows) before standins.json: an empty one where none is
for d in "$work"/processes/*/scripted; do
  [ -f "$d/standins.json" ] && [ ! -f "$d/standins.gen.json" ] && echo '{}' > "$d/standins.gen.json"
  [ -f "$d/../lib/standins.ts" ] && [ -s "$d/standins.gen.json" ] && [ "$(tr -d ' \n' < "$d/standins.gen.json")" != "{}" ] && ! grep -q "standins.gen.json" "$d/../lib/standins.ts" \
    && echo "STALE PLAYER  ${d%/scripted}/lib/standins.ts does not play scripted/standins.gen.json: copy scripts/standins.ts there again"
done
rm -rf "$work/.home/_build"
node "$cli" build "$work/processes" --home "$work/.home/_build" > "$logs/build.txt" 2>&1 || {
  echo "BUILD FAILED (logs/check/build.txt)"; tail -5 "$logs/build.txt"; exit 1; }
for f in "$work"/processes/*/process.fsm.json; do   # A3 again, naming the file: a leaf with an agent block and no prompt (a composite's agent block only gives defaults)
  node -e 'const fs=require("fs"),p=require("path");const d=p.dirname(process.argv[1]);const walk=(s)=>{if(s.agent&&!s.states&&!fs.existsSync(p.join(d,"prompts",s.key+".md")))console.log(`MISSING PROMPT  ${p.basename(d)}/prompts/${s.key}.md`);(s.states??[]).forEach(walk)};walk(require(process.argv[1]))' "$f"
done | tee -a "$logs/validate.txt" | grep -q . && { grep "^MISSING PROMPT" "$logs/validate.txt"; exit 1; }
echo "validate: ok; build: ok"
real_homes=()
kill_left() { for d in /proc/[0-9]*; do   # an agent left running in a home (an interrupted check) would write into the next run
  case "$(readlink "$d/cwd" 2>/dev/null)" in "$1"|"$1"/*) kill "${d#/proc/}" 2>/dev/null;; esac; done; }
summary=$([ "$agent" != scripted ] && echo "summary-$agent${1:+-$1}.txt" || { [ $# -gt 0 ] && echo summary-some.txt || echo summary.txt; })   # a scripted run of some paths keeps the full summary
exec > >(tee "$logs/$summary")
node "$here/mapping.mjs" "$work"   # every chart key under the same name; rows naming a path check hold against the path file (a warning, not a failure)
# Layers 1 and 2 before any path (no trace replay: logs/check's traces are the last run's); a finding stops the check here.
if [ "${CHECK_LAYERS:-1}" != 0 ]; then
  FSM_CLI="$src_cli" ENGINE_CACHE="$work/.home/_cli" node "$here/layers.mjs" "$work" --no-replay --out "$logs" \
    || { echo "LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run"; exit 1; }
fi
if [ $# -gt 0 ]; then files=(); for n in "$@"; do files+=("$work/paths/$n.json"); done
else files=(); for f in "$work"/paths/*.json; do case $(basename "$f") in real-*) ;; *) files+=("$f");; esac; done   # real-*: agent runs only
  find "$logs" -maxdepth 1 \( -name "*.trace.json" -o -name "*.path.json" \) ! -name "real-*" -delete; fi
# The forms a run waits on with no answer left for them: open after every scripted answer to them was played.
# answered_out <path> <log> 1: only forms the path answers at least once (a form left to expire waits on its clock).
answered_out() { node -e 'const fs=require("fs");const [p,o,strict]=process.argv.slice(1);const log=fs.readFileSync(o,"utf8").split("\n");const given=require(p).answers??[];
  const ask=(id)=>id.split("/").pop();const played=(a)=>log.map((l,j)=>/^answers\[\d+\] answers /.test(l)&&l.endsWith("/"+a)?j:-1).filter(j=>j>=0);
  const out=new Set();
  if(strict==="1"){ // a form card the run printed open after the last scripted answer to it
    for(let i=0;i<log.length;i++){const m=/^┌─ (\S+)/.exec(log[i]);if(!m)continue;let open=false;for(let j=i+1;j<log.length&&!log[j].startsWith("└");j++)if(/^│ open\b/.test(log[j]))open=true;
      const a=ask(m[1]);const n=given.filter(g=>ask(g.request)===a).length;const at=played(a);if(open&&n&&at.length>=n&&i>at.at(-1))out.add(`form ${a} (${m[1]}) is open and the path has no answer left for it`);}
  } else for(const m of log.join("\n").matchAll(/^ +open: (\S+)/gm)){const a=ask(m[1]);if(played(a).length>=given.filter(g=>ask(g.request)===a).length)out.add(`form ${a} (${m[1]}) is open and the path has no answer left for it`)}
  for(const l of out)console.log(l)' "$1" "$2" "$3"; }
# An answered form whose leaf no rule left: the run's last form card shows it answered and nothing
# opened after it (with the engine's re-ask, a form leaf whose rules test no answer).
answered_stall() { node -e 'const fs=require("fs");const [p,o]=process.argv.slice(1);const log=fs.readFileSync(o,"utf8").split("\n");
  if(log.some(l=>/^run [0-9a-f-]+: ended \(/.test(l)))process.exit(0);
  let last;for(let i=0;i<log.length;i++){const m=/^┌─ (\S+)/.exec(log[i]);if(!m)continue;let ans=false,open=false;for(let j=i+1;j<log.length&&!log[j].startsWith("└");j++){if(/^│ answered\b/.test(log[j]))ans=true;if(/^│ open\b/.test(log[j]))open=true;}last={id:m[1],ans,open};}
  if(last&&last.ans&&!last.open)console.log(`answered form ${last.id.split("/").pop()} (${last.id}) matched no rule`)' "$1" "$2"; }
# answered_stall, confirmed by inspect: the form's state is still the instance's current one.
stalled_now() { local line run id; line=$(answered_stall "$1" "$2"); [ -n "$line" ] || return 0
  run=$(grep -o "run [0-9a-f-]\{36\}" "$2" | head -1 | cut -d" " -f2); id=$(echo "$line" | sed 's/.*(\(.*\)).*/\1/')
  node "$cli" inspect "$run" --home "$3" 2>/dev/null | grep -qE "^ *${id%%/*}: [^ ]*/$(echo "$id" | cut -d/ -f2) \(" && echo "$line"; }
# One path: its result line (with a real agent, its agent lines too) in <logs>/<name>.result.
# Paths are isolated (a home, a fixtures copy, a log and a trace each), so CHECK_JOBS of them run at once.
check_one() {
  local file=$1 name home out path process expect params got run unanswered stalled e j res
  name=$(basename "$file" .json)
  home="$work/.home/$name"; out="$logs/$name.txt"; path="$logs/$name.path.json"; res="$logs/$name.result"
  say() { echo "$1" >> "$res"; }
  : > "$res"
  [ "$agent" != scripted ] && [ -s "$out" ] && mv "$out" "$logs/$name.prev.txt"   # a real run's log is kept once
  kill_left "$home"
  rm -rf "$home"; mkdir -p "$home"; : > "$out"
  if [ -d "$work/fixtures" ]; then
    cp -r "$work/fixtures" "$home/world"
    [ -d "$home/world/bin" ] && chmod +x "$home/world/bin"/* 2>/dev/null   # fixtures/bin/ is on PATH: its files run (fz8d C9: a fixtures/bin/gh not executable)
    [ -f "$home/world/setup.sh" ] && (cd "$home/world" && WORK="$work" sh setup.sh) >> "$out" 2>&1
  fi
  FIXTURES="$home/world" node -e 'const fs=require("fs");const t=fs.readFileSync(process.argv[1],"utf8").split("$FIXTURES").join(process.env.FIXTURES).replace(/"\$NOW([+-]\d+)?"/g,(_,d)=>String(Date.now()+Number(d??0)));JSON.parse(t);fs.writeFileSync(process.argv[2],t)' "$file" "$path" \
    || { say "FAIL       $name (path file is not valid JSON)"; return; }
  read -r process expect < <(node -e 'const p=require(process.argv[1]);console.log(p.process,p.expect)' "$path")
  params=$(node -e 'console.log(JSON.stringify(require(process.argv[1]).params ?? {}))' "$path")
  # The run is quit at its end, at its limit, or once it waits on a form it cannot leave (nothing new logged
  # for 6 s): one whose scripted answers were all played and that opened again after the last, or one answered
  # that no rule left; or once it waits on nothing at all (no form open, no job running, no timer armed: a leaf
  # that opens no form, a trigger that never fires), checked every 6 quiet seconds.
  rm -f "$logs/$name.waits" "$logs/$name.norow"
  local seal=(env); [ "$agent" = scripted ] || seal=(bash "$here/sealed.sh" "$home/world/bin")   # a real agent never reaches a real tracker
  ( quiet=0; size=0
    for _ in $(seq 1 $((limit * 2))); do grep -qE "^run [0-9a-f-]+: ended \(|^ *refused:|^error: " "$out" && break; sleep 0.5
      # a stand-in with no row for the call (scripts/standins.ts): no retry can match it, so the path ends now
      if grep -q "standins.json has no row for" "$out"; then grep -m1 -o "standins.json has no row for [^*]*" "$out" | sed 's/ *(scripted)$//; s/\*\*$//' > "$logs/$name.norow"; break; fi
      now=$(wc -c < "$out"); if [ "$now" = "$size" ]; then quiet=$((quiet + 1)); else quiet=0; size=$now; fi
      [ "$quiet" -ge 12 ] || continue
      [ -n "$(answered_out "$path" "$out" 1)" ] && break
      [ "$agent" = scripted ] && [ "$quiet" = 12 ] && [ -n "$(stalled_now "$path" "$out" "$home")" ] && break
      if [ $((quiet % 12)) = 0 ]; then w=$(node "$here/trace.mjs" waits "$home" 2>/dev/null | paste -sd ';')
        [ -n "$w" ] && { echo "$w" > "$logs/$name.waits"; break; }; fi; done; echo quit ) \
    | CHECK_PATH="$name" PATH="$home/world/bin:$PATH" GIT_CEILING_DIRECTORIES="$(dirname "$work")" "${seal[@]}" node "$cli" run "$process" --library "$work/processes" --answers "$path" --params "$params" --home "$home" --agent "$agent" >> "$out" 2>&1
  kill_left "$home"
  got=$(grep -oE "^run [0-9a-f-]+: ended \([a-zA-Z]*\)" "$out" | tail -1 | sed 's/.*ended (\(.*\))/\1/')   # the CLI's own line, never an agent's text
  if [ -z "$got" ] && grep -qE "^ *refused:" "$out"; then
    say "REFUSED    $name ($(grep -m1 -E '^ *refused:' "$out" | sed 's/^ *//' | cut -c1-200): an answer breaks the form's schema)"; return; fi
  if [ -z "$got" ] && grep -qE "^error: " "$out"; then   # the CLI never started the run (a required parameter missing)
    say "FAIL       $name (the run did not start: $(grep -m1 -E "^error: " "$out" | cut -c8-300))"; return; fi
  if [ -z "$got" ]; then
    run=$(grep -o "run [0-9a-f-]\{36\}" "$out" | head -1 | cut -d" " -f2)
    [ -n "$run" ] && node "$cli" inspect "$run" --home "$home" 2>/dev/null | grep -E "^(status|root|  )" | head -8 | sed "s/^/  /" >> "$out"
    stalled=$(stalled_now "$path" "$out" "$home" | paste -sd ';')
    unanswered=$(answered_out "$path" "$out" 0 | paste -sd ';')
    if [ -s "$logs/$name.norow" ]; then say "NOT ENDED  $name (expected $expect; no stand-in row: $(sed 's/^standins.json has no row for //' "$logs/$name.norow" | cut -c1-300))"; rm -f "$logs/$name.norow"
    elif [ -s "$logs/$name.waits" ]; then say "NOT ENDED  $name (expected $expect; waits on nothing: $(cat "$logs/$name.waits"))"; rm -f "$logs/$name.waits"
    elif [ -n "$stalled" ]; then say "NOT ENDED  $name (expected $expect; $stalled)"
    elif [ -n "$unanswered" ]; then say "NOT ENDED  $name (expected $expect; it waits on a form: $unanswered)"
    else say "NOT ENDED  $name (expected $expect; no end within ${limit}s: a wrong answer, a trigger that never fires, or a slow agent: CHECK_LIMIT; see the end of logs/check/$name.txt and inspect)"; fi
    # inspect's lines in the summary too, indented (lint and verdicts skip indented lines): where the run stopped
    [ -n "$run" ] && node "$cli" inspect "$run" --home "$home" 2>/dev/null | grep -E "^(status|root|  )" | head -8 | sed "s/^/    /" >> "$res"
    return; fi
  node "$here/trace.mjs" record "$home" "$logs/$name.trace.json" "$home/world" >> "$out" 2>&1
  if [ "$got" != "$expect" ]; then say "FAIL       $name (expected $expect, got $got)"
  elif ! node "$here/trace.mjs" check "$path" "$logs/$name.trace.json" >> "$out" 2>&1; then
    say "FAIL       $name ($(grep '^mismatch' "$out" | head -3 | sed 's/^mismatch: //' | paste -sd ';'))"
  else say "PASS       $name ($got)"; fi
  if [ "$agent" != scripted ]; then   # which adapter ran each agent state, and its own failure (a usage limit), only in the job files
    for j in "$home"/runs/*/instances/*/jobs/agent.*.json; do [ -f "$j" ] || continue
      e=$(node -e 'const j=require(process.argv[1]);const c=j.outcome?.call??{};const e=c.error??j.error;console.log(`${c.adapter??"?"}${e?": "+String(e).slice(0,200):""}`)' "$j" 2>/dev/null)
      say "  agent    $(basename "$j"): $e"; done; fi
}
# CHECK_JOBS paths at once (default: the CPUs less one); their lines are printed in the files' order.
jobs_max=${CHECK_JOBS:-$(( $(nproc 2>/dev/null || echo 2) - 1 ))}; [ "$jobs_max" -ge 1 ] 2>/dev/null || jobs_max=1
for file in "${files[@]}"; do rm -f "$logs/$(basename "$file" .json).result"{,.done}; done
printed=0
flush() { local r; while [ "$printed" -lt ${#files[@]} ]; do
    r="$logs/$(basename "${files[$printed]}" .json).result"
    [ -f "$r.done" ] || break
    cat "$r"; grep -q "^PASS " "$r" || status=1; rm -f "$r" "$r.done"; printed=$((printed + 1)); done; }
# Scripted paths first run many at once in one process (batch.mjs), which only says PASS; the rest run one by one below.
if [ "$agent" = scripted ] && [ "${CHECK_BATCH:-1}" != 0 ] && [ ${#files[@]} -gt 1 ] && [ -f "$cli" ] && [ "$cli" != "$src_cli" ]; then
  node "$here/batch.mjs" "$work" "$cli" "$logs" $((jobs_max * 4)) $(for f in "${files[@]}"; do basename "$f" .json; done) > "$logs/batch.log" 2>&1
fi
started=0   # polled, not wait -n: bash 3.2 has none, and a bare wait would also wait for the summary's tee
for file in "${files[@]}"; do
  [ -f "$logs/$(basename "$file" .json).result.done" ] && { started=$((started + 1)); continue; }
  while [ $((started - $(ls "$logs"/*.result.done 2>/dev/null | wc -l) - printed)) -ge "$jobs_max" ]; do sleep 0.2; flush; done
  ( check_one "$file"; : > "$logs/$(basename "$file" .json).result.done" ) &
  started=$((started + 1))
  [ "$agent" != scripted ] && real_homes+=("$work/.home/$(basename "$file" .json)")
done
while [ "$printed" -lt ${#files[@]} ]; do flush; [ "$printed" -lt ${#files[@]} ] && sleep 0.2; done
if [ "$agent" != scripted ]; then   # agent states (those with a prompt) none of these paths ran: real paths together pass through each one that changes an outside system
  missed=$(for f in "$work"/processes/*/prompts/*.md; do [ -f "$f" ] || continue; s=$(basename "$f" .md)
    hit=; for h in "${real_homes[@]}"; do ls "$h"/runs/*/instances/*/jobs/agent."$s".*.json >/dev/null 2>&1 && hit=1; done
    [ -n "$hit" ] || echo "$s"; done | sort -u | paste -sd ' ')
  [ -n "$missed" ] && echo "  not run by a real agent here: $missed"; fi
if [ ${#files[@]} -gt 1 ] && [ $# -eq 0 ]; then node "$here/trace.mjs" ambiguous "$logs" || status=1; fi
# The traces this run wrote, replayed by the walker: a REPLAY line is the walker and the engine disagreeing on a route.
if [ "${CHECK_LAYERS:-1}" != 0 ] && [ $# -eq 0 ]; then
  FSM_CLI="$src_cli" ENGINE_CACHE="$work/.home/_cli" node "$here/layers.mjs" "$work" --replay-only --out "$logs" || status=1; fi
exit $status
