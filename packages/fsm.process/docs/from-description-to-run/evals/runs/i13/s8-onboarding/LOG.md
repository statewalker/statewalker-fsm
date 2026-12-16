# LOG: eval i13, s8-onboarding

| time | action | command | result |
| --- | --- | --- | --- |
| 14:06:13 | start; pnpm install at the repo root | `pnpm install` | done in 4.2s (two WARN: bin of apps' fsm-process not created, dist missing) |
| 14:06:20 | read SKILL.md, reference/{chart,patterns,code,testing}.md, source.md | `cat` | 377 reference lines; source has 6 numbered steps + cancel rule |
| 14:08:00 | read examples Trip, Stay, Summarize, check.sh | `cat` | Trip joins on child:*, Summarize shows an agent state |
| 14:09:40 | checked the CLI for a fake clock | `node scripts/cli.mjs --help` | none: dates must be mapped onto run time |
| 14:09:45 | FRICTION: the source's start date is filled in a form, but patterns.md ("A wait or a deadline") only covers a date given as a start parameter (`$NOW+<ms>` replaces a quoted string by a number, which a `format: date` string field refuses). Instead: the form keeps a real date; parameters `today` (optional ISO date the request counts from) and `workingDayMs` (default 86400000) map a date onto run time: `t0 + workingDays(today, date) * workingDayMs`, `t0` = when the request was completed. Tests shrink `workingDayMs`. | - | - |
| 14:09:50 | FRICTION: "the next working day", "three/five working days before": the engine has no calendar; working days are counted Mon–Fri, no holidays (RESULT.md). | - | - |
| 14:11:42 | wrote MAPPING.md (stages, ends, loops, people, resources, goals) | Write | 30 rows |
| 14:12:50 | wrote the chart (4 processes) from a generator kept in the scratchpad (not part of the work) | `node gen.mjs <work>` | 4 process.json + process.fsm.json |
| 14:13:02 | validate #1 (chart only) | `$FSM validate <work>/processes` → logs/01-validate-chart.txt | 28 errors, all P1 (no trigger): step 2 done |
| 14:13:06 | step 3: Goals section in MAPPING.md checked against every description/outcome/event | read | no change |
| 14:15:11 | step 4: wrote triggers, handlers (4 processes), prompts/WriteWelcome.md, scripted/welcome.ts | Write | - |
| 14:15:11 | validate #2 | `$FSM validate processes` → logs/02-validate.txt | `valid: FacilitiesSetup, ItSetup, Onboarding, PayrollSetup`, no warnings |
| 14:15:20 | FRICTION: patterns.md says "every leaf … (an agent at work) also opens a small form (withdraw<State>)", but "Agent work" says an agent leaf has "no handler". Gave the agent leaf WriteWelcome a handler that only opens withdrawWelcome; validate accepted it. | - | - |
| 14:16:20 | check.sh #1 (happy only) | `CHECK_LIMIT=90 check.sh . happy` → logs/03-check-happy.txt | PASS happy (completed), 33s |
| 14:21:36 | check.sh #2 (all 15 paths) | `CHECK_LIMIT=90 check.sh .` → logs/04-check-all.txt | 15 PASS, no AMBIGUOUS (4m43s) |
| 14:22:00 | step 5b: wrote paths/real-review-changes.json (manager asks for a change the inputs do not suggest: the Elm Street parking entrance) | Write | - |
| 14:22:23 | check.sh #3 (real path with the stand-ins) | `check.sh . scripted real-review-changes` → logs/05-check-real-scripted.txt | PASS real-review-changes (completed) |
| 14:23:11 | step 5b: read the real agent's welcome.md (both visits) and the outbox copy | cat | all four contents present, Elm Street entrance added in the revision, schedule marked as proposal; no loop beyond the manager's round |
| 14:22:29 | check.sh #4 (real path, real Claude agent) | `CHECK_LIMIT=900 check.sh . claude real-review-changes` → logs/06-check-real-claude.txt | PASS real-review-changes (completed), 2 agent visits by claude, 32s |
| 14:23:30 | FRICTION: testing.md tells how to name a child's request (`root.1/…`, ids "in spawn order") but not what id a child gets when a parent leaf is left and re-entered and spawns again under the same key. Guessed `root.4` for the restarted IT child in escalate-move; it was right (read back in logs/check/escalate-move.txt). | - | - |
| 14:23:35 | FRICTION: patterns.md (fan-out) and chart.md (`spawns`) say a re-entered leaf "spawns again only the children not yet done", but not how a handler knows which are done (handlers cannot read `job:*`). Used the children's own shared confirmations (`ctx.shared.read("confirmations/<team>.json")`) to decide. | - | - |
| 14:23:40 | FRICTION: SKILL.md rule 5 says to route `childFailed` where the source or common sense says, while testing.md says a child with forms and code only cannot fail honestly. Left `childFailed` unrouted (validate did not warn) and listed it in RESULT.md. | - | - |
| 14:23:45 | FRICTION: the job value's shape for a child's end event (`outcome.event`) is only shown in a type in code.md; the join reads `outcome.event === "declined"` and it worked. | - | - |
| 14:23:51 | step 6: wrote RESULT.md; copied the scratch generators to tools/; copied logs/check/summary.txt to logs/07-summary-scripted.txt | Write, cp | - |

## Totals

- validate attempts: 2 by hand (01: P1 only, 02: valid), plus 4 inside check.sh (all ok).
- check.sh attempts: 4 (03 happy, 04 all 15 paths, 05 real path scripted, 06 real path with claude); all PASS at the first attempt.
- Paths: 15/15 scripted PASS, no AMBIGUOUS; real path 1/1 PASS.
- Wall time: 14:06:13 → 14:23:51 (17 min 38 s).
