#!/usr/bin/env bash
# The hybrid's agent command end to end with a fake claude (test/fake-claude.mjs), through the engine's CLI:
#   1. resume: a reviewer send-back resumes the design session (--resume with the first turn's session id), the code
#      players run Intake, Check (check.sh's layers, validate --strict, flow, smoke) and Report;
#   2. timeout keeps work: the design turn passes designDeadline while sleeping; its files stay in the work folder, the
#      check and the report still run, and the run ends unverified.
# Usage: test/agent.test.sh [<scratch dir>]
set -u
B=$(cd "$(dirname "$0")/.." && pwd); R=$(cd "$B/../../../../../.." && pwd)
CLI=$R/packages/fsm.process/scripts/cli.mjs; SK=$R/.claude/skills/fsm-process-from-description
T=${1:-$(mktemp -d)}; rm -rf "$T"; mkdir -p "$T"; fails=0
ok() { echo "ok    $1"; }; bad() { echo "FAIL  $1"; fails=$((fails+1)); }
AGENT="node $B/bin/b-agent.mjs {promptFile} {dir} {model} {effort} {outputsSchemaFile} {ownTools}"
TIERS=(--tier edge=code --tier normal=fake-normal --tier big=fake-big)
node "$CLI" build "$B/processes" --home "$T/home" > "$T/build.txt" 2>&1 || { echo "build failed"; cat "$T/build.txt"; exit 1; }
run() { # run <name> <extra params json fragment>
  local n=$1; mkdir -p "$T/$n"
  B_CLAUDE="$B/test/fake-claude.mjs" FAKE_LOG="$T/$n/fake.log" FAKE_SKILL="$SK" B_RUN_DIR="$T/$n/b" FSM_CLI="$CLI" \
    node "$CLI" start Hybrid --home "$T/home" --agent "$AGENT" "${TIERS[@]}" --params "{\"source\":\"$B/fixtures/sources/plain.md\",\"target\":\"$T/$n/work\",\"fsmCli\":\"$CLI\",\"checkScript\":\"$SK/scripts/check.sh\",\"skillDir\":\"$SK\"$2}" > "$T/$n/cli.txt" 2>&1
}
chmod +x "$B/test/fake-claude.mjs"
run resume ""
grep -q "ended (formalized)" "$T/resume/cli.txt" && ok "resume: ended formalized" || { bad "resume: $(grep -aoE 'ended \([a-zA-Z]+\)|failed.*' "$T/resume/cli.txt" | head -2)"; }
id1=$(sed -n 1p "$T/resume/b/calls.jsonl" | python3 -c "import json,sys;[print(json.loads(l).get('session','')) for l in sys.stdin]")
d=$(grep '"state":"Design"' "$T/resume/fake.log" | wc -l); [ "$d" = 2 ] && ok "resume: two design turns" || bad "resume: $d design turns"
grep '"state":"Design"' "$T/resume/fake.log" | sed -n 2p | grep -q -- '"--resume"' && ok "resume: the second turn resumes" || bad "resume: the second turn does not resume"
s1=$(grep '"state":"Design"' "$T/resume/fake.log" | sed -n 1p | python3 -c "import json,sys;a=json.load(sys.stdin)['args'];print(a[a.index('--session-id')+1])")
s2=$(grep '"state":"Design"' "$T/resume/fake.log" | sed -n 2p | python3 -c "import json,sys;a=json.load(sys.stdin)['args'];print(a[a.index('--resume')+1])")
[ -n "$s1" ] && [ "$s1" = "$s2" ] && ok "resume: same session $s1" || bad "resume: sessions $s1 / $s2"
grep '"state":"Design"' "$T/resume/fake.log" | sed -n 2p | grep -q "\"cwd\":\"$T/resume/work\"" && ok "resume: design runs in the work folder" || bad "resume: design cwd"
grep -q "turn resumed: Review: 1 finding" "$T/resume/work/LOG.md" && ok "resume: the finding reached the session" || bad "resume: LOG.md $(cat "$T/resume/work/LOG.md")"
grep -q "^# Hard refusals" "$T/resume/work/logs/check/shell-summary.txt" && ok "check: summary written" || bad "check: no summary"
grep -q "## generated paths" "$T/resume/work/logs/check/shell-summary.txt" && ok "check: generated paths section" || bad "check: no generated paths section"
grep -q "Verified: yes" "$T/resume/work/RESULT.md" && ok "report: Verified: yes in RESULT.md" || bad "report: $(tail -3 "$T/resume/work/RESULT.md")"
n=$(wc -l < "$T/resume/b/calls.jsonl"); [ "$n" -ge 8 ] && ok "metrics: $n calls logged" || bad "metrics: $n calls logged"
now=$(node -e 'console.log(Date.now()+8000)')
FAKE_SLEEP=60000 run timeout ",\"designDeadline\":$now"
grep -q "ended (unverified)" "$T/timeout/cli.txt" && ok "timeout: ended unverified" || bad "timeout: $(grep -aoE 'ended \([a-zA-Z]+\)' "$T/timeout/cli.txt")"
[ -f "$T/timeout/work/processes/Talk/process.fsm.json" ] && ok "timeout: the session's files are kept" || bad "timeout: files lost"
grep -q "Design ended: timedOut (the session's files are kept" "$T/timeout/work/RESULT.md" && ok "timeout: RESULT.md says so" || bad "timeout: RESULT.md $(tail -5 "$T/timeout/work/RESULT.md")"
grep -q '"end":"killed' "$T/timeout/b/calls.jsonl" && ok "timeout: the killed call is logged" || bad "timeout: no killed record"
echo "$fails failure(s); scratch $T"; [ $fails = 0 ]
