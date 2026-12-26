# LOG: A4, s5-report-generation

Times are from `date +%H:%M:%S`. Entries were written up in batches from the commands' recorded times and outputs, not one by one as each command ended. `<work>` is this folder; `$FSM` is `node <repo>/packages/fsm.process/scripts/cli.mjs`. An entry with a time range covers several actions between two readings of the clock.

| time | action | command | result |
| --- | --- | --- | --- |
| 21:23:27 | start; read SKILL.md, the source | Read | two processes to make: a report and one child per section |
| 21:23:27–21:23:43 | read chart, tables, testing, people, agents, children, shapes; the example; Newsletter and NewsSection; data-scopes.md | Read, `tail -n +1` | outside.md and waits.md skipped: the source has no outside system and no wait |
| 21:23:43 | read authoring.md, the headers of mapping.mjs, static.mjs, trace.mjs | Read, `head`, `sed -n` | |
| 21:23:43–21:26:50 | step 1 MAPPING.md; step 2 both manifests and charts; step 3 Goals | Write | |
| 21:26:50 | validate 1 | `$FSM validate --strict <work>/processes` → logs/01-validate.txt | only A3 (missing prompts) and E1 on `rounds`, as step 2 expects |
| 21:26:50–21:27:31 | step 4: four prompts, stand-in rows, lib, index.ts, .gitignore | Write, `cp` | |
| 21:27:31 | check 1 | `check.sh --mapping <work>` → logs/02-check-mapping.txt | MAPPING.md: ok |
| 21:27:31 | validate 2 | → logs/03-validate.txt | P6: scripted/standins.gen.json missing (friction 2) |
| 21:27:46 | validate 3, after adding `{}` files | → logs/04-validate.txt | valid: Report, Section |
| 21:27:46 | check 2 | `check.sh --static <work>` → logs/05-check-static.txt | 4 rule findings; proof Report 3/6, Section 3/3 |
| 21:28:08 | wrote processes/cases.json | Write | |
| 21:28:08–21:31:13 | check 3, the full check | `check.sh <work>` → logs/06-check.txt | 6 paths PASS; proof still 3/6; one case of mine wrong (`wait`, friction 3) |
| 21:31:13–21:32:12 | three own paths, a stand-in row for the walker, one for `own-incomplete`, the case fixed | Write, Edit | |
| 21:32:12 | check 4 | `check.sh --static <work>` → logs/07-check-static.txt | proof Report 6/6, Section 3/3; the two findings left are contested (friction 4) |
| 21:32:12 | check 5 | `check.sh <work> scripted own-changes own-appendix own-incomplete` → logs/08-check-own.txt | 2 PASS; own-changes FAIL: my `files` check expected a text the stand-ins never write; the check was wrong, fixed |
| 21:32:34 | check 6, with the dry run of the real path | `check.sh <work> scripted own-changes real-changes` → logs/09-check-dry-run.txt | both PASS |
| 21:32:34 | check 7, the real agent, in the background | `check.sh <work> claude real-changes` → logs/10-check-claude.txt | done 21:33:48: PASS real-changes (approved), 12 agent calls, all four agent states |
| 21:33:00 | wrote this log so far | Write | |
| 21:33:51–21:35:53 | check 8, the full check again, in the background | `check.sh <work>` → logs/11-check-full.txt | 10 paths PASS; proof Report 6/6, Section 3/3; two rule findings, contested |
| 21:33:51–21:34:20 | read the real run's forms and reviews; wrote RESULT.md | `grep`, `wc`, Write | |
| 21:36:03 | filled in the final check; end. No background command is left running | Edit | |

Totals: validate attempts 3 (plus one inside each check); check.sh attempts 8 (1 `--mapping`, 2 `--static`, 2 full, 2 named paths, 1 real agent); wall time 21:23:27 to 21:36:03, 12 min 36 s.

## Friction

1. FRICTION: the task names skill v20; SKILL.md and testing.md say v23 (static.mjs too, while the example's smoke.json and parts of check.sh say v20). Followed the folder as it is.
2. FRICTION: step 4 asks for `validate --strict` with no warnings, but `lib/standins.ts`, copied verbatim, imports `scripted/standins.gen.json`, and P6 is an error when it is absent. Neither SKILL.md nor tables.md says to create it (only `check.sh` without flags does). Wrote `{}` in both processes.
3. FRICTION: testing.md says a rule case's `expect` may be `"wait"`; cases.mjs compares with `"WAIT"` (its header says so) and reports CASE FAILS. Used `"WAIT"`.
4. FRICTION: layer 2 fills a list variable with `["x"]` even when its writer declares a list of objects, so a rule reading `s.id` gets GAP and SET FAILS on data no run can hold. Contested in RESULT.md; the hand cases show the rule on real items.
5. FRICTION: `proof` said "a rule case in processes/cases.json may give it" for a route breaking at the agent state `Outline`, but the walker uses only stand-in rows there, so no rule case can. The row must also match the generator's own brief (one question, `x`). Added such a row to standins.json: a row that exists for the prover only.
6. FRICTION: the full check took 3 min 5 s, 166 s of it in the shared path generator, while testing.md gives no time for it. Iterated with `--static` and named paths and ran the full check only at milestones.
7. FRICTION: the generator could not build any path through `changesAsked`, `acceptedAsIs` or `incomplete`, three things the source or the join turn on. testing.md says "write no path files by hand" and also that own paths are `own-<name>.json`. Wrote three `own-*` paths, in the shape of the generated ones. (In check 8, with the rule cases and stand-in rows added since, it did build one through `changesAsked`, still none through the other two; testing.md does not say what the generator draws on.)
8. FRICTION: agents.md tells the writer's rule to clear the reviewer's outputs (`"verdict": "null"`); the shared checker then warns UNCHANGED OUTPUT for them. Followed agents.md; the runs show no failure.
9. FRICTION: tables.md writes every agent leaf with an `event` output. It is silent on a reviewer whose event depends on a counter (`acceptedAsIs`), which it should not claim. `Review` returns `verdict` and `notes` only, and the table names the event.
10. FRICTION: children.md sends a child that gave up to "the source's non-success end"; the source's only one, `abandoned`, means the requester cancelled. Used an end of its own, `incomplete`.
