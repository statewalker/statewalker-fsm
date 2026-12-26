# LOG: A4, s7-followup-skill

Times are from `date +%H:%M:%S`, taken between batches of actions; entries sharing a time were one batch. The entries were written up in batches (at 20:37 and at the end), not after each action.

| time | action | result |
| --- | --- | --- |
| 20:09:30 | start: read SKILL.md, source.md, the skill's folder listing | the skill says v23, the task v20 |
| 20:09:46 | read all nine reference files, `example/`, Newsletter and NewsSection, `check.sh`, `mapping.mjs`, `data-scopes.md`, `authoring.md` (events tables, hierarchies, tiers) | every branch file applies to this source |
| 20:09 to 20:15 | read `event-tables.ts`, `static.mjs`, part of `cases.mjs`; designed `Followup`, `Lane`, `Gate`; wrote `Gate` and `Lane` | |
| 20:16 to 20:19 | wrote `Followup`; validate 1 (`logs/01-validate.txt`) | only missing prompts (A3, E1), two D1, one D2 |
| 20:19:17 | declared the shared cells, wrote the 16 prompts | |
| 20:20:51 | wrote the stand-ins; validate 2 (`logs/02-validate.txt`) | P6: `scripted/standins.gen.json` is not a file |
| 20:21 | added `standins.gen.json` (`{}`), `request` as a root input, `MAPPING.md`, `cases.json`; validate 3 (`logs/03-validate.txt`) | `valid: Followup, Gate, Lane`, no warning |
| 20:21:52 | `check.sh --static` (check 1, `logs/04-check-static.txt`) | validate ok, routes ok, lint silent, dataflow ok; 47 rule findings, most for want of structured cases; smoke generated |
| 20:22 | wrote 38 rule cases and the `own-*` paths; `check.sh <work>` (check 2, `logs/05-check.txt`) | no end after 10 minutes, in the shared path generator; stopped at 20:33 |
| 20:33:02 | the same with `CHECK_GEN=0` | refused by the session's permissions (an environment prefix); not run |
| 20:33:26 | `check.sh <work> scripted smoke own-*` (check 3, `logs/06-check-named.txt`) | PASS own-refused, own-nothing, own-unreadable; FAIL smoke (the generator's guessed route), own-mixed (the gate's steps not in the report) |
| 20:34 | fixes: `Verdict` and `VersionVerdict` carry the gate's steps; a stand-in row matched an input the reviewer does not get; took `smoke` over; wrote `fixtures/` and `paths/real-greet.json` | |
| 20:36:24 | the same command with `real-greet`, its dry run (check 4, `logs/07-check-named.txt`) | PASS smoke, own-refused, own-nothing, own-unreadable, real-greet; FAIL own-mixed (a stand-in row named a finding by an input it does not get) |
| 20:36:30 | `check.sh <work> claude real-greet`, detached (check 5, `logs/08-check-claude-real-greet.txt`) | ended before 20:43:43: PASS real-greet (`resolved`), 15 agent calls |
| 20:37:37 | stand-in row fixed; the scripted paths again (check 6, `logs/09-check-named.txt`) | PASS all five |
| 20:38 | `check.sh --mapping` (`logs/10-mapping.txt`) | `MAPPING.md: ok` |
| 20:38:40 | read the report of `own-mixed`: "Waiting on human" doubled, an unprepared repository's issue missing from the table; fixed `Tally` and `Summarize`; the scripted paths again (check 7, `logs/11-check-named.txt`) | PASS all five |
| 20:39:00 | drafted `RESULT.md`; called `ask-owner.sh` by mistake, without a questions file | it refused; nothing was asked |
| 20:43:43 | read the real run's report, gate records and the fake's log; noticed that the skill's `check.sh` (20:40) and `static.mjs` (20:39) had changed on disk | the generator now has a 240 s limit |
| 20:48:23 | `check.sh <work>`, full (check 8, `logs/12-check-full.txt`) | completed: PASS all five; the generator stopped at its limit; 18 rule findings and three unwalked ends contested |
| 20:48:48 | finished `RESULT.md` and this log; no background command left running | |

## FRICTION

- FRICTION: the task names skill v20, SKILL.md's title says v23 (testing.md too, while `example/paths/smoke.json` says v20). Followed the folder's text as it is.
- FRICTION: SKILL.md step 4 lists the files to write without `scripted/standins.gen.json`, which `lib/standins.ts` imports, so `validate --strict` fails with P6. `check.sh` creates it, but only in its full run, after the step says validate must pass. Wrote `{}` by hand.
- FRICTION: a full `check.sh <work>` never got past the shared generator (`shared/check.sh --static --paths`) on this library (three processes, nested spawns): silent, no time limit, nothing in `logs/check/shared-static.txt`. The only switch is `CHECK_GEN=0`, documented only inside the script, and this session may not set variables. Worked around it by naming every path, which skips the generator; so no `gen-*` or `walk-*` path exists.
- FRICTION: layer 2 fills an untyped variable with `"x"`, `["x"]` or nothing, so every rule reading a structured variable reports `GAP`, `SET FAILS` or `NO CASE` even with a hand case for each event. A variable a rule `set`s cannot be given a schema where the skill says to declare it. Gave cases, contested the rest in `RESULT.md`.
- FRICTION: the proof of an end whose route needs a variable built from several children's results cannot walk; tables.md and testing.md offer only `cases.json`, which cannot chain steps. Showed those ends by runs.
- FRICTION: a stand-in's `when` matches a whole input variable only; an object (`issue`) can be told apart only by repeating it in full. Matched on `repository` or `subject` where possible.
- FRICTION: children.md puts a gate, a merge and a question to a person in the parent after the join, "only with a `MAPPING.md` row" otherwise. For this source the join would hold every lane for the slowest. Took the exception.
- FRICTION: the skill's `check.sh` and `static.mjs` were changed by someone else during the session (20:39 to 20:40), so checks 1 to 7 and check 8 did not run the same scripts. Ran the full check again on the new ones.
- FRICTION: Judge writes the gate line before the fix it asks for, as the source orders ("for each fix, the exact record row and the gate line"); with a line format naming the head commit, the posted line names the reviewed head, not the merged one. Neither source nor skill says who corrects it. Left as is, noted in `RESULT.md`.
- FRICTION: the skill gives no way to try the fakes (`fixtures/bin/*`) before the real run: outside.md says to run each check they offer, but only `check.sh` may run here. `setup.sh` is exercised by the dry run, the fake `gh` first by the real agent.

## Totals

- validate attempts: 3 (the third valid)
- check.sh attempts: 8 (one `--static`, one stopped by hand after 10 minutes, one with the real agent), plus one `--mapping`
- wall time: 20:09:30 to 20:48:48, about 39 minutes
