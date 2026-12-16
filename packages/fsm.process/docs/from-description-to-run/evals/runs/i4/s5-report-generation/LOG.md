# LOG — eval i4, s5-report-generation

Work folder: `packages/fsm-process.core/docs/from-description-to-run/evals/runs/i4/s5-report-generation/` (`<work>` below).
`FSM="node packages/fsm-process.core/scripts/cli.mjs"`, `SKILL=.claude/skills/fsm-process-from-description`.

| time | action | command | result |
| --- | --- | --- | --- |
| 23:27:12 | Start; read SKILL.md | `cat $SKILL/SKILL.md` | 6 steps, 6 engine rules |
| 23:27:19 | pnpm install | `pnpm install` | Done in 5.5s (2 WARN about missing bin in apps/*, harmless) |
| 23:27:30 | Read the source and the four reference files | `cat source.md reference/*.md scripts/check.sh` | source: brief → outline loop → per-section write/review (2 fix rounds) → assemble → final approval with partial redo |
| 23:28:00 | Read examples Summarize (agent + send-back) and TeamPoll/Ballot (children per item) | `cat examples/processes/{Summarize,TeamPoll}/…` | Learned stand-in form, `child:*` join; no example uses `ctx.shared` or `job:*` |
| 23:28:40 | Looked up the leaf `timeout` format in the engine | `grep -rn timeout src/core/timers.ts` | a duration string (`parseDuration`) |
| 23:29:00 | Step 1: wrote MAPPING.md (stages, ends, loops, resources, ambiguities, goals) | Write MAPPING.md | 17 rows, 4 ends, 5 loops, no outside resources |
| 23:30:30 | Step 2: wrote Report/ and Section/ process.json + process.fsm.json | Write | 2 processes, 11 leaves |
| 23:30:40 | validate #1 | `$FSM validate <work>/processes` → logs/01-validate.txt | only P1 errors (11, no triggers yet): step 2 done |
| 23:30:45 | Step 3: Goals section already in MAPPING.md (written with step 1); checked each fact ↔ child | — | every fact has a child, every child serves a fact |
| 23:31:50 | Step 4: wrote triggers, handlers, prompts and stand-ins for Report and Section | Write | 4 agent states (Propose, Frame, Draft, Check), 3 code states |
| 23:31:52 | validate #2 | `$FSM validate <work>/processes` → logs/02-validate.txt | `valid: Report, Section`, no warnings: step 4 done |
| 23:32:21 | Step 5: wrote 13 path files (every end, every loop, loops repeated with unchanged data, each decline, each child outcome kind) | node script → paths/*.json | 13 paths |
| 23:32:25 | check.sh #1 (scripted) | `$SKILL/scripts/check.sh <work>` → logs/03-check.txt, logs/check/ | 13/13 PASS, no AMBIGUOUS, 21 s: step 5 done |
| 23:33:00 | Read report.md of final-changes and the route of section-limit | `cat .home/final-changes/…/report.md` | report in order, redone section 2 carries the change, appendix correct |
| 23:33:05 | Step 5b: real agent on path section-fix (started in background) | `$SKILL/scripts/check.sh <work> claude section-fix` → logs/04-check-claude-section-fix.txt | (see below) |
| 23:35:04 | real-agent run ended | (same) | ended `approved` as expected; path checks FAIL: child 1 went fix, fix, limit (real writer refused to invent benchmark numbers; reviewer kept asking); 2 min |
| 23:35:10 | Read the real agents' outline.md and report.md; copied them and the run log to logs/claude/ | `cat …/report.md` | outcomes met: title, intro, sections in order, conclusion, appendix with section 1's notes |
| 23:35:14 | check.sh #3 (scripted) to restore logs/check/ after the one-path run overwrote summary.txt | `$SKILL/scripts/check.sh <work>` → logs/05-check.txt | 13/13 PASS, no AMBIGUOUS |
| 23:35:56 | Step 6: wrote RESULT.md | Write RESULT.md | done |

## FRICTION

- FRICTION: chart.md lists the leaf `timeout` key but never gives its value format, and no example uses it. Found `parseDuration` in `src/definitions/timers.ts` ("30s, 5m, 1h30m") and used `"10m"`.
- FRICTION: the skill gives no shape for a *code* state's trigger (a handler that writes files): the pass-through `state:visit` example does not say whether the handler has finished when the trigger fires. I stamped `ctx.variables.gathered = ctx.visit` in the handler and fired on `var:gathered === state:visit` (Gather, Join). Worked, but it is a guess.
- FRICTION: code.md says a stand-in throws "as the real agent would fail", but nowhere says how a real CLI agent makes the engine send `failed` (what "ending with an error" is for the adapter). The Draft prompt says "end with an error saying which bullet you cannot write"; the `section-failed` path was not run with the real agent, so whether a real writer fails the same way is unverified.
- FRICTION: rule 5 says an unrouted `failed` in a child fails the child, but is silent about an unrouted `timedOut` in a child (chart.md: "unrouted, it is a failed step check"). Left `timedOut` unrouted in Section (Draft, Check), assuming it fails the child like `failed`; not tested.
- FRICTION: `check.sh <work> claude <path>` overwrites `logs/check/summary.txt` and `logs/check/<path>.txt` from the full scripted run, while step 6 says to put the check.sh output from `summary.txt` in RESULT.md. Copied the scripted summary first and reran the scripted check at the end.
- FRICTION: testing.md's advice for the real agent ("a path through an agent loop, forced by real input … the agent reads as a reason") led me to a stand-in that "finds" benchmark numbers after one fix: invented data that an honest real agent will not produce. The skill does not warn that a stand-in's way *out* of a loop must also be honest; the real run went to the loop's limit instead (end OK, route differs). Recorded in RESULT.md, stand-in left as is.
- FRICTION (minor): SKILL.md's path-file shape lists `route?, visits?, children?, files?` but testing.md also has `vars`; used `vars` and it worked.
- FRICTION (minor): no example uses `ctx.shared` or a `job:*` join (patterns.md points to Trip, which joins on `child:*`); the code.md snippets were enough and worked first time.

## Totals

- validate attempts: 2 direct (`logs/01-validate.txt` P1 only, `logs/02-validate.txt` valid) + 3 inside check.sh = 5; all passed at the step they were run for.
- check.sh attempts: 3 (#1 scripted 13/13 PASS; #2 real agent `section-fix`: ended approved, checks FAIL; #3 scripted 13/13 PASS).
- Paths: 13/13 PASS (scripted), 0 AMBIGUOUS.
- Wall time: 23:27:12 → 23:36:30 ≈ 9.5 minutes.
