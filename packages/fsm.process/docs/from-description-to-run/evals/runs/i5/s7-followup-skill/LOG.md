# LOG — eval i5 s7-followup-skill

Start: 00:37:06

- 00:37:06 — pnpm install at repo root. `pnpm install` → done in 4s (2 WARN: fsm-process bin missing in apps, harmless).
- 00:37:30 — Read SKILL.md, reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh, example/ and examples Summarize, TeamPoll. `cat …` → read.
- 00:38:10 — Read source.md (followup skill). → 6 steps, gate loop, lanes per repo, release, hand off.
- 00:41:42 — Step 1: wrote MAPPING.md (stages, ends, loops, declined forms, outside resources, goals). → 4 processes: Followup, Lane, Issue, Gate.
- FRICTION: the source links documents I do not have (docs/process/*.md, docs/agents/issue-tracker.md, docs/projects.md, LANE-BRIEF.md, REVIEWER-BRIEF.md). Skill says a linked document not available is a start parameter; I made one parameter `workspace` holding all of them and wrote short fakes in fixtures/workspace/.
- FRICTION: the skill says only what happens after the process ends, or what exists for the source's runtime, is "out of scope"; the source's "split a lane of more than seven issues into batches" (context window) and "pollers hit the 10-minute limit" fit the second; marked out of scope.
- FRICTION: the "gate" is run by the session ("you"), not the lane, but a process has no actor notion beyond agent prompts; I made Gate its own process (reused by Issue and by the release), its prompts say who does the work.
- 00:44:34 — Step 2: wrote the four charts (Followup, Lane, Issue, Gate) with a generator kept in the scratchpad (not committed). validate #1: `node packages/fsm-process.core/scripts/cli.mjs validate processes` → only P1 errors (27, no triggers yet): step 2 done. Log: logs/01-validate.txt
- 00:44:40 — Step 3: Goals section of MAPPING.md written with step 1 (every composite fact → child). Done.
- FRICTION: code.md says an agent state's "trigger never waits on a variable the agent can write", yet patterns.md and the Summarize example trigger on agent output variables (`var:title`). Contradictory; I followed the example (agent triggers watch agent outputs, with a stamp echoed from an input on looping states).
- FRICTION: rule 5 asks for a timeout + timedOut route on any looping agent state whose outputs are all optional (Collect, Review, Judge, Fix); no path is asked for it (testing.md) so these routes stay untested.
- 00:47:30 — Step 4: wrote triggers, handlers, prompts and stand-ins for the 4 processes; fixtures (workspace docs fakes, setup.sh building tracker + git remotes from processes/Followup/scripted/tracker.json).
- 00:47:48 — validate #2: `cli.mjs validate processes` → `valid: Followup, Gate, Issue, Lane`, no warnings. Log: logs/02-validate.txt
- 00:48:07 — check.sh #1 (first full run): `check.sh <work>` → 12/12 PASS on the end, 11 AMBIGUOUS (no checks yet). But routes show every Issue fails in GatePr. Log: logs/03-check.txt
- 00:50:30 — `inspect <run> --history` on reverify-reproduce: "the trigger failed: read of shared:/gate/acme-core-1.json o[utside its watch]". → my GatePr/ReleaseGate triggers watched `shared:/gate/*`.
- FRICTION: code.md lists `file:/<folder>/*` as a watch key, but a folder watch with `/*` does not cover a read of a file below it (data-keys.ts `covers` skips `/*` watches); only `shared:/gate` (no `/*`) does. The skill never says this; fixed by watching `shared:/gate`.
- FRICTION: a trigger that throws only shows up as the leaf `failed`; with `childFailed` routed, a broken trigger looks like a normal path end and check.sh still printed PASS. Only reading the route in logs/check/<path>.txt revealed it.
- 00:49:47 — check.sh #3 with checks: `check.sh <work>` → 11 PASS, 1 FAIL (root-ticket: issue result has no fixed findings; mergeSha null). Log: logs/05-check.txt
- 00:50:20 — Cause: the trigger read `shared:/gate/<key>.json` under a `shared:/gate` watch: no error now, but the value is undefined (only exactly watched keys are read for a trigger). Record key is dynamic, so it cannot be watched exactly.
- FRICTION: the skill's fan-out pattern says "a later code state reads ctx.shared.read(...)" but nothing says a trigger cannot read a shared file under a folder watch (first an error, then silently undefined). Fixed by adding code states `Issue/ReadGate` and `Lane/Release/ReadReleaseGate` (handler reads the shared record into `gateRecord`), GatePr/ReleaseGate now only join on the job (`gated`).
- 00:50:50 — validate #3: `cli.mjs validate processes` → valid, no warnings. Log: logs/06-validate.txt. MAPPING.md updated (4k, Goals).
- 00:51:30 — check.sh #4: `check.sh <work>` → 12/12 PASS, no AMBIGUOUS, no VACUOUS. Log: logs/07-check.txt (and logs/check/summary.txt). Step 5 done.
- 00:51:41 — Step 5b: wrote paths/real-scope-loop.json (Scope loop through the real Collect agent, then all follow-ups set aside, real Handoff). Starting `check.sh <work> claude real-scope-loop`.
- 00:52:34 — check.sh (claude) #1: `check.sh <work> claude real-scope-loop` → PASS (handedOff) in ~50 s. Log: logs/08-check-claude.txt, logs/check/summary-claude.txt. I read the fake tracker and report.md: a correct Progress comment, a correct set-aside list, no label (Wayfinder, empty list). Step 5b done.
- 00:52:46 — Step 6: wrote RESULT.md (scripted summary, real-agent run, counts, fakes, ambiguities, untested routes).
- FRICTION: check.sh's own validate is the only validate in a run; the skill asks for "the number of validate runs" without saying whether check.sh's built-in validate counts. I count hand-run validates and check.sh runs separately.

## Totals
- validate attempts (by hand): 3 (1 P1-only as expected, 2 valid)
- check.sh attempts: 5 (4 scripted, 1 real agent); final: 12/12 PASS scripted, 1/1 PASS real
- wall time: 00:37:06 → 00:52:46 (~15 min)
