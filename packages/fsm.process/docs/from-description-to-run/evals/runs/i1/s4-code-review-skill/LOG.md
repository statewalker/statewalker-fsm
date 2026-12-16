# LOG — eval i1 / s4-code-review-skill

Start: 22:14:18. `FSM="node packages/fsm-process.core/scripts/cli.mjs"`, run from the work folder.

Note: the first draft of this log had times I estimated instead of reading the clock; they were replaced by the times below, taken from `date` and from the files' modification times (`ls -l --time-style=+%H:%M:%S`).

| time | action | command | result |
| --- | --- | --- | --- |
| 22:14:18 | Read the skill, checked the branch | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, 4 reference files |
| 22:14:25 | Install deps | `pnpm install` | done in 3.7s; WARN: fsm-process bin missing in 3 packages (dist not built), CLI via scripts/cli.mjs works |
| 22:14:40 | Read references | `cat reference/{chart,patterns,code,testing}.md` | read all four |
| 22:14:45 | Read the source | `cat evals/scenarios/s4-code-review-skill/source.md` | code-review SKILL: 5 steps, 2 parallel sub-agents |
| 22:15:00 | Created work folder, `.gitignore` (`.home/`), logs/, processes/, paths/ | `mkdir -p …` | ok |
| 22:15:10 | Looked up README §4–5 (stale outputs on loop revisit, `job:`), examples/processes/Trip and Summarize (chart and code shape) | `sed -n 140,300p README.md`, `cat examples/processes/…` | root may take parameters (Trip); I chose a start form instead |
| 22:15:20 | Step 1: wrote MAPPING.md (19 rows, 4 ends, 1 loop, 5 paths) | write MAPPING.md | done |
| 22:16:44 | Step 2: wrote process.json + process.fsm.json for CodeReview, StandardsReview, SpecReview | write files | root has 4 composites, 11 leaves; 2 children of 2 leaves each |
| 22:16:44 | Validate #1 | `$FSM validate processes` → logs/01-validate-chart.txt | exit 1: 15 P1 (expected) + 8 P5 "path "/x.md" is not a relative path" |
| 22:16:50 | Validate #2, after removing the leading slash of chart paths | `$FSM validate processes` → logs/02-validate-chart.txt | only P1 (expected) |
| 22:17:01 | Step 3: goal check per composite in MAPPING.md | edit MAPPING.md | every fact has a producer; CheckTracker linked to Aggregate via `notices` |
| 22:17:10 | Read `src/agents/scripted.ts`, `src/core/ports.ts` (RunFiles) | `sed`, `grep` | scripted `call.files` has `read` (async bytes) |
| 22:18:13 | Step 4: triggers, handlers, prompts (incl. full smell baseline in ReviewStandards.md), scripted stand-ins | write files | 3 processes coded |
| 22:18:13 | Validate #3 | `$FSM validate processes` → logs/03-validate-code.txt | exit 0, `valid: CodeReview, SpecReview, StandardsReview` |
| 22:18:25 | Step 5: wrote 5 answers files | write paths/*.json | with-spec, ask-point-no-spec, spec-loop, bad-ref, empty-diff |
| 22:18:27 | Run #1 with-spec | `(sleep 120; echo quit) \| timeout 150 $FSM run CodeReview --library processes --answers paths/with-spec.json --home .home/with-spec` → logs/04-run-with-spec.txt | `ended (failed)` |
| 22:20:30 | Inspect run #1 | `$FSM inspect 8bbacf74… --home .home/with-spec --history` | root.1 PublishStandards handler failed: `"/standards.md" is not a path inside the instance's files` |
| 22:20:40 | Fix: handlers' `ctx.files.read/write` without the leading slash | `sed -i …handlers/main/*.ts` | 3 calls changed |
| 22:20:44 | Run #2 with-spec | `(sleep 30; echo quit) \| timeout 60 $FSM run … --answers paths/with-spec.json --home .home/with-spec2` → logs/05-run-with-spec.txt | `ended (reported)` |
| 22:21:16 | Inspect run #2 | `$FSM inspect df040a07… --home .home/with-spec2` → logs/06-inspect-with-spec.txt | root, root.1 StandardsReview, root.2 SpecReview all completed; report.md has both sections + summary |
| 22:21:20 | Run #3 ask-point-no-spec | `… --answers paths/ask-point-no-spec.json --home .home/ask-point-no-spec` → logs/07 | `ended (failed)`: "declared outputs did not change: fixedPoint" (Intake, pointMissing) |
| 22:21:50 | Run #4 spec-loop | `… --answers paths/spec-loop.json --home .home/spec-loop` → logs/08 | `ended (failed)`: "declared outputs did not change: specSkipped" (AskSpec, specLocated) |
| 22:22:20 | Run #5 bad-ref | `… --answers paths/bad-ref.json --home .home/bad-ref` → logs/09 | `ended (failed)`: "the agent left outputs missing: diffCommand, commits, diffEmpty" (CaptureDiff) |
| 22:22:50 | Run #6 empty-diff | `… --answers paths/empty-diff.json --home .home/empty-diff` → logs/10 | `ended (emptyDiff)` ✔ |
| 22:23:00 | Inspect runs #3–#5 | `$FSM inspect <run> --home … --history \| grep failed` | all three: a declared output not written on one branch |
| 22:23:38 | Fix: every branch assigns every declared output (Intake `fixedPoint: ""`; AskSpec `specAnswer`/`specSkipped` on both events; CaptureDiff prompt, outcome and stand-in set all four outputs on a bad ref) | python edit of triggers, scripted, prompt, chart | done |
| 22:23:38 | Validate #4 | `$FSM validate processes` → logs/11-validate-outputs-fix.txt | `valid: CodeReview, SpecReview, StandardsReview` |
| 22:23:43 | Run #7 ask-point-no-spec (fresh home) | → logs/12-run-ask-point-no-spec.txt | `ended (reported)` ✔ |
| 22:24:13 | Run #8 spec-loop (fresh home) | → logs/13-run-spec-loop.txt | `ended (reported)` ✔ |
| 22:24:43 | Run #9 bad-ref (fresh home) | → logs/14-run-bad-ref.txt | `ended (badRef)` ✔ |
| 22:25:19 | Run #10 with-spec (fresh home, after the fix) | → logs/15-run-with-spec.txt | `ended (reported)` ✔ |
| 22:25:49 | Run #11 empty-diff (fresh home, after the fix) | → logs/16-run-empty-diff.txt | `ended (emptyDiff)` ✔ |
| 22:26:19 | Inspect spec-loop history | `$FSM inspect d5e08a15… --home .home/spec-loop --history` → logs/17 | FindSpec visit 2 and CheckSpec visit 2 → specFound; both children completed |
| 22:26:19 | Inspect ask-point-no-spec | `$FSM inspect bf5f8a8d… --home .home/ask-point-no-spec` → logs/18 | only root.1 StandardsReview spawned; report says "No spec available" + tracker notice |
| 22:26:30 | Corrected the times of this log | `ls -l --time-style=+%H:%M:%S logs …` | done |
| 22:27:00 | Step 6: RESULT.md | write RESULT.md | done |

## FRICTION

- FRICTION: chart.md never shows a file path value; code.md writes `/draft.md` and watches `file:/draft.md`, so I wrote `"path": "/report.md"` in the chart. The validator (P5) wants a relative path (`report.md`). Did: removed the leading slash in the chart, kept `file:/…` in triggers.
- FRICTION: code.md is inconsistent on file paths in handlers: its `Ctx.files` type gives no hint, triggers use `file:/x`, stand-ins write `/x` (accepted), but a handler's `ctx.files.read("/x")` throws at run time ("is not a path inside the instance's files") and `validate` does not catch it. Did: handlers use `standards.md`, `spec.md`, `report.md`.
- FRICTION: the skill is silent that the engine fails a state when any declared output is not written on the branch taken ("declared outputs did not change: …" for triggers' `assign`; "the agent left outputs missing: …" for agents, even for outputs not marked `required`). Three of five paths failed on this. Did: every event of a leaf assigns every declared output (empty values where the branch has none), and the CaptureDiff prompt says so.
- FRICTION: the source's git steps (`git rev-parse`, `git diff`, `git log`) are code in spirit, but code.md's `Ctx` offers no way to run a command, and `ctx.job` appears only in README §5 with no job runner for the CLI. Did: modelled "capture the diff" as an agent state (`CaptureDiff`, tool `Bash`) with a scripted stand-in, and the bad-ref / empty-diff decision as a code leaf (`CheckDiff`) over its outputs.
- FRICTION: code.md's scripted `Call` type shows only `files.write`; `Summarize` must append to `report.md`. Did: read `src/core/ports.ts` (`RunFiles`) and used `call.files.read` (async iterable of bytes) in the stand-in.
- FRICTION: patterns.md has fan-out children return results with `ctx.shared.write`, and README calls shared data "a file shared across runs (versioned)": two reviews in one home would overwrite `reviews/standards.md`, and code.md's `Ctx` has no run id to make the path unique. Did: fixed shared paths, one `--home` per path; noted as a limit in RESULT.md.
- FRICTION: chart.md says `parameters` are "only for a process that takes input at start (every spawned child)", but examples/processes/Trip is a root with parameters. Did: the root takes its input from a start form (`Intake`) so the answers file plays it.
- FRICTION: testing.md's `(sleep 600; echo quit) | $FSM run …` keeps the CLI alive for the whole sleep even after the run ended (run #1 took 120 s for a run that ended in < 1 s). Did: `(sleep 30; echo quit) | timeout 60 …` for scripted runs.
- FRICTION: the source is silent on a failed sub-agent; the skill says to route `childFailed` only "where the source says". Did: no `childFailed` route; the engine then fails the root when a child fails (seen in run #1: `failed` with `check: child`).
- FRICTION: "The issue tracker should have been provided to you. If not, tell the user to run /setup-matt-pocock-skills" — no stop is stated and the engine has no plain "tell the user" besides forms/`ctx.show`. Did: code leaf `CheckTracker` records a notice shown in the final report; FindSpec skips issue lookup without a tracker.
- FRICTION: step 1 "Done when … nothing in the table is absent from the source" vs. rows that the engine needs but the source does not name as a stage (CheckDiff, CheckSpec, PublishStandards/PublishSpec, Assemble). Did: kept them, each tied to a quoted source sentence (or "(the report returned to the parent)").

## Totals

- validate attempts: 4 (2 expected-P1 on the chart, 2 `valid`)
- run attempts: 11 (6 failed or superseded, 5 final runs all ending as expected) + 4 inspects
- wall time: 22:14:18 → 22:27:11, about 13 min
