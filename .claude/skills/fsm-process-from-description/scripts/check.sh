#!/usr/bin/env bash
[ -z "${BASH_VERSION:-}" ] && exec bash "$0" "$@"   # run with sh: restart in bash
# Validates, builds and runs the paths of a work folder, one path at a time.
#   check.sh <work> [<agent>] [<path name>…]     agent: scripted (default), claude, codex; no names: every path
#   check.sh --mapping <work>                     only the MAPPING.md lint (mapping.mjs): runs before validate, prints MAPPING.md: ok or the problems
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
# its scripted answers no longer reach (every one played) stops after 6 quiet seconds. FSM_CLI: the CLI, when the script is copied.
set -u
[ $# -ge 1 ] || { echo "usage: check.sh <work> [scripted|claude|codex] [<path name>…] | check.sh --mapping <work>"; exit 2; }
if [ "$1" = --mapping ]; then [ $# -ge 2 ] || { echo "usage: check.sh --mapping <work>"; exit 2; }
  node "$(cd "$(dirname "$0")" && pwd)/mapping.mjs" "$(cd "$2" && pwd)" && echo "MAPPING.md: ok"; exit; fi
work=$(cd "$1" && pwd); agent=${2:-scripted}; shift; [ $# -gt 0 ] && shift
[ -f "$work/paths/$agent.json" ] && { set -- "$agent" "$@"; agent=scripted; }   # check.sh <work> <path>: scripted
here="$(cd "$(dirname "$0")" && pwd)"
cli=${FSM_CLI:-"$(cd "$here/../../../.." && pwd)/packages/fsm.process/scripts/cli.mjs"}
logs="$work/logs/check"; mkdir -p "$logs"; status=0; export FSM_LIBRARY="$work/processes"
limit=${CHECK_LIMIT:-$([ "$agent" = scripted ] && echo 300 || echo $((600 + 300 * $(ls "$work"/processes/*/prompts/*.md 2>/dev/null | wc -l))))}   # seconds per path: 600 + 300 per agent state
node "$cli" validate "$work/processes" > "$logs/validate.txt" 2>&1
if ! grep -q "^valid:" "$logs/validate.txt" || grep -qE "^(error|warning)" "$logs/validate.txt"; then
  echo "VALIDATE FAILED (logs/check/validate.txt):"; grep -E "^(error|warning)" "$logs/validate.txt" | head -20; exit 1
fi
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
      const a=ask(m[1]);const n=given.filter(g=>g.request===a).length;const at=played(a);if(open&&n&&at.length>=n&&i>at.at(-1))out.add(`form ${a} (${m[1]}) is open and the path has no answer left for it`);}
  } else for(const m of log.join("\n").matchAll(/^ +open: (\S+)/gm)){const a=ask(m[1]);if(played(a).length>=given.filter(g=>g.request===a).length)out.add(`form ${a} (${m[1]}) is open and the path has no answer left for it`)}
  for(const l of out)console.log(l)' "$1" "$2" "$3"; }
for file in "${files[@]}"; do
  name=$(basename "$file" .json)
  home="$work/.home/$name"; out="$logs/$name.txt"; path="$logs/$name.path.json"
  [ "$agent" != scripted ] && [ -s "$out" ] && mv "$out" "$logs/$name.prev.txt"   # a real run's log is kept once
  kill_left "$home"
  rm -rf "$home"; mkdir -p "$home"; : > "$out"
  if [ -d "$work/fixtures" ]; then
    cp -r "$work/fixtures" "$home/world"
    [ -f "$home/world/setup.sh" ] && (cd "$home/world" && WORK="$work" sh setup.sh) >> "$out" 2>&1
  fi
  FIXTURES="$home/world" node -e 'const fs=require("fs");const t=fs.readFileSync(process.argv[1],"utf8").split("$FIXTURES").join(process.env.FIXTURES).replace(/"\$NOW([+-]\d+)?"/g,(_,d)=>String(Date.now()+Number(d??0)));JSON.parse(t);fs.writeFileSync(process.argv[2],t)' "$file" "$path" \
    || { echo "FAIL       $name (path file is not valid JSON)"; status=1; continue; }
  read -r process expect < <(node -e 'const p=require(process.argv[1]);console.log(p.process,p.expect)' "$path")
  params=$(node -e 'console.log(JSON.stringify(require(process.argv[1]).params ?? {}))' "$path")
  # The run is quit at its end, at its limit, or once it waits on a form whose scripted answers were all played
  # (the form opened again after the last of them, and nothing new logged for 6 s): it cannot end then.
  ( quiet=0; size=0
    for _ in $(seq 1 $((limit * 2))); do grep -qE "^run [0-9a-f-]+: ended \(|^ *refused:" "$out" && break; sleep 0.5
      now=$(wc -c < "$out"); if [ "$now" = "$size" ]; then quiet=$((quiet + 1)); else quiet=0; size=$now; fi
      [ "$quiet" -ge 12 ] && [ -n "$(answered_out "$path" "$out" 1)" ] && break; done; echo quit ) \
    | CHECK_PATH="$name" PATH="$home/world/bin:$PATH" GIT_CEILING_DIRECTORIES="$(dirname "$work")" node "$cli" run "$process" --library "$work/processes" --answers "$path" --params "$params" --home "$home" --agent "$agent" >> "$out" 2>&1
  kill_left "$home"
  got=$(grep -oE "^run [0-9a-f-]+: ended \([a-zA-Z]*\)" "$out" | tail -1 | sed 's/.*ended (\(.*\))/\1/')   # the CLI's own line, never an agent's text
  if [ -z "$got" ] && grep -qE "^ *refused:" "$out"; then
    echo "REFUSED    $name ($(grep -m1 -E '^ *refused:' "$out" | sed 's/^ *//' | cut -c1-200): an answer breaks the form's schema)"; status=1; continue; fi
  if [ -z "$got" ]; then
    run=$(grep -o "run [0-9a-f-]\{36\}" "$out" | head -1 | cut -d" " -f2)
    [ -n "$run" ] && node "$cli" inspect "$run" --home "$home" 2>/dev/null | grep -E "^(status|root|  )" | head -8 | sed "s/^/  /" >> "$out"
    unanswered=$(answered_out "$path" "$out" 0 | paste -sd ';')
    if [ -n "$unanswered" ]; then echo "NOT ENDED  $name (expected $expect; it waits on a form: $unanswered)"
    else echo "NOT ENDED  $name (expected $expect; no end within ${limit}s: a wrong answer, a trigger that never fires, or a slow agent: CHECK_LIMIT; see the end of logs/check/$name.txt and inspect)"; fi; status=1; continue; fi
  node "$here/trace.mjs" record "$home" "$logs/$name.trace.json" "$home/world" >> "$out" 2>&1
  if [ "$got" != "$expect" ]; then echo "FAIL       $name (expected $expect, got $got)"; status=1
  elif ! node "$here/trace.mjs" check "$path" "$logs/$name.trace.json" >> "$out" 2>&1; then
    echo "FAIL       $name ($(grep '^mismatch' "$out" | head -3 | sed 's/^mismatch: //' | paste -sd ';'))"; status=1
  else echo "PASS       $name ($got)"; fi
  if [ "$agent" != scripted ]; then   # which adapter ran each agent state, and its own failure (a usage limit), only in the job files
    for j in "$home"/runs/*/instances/*/jobs/agent.*.json; do [ -f "$j" ] || continue
      e=$(node -e 'const j=require(process.argv[1]);const c=j.outcome?.call??{};const e=c.error??j.error;console.log(`${c.adapter??"?"}${e?": "+String(e).slice(0,200):""}`)' "$j" 2>/dev/null)
      echo "  agent    $(basename "$j"): $e"; done; real_homes+=("$home"); fi
done
if [ "$agent" != scripted ]; then   # agent states (those with a prompt) none of these paths ran: real paths together pass through each one that changes an outside system
  missed=$(for f in "$work"/processes/*/prompts/*.md; do [ -f "$f" ] || continue; s=$(basename "$f" .md)
    hit=; for h in "${real_homes[@]}"; do ls "$h"/runs/*/instances/*/jobs/agent."$s".*.json >/dev/null 2>&1 && hit=1; done
    [ -n "$hit" ] || echo "$s"; done | sort -u | paste -sd ' ')
  [ -n "$missed" ] && echo "  not run by a real agent here: $missed"; fi
if [ ${#files[@]} -gt 1 ] && [ $# -eq 0 ]; then node "$here/trace.mjs" ambiguous "$logs" || status=1; fi
exit $status
