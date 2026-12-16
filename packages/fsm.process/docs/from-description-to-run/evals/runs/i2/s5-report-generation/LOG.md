# LOG — eval i2 / s5-report-generation

Work folder: `packages/fsm-process.core/docs/from-description-to-run/evals/runs/i2/s5-report-generation` (`<work>` below).
`FSM="node packages/fsm-process.core/scripts/cli.mjs"`, `SKILL=.claude/skills/fsm-process-from-description`.

| time | action | command | result |
| --- | --- | --- | --- |
| 22:35:36 | Start; read SKILL.md | `cat $SKILL/SKILL.md` | 6 steps, 5 engine rules |
| 22:35:50 | Read references chart/patterns/code/testing + check.sh | `cat $SKILL/reference/*.md $SKILL/scripts/check.sh` | read |
| 22:36:00 | Read source, `pnpm install` | `cat .../source.md; pnpm install` | 5 stages; install done (3 bin WARNs, harmless) |
| 22:36:15 | Created work folder, `.gitignore` (`.home/`) | `mkdir -p <work>/{logs,processes,paths}` | ok |
| 22:36:30 | Read examples Summarize, TeamPoll, Ballot, Trip | `cat examples/processes/...` | none uses `ctx.shared` or `job:*` |
| 22:36:55 | Read engine `src/core/context.ts` for `shared` / `spawn` / `job` API | `sed -n 60,180p src/core/context.ts` | `shared.write(path, content, {version})`, spawn returns job `job:<key>` |
| 22:37:05 | FRICTION logged (see Friction section) | — | — |
| 22:37:43 | Step 1: wrote MAPPING.md (16 stage rows, ends, loops, decisions, goals) | `Write MAPPING.md` | 2 processes planned: Report, Section |
| 22:38:42 | Step 2: wrote Report + Section process.json / process.fsm.json | `Write processes/*/process*.json` | Report: 5 top states (2 composites), Section: 3 leaves |
| 22:38:42 | Validate #1 (chart only) → logs/01-validate-chart.txt | `$FSM validate <work>/processes` | 11 errors, all P1 (no trigger): step 2 done |
| 22:38:42 | Step 3: goals section of MAPPING.md checked against the chart | `—` | every composite fact matched to a child |
| 22:40:22 | Step 4: wrote triggers, handlers, prompts (Propose, Frame, Draft, Review) and scripted stand-ins | `Write processes/*/{triggers,handlers,prompts,scripted}` | done |
| 22:40:22 | Validate #2 → logs/02-validate-code.txt | `$FSM validate <work>/processes` | valid: Report, Section (no warnings) |
| 22:40:25 | Step 5: wrote 13 answers files in paths/ | `Write paths/*.json` | ends approved/abandoned/failed/childFailed; loops + unchanged repeats |
| 22:41:11 | check.sh #1 → logs/03-check.txt (+ logs/check/) | `$SKILL/scripts/check.sh <work>` | 13/13 PASS, 20 s |
| 22:41:11 | Inspected final-changes report.md + instances | `cat .home/final-changes/runs/*/instances/root/data/report.md` | round 2 rewrote only sections 2,3 (root.4, root.5); section 2 at limit, notes in appendix |
| 22:41:11 | Inspect approved-mixed-reviews → logs/04-inspect-approved-mixed-reviews.txt | `$FSM inspect <run> --home <work>/.home/approved-mixed-reviews --history` | root.1 accept, root.2 fix→accept, root.3 fix,fix→limit; ends approved |
| 22:41:11 | Added path brief-nine-questions (9 questions → 8 kept) | `Write paths/brief-nine-questions.json` | 14 paths |
| 22:41:41 | check.sh #2 → logs/05-check.txt (+ logs/check/) | `$SKILL/scripts/check.sh <work>` | 14/14 PASS; nine-question brief gives 8 sections / 8 children |
| 22:41:54 | Step 6: wrote RESULT.md | `Write RESULT.md` | done |
| 22:41:59 | Commit and push the work folder | `git add <work>; git commit; git push -u origin HEAD:claude/fsm-eval-i2-s5-report-generation` | see git log |

## Friction

- FRICTION: patterns.md "fan-out / fan-in" relies on `ctx.shared` and a `job:*` join, but none of the four examples it names (Expense, Summarize, TeamPoll, Trip) uses either: TeamPoll and Trip join on `child:*`. Instead: read `src/core/context.ts` for the `SharedData` / `spawn` contract and followed code.md's `Write` join sketch.
- FRICTION: SKILL.md step 1 puts goals (step 3) under 'each composite state in MAPPING.md', before the chart exists; I wrote the goals section together with the mapping and revisited it after the chart.
- FRICTION: SKILL.md rule 5 says 'a failed agent sends failed', and code.md describes the scripted stand-in, but neither says how a stand-in signals failure. Instead: the stand-in throws an Error when a test parameter (failAt / reviewMode=fail) says so; the engine turned that into 'failed' (paths outline-agent-fails, frame-agent-fails, section-writer-fails pass).
- FRICTION: The skill is silent on whether a trigger may 'assign' variables a state does not declare as outputs (Review assigns fixes/remainingNotes, ReviewOutline assigns toWrite/outlineRound, FinalApproval assigns round/changes/toWrite). Instead: declared each one as a 'required: false' output of the assigning state; validate and the runs accepted it. On an agent state this also contradicts chart.md 'an agent state keeps only its declared outputs' unless they are declared.
- FRICTION: Rule 1 makes every output of a re-visited agent state 'required: false', which removes the engine's check that the agent produced fresh output; nothing in SKILL.md says the trigger must then wait for this visit's data. patterns.md mentions a 'stamp' only in passing. Instead: every re-visitable agent/code state returns a round stamp (outlineVersion, draftedRound, reviewedRound, collectedRound, framedRound, composedRound) that its trigger compares with the loop counter; the agent prompts ask the agent to echo it — a real agent could forget, so the real-agent path is weaker than the scripted one.
- FRICTION: testing.md says 'expect' is the event the root ends on, but not whether engine events (failed, childFailed) count. Instead: used them as expect values for the failure paths; check.sh reported 'ended (failed)' / 'ended (childFailed)' and they pass.
- FRICTION: The source's limits (up to eight questions, a list of named sections) cannot be expressed in a form schema (no arrays, chart.md). Instead: one string field per list (one question per line; sections comma-separated by number or heading), split and capped at 8 in the triggers; unrecognised section names fall back to all sections (no way to re-ask in the same visit).
- FRICTION: check.sh prints its PASS/FAIL summary only to stdout (logs/check/ holds per-path outputs, validate.txt, build.txt, but not the summary). Instead: redirected it to logs/<nn>-check.txt.
- FRICTION: The real-agent mode (check.sh <work> claude) was not run: the skill's done-criterion is the scripted run, and the eval task did not ask for it. The prompts are untested against a real agent.

## Totals

- validate attempts: 2 standalone (`logs/01`, `logs/02`), plus 1 inside each check.sh run (2) — 4 in all.
- check.sh attempts: 2 (`logs/03-check.txt`: 13/13 PASS; `logs/05-check.txt`: 14/14 PASS). Runs outside check.sh: 0 (1 `inspect`).
- wall time: 22:35:36 → 22:41:59 (0:06:23).
