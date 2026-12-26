# LOG: s8-onboarding (session A2)

Times marked ~ were not read from the clock; they lie between the two readings around them.

- 17:45:52 start. Read SKILL.md, the nine reference files, `example/`, source.md, `docs/authoring.md`, `docs/data-scopes.md`, the Newsletter and NewsSection examples, check.sh, mapping.mjs, standins.ts. `mkdir -p <work>/logs`.
- ~17:47 `cli.mjs --help`; searched `src/` and the skill's scripts for timers, clock and re-ask handling. Result: no command to move the clock.
- ~17:48 wrote `logs/owner-1.md` (3 questions), `ask-owner.sh <work> logs/owner-1.md`. Result: 3 answers, all my defaults, one addition (tell the confirmed teams the new date).
- 17:48:51 wrote `processes/Onboarding` and `processes/TeamTask` (chart and manifest).
- ~17:50 `cli.mjs validate --strict <work>/processes` → `logs/01-validate.txt`. Result: 4 errors E1 (`matches(a, b)`, `string(timestamp)`).
- ~17:51 read cel-js's functions; dates now counted with integer arithmetic; validate → `logs/02-validate.txt`. Result: `valid: Onboarding, TeamTask`.
- ~17:52 wrote MAPPING.md and `processes/cases.json`; `check.sh --static <work>` → `logs/03-check-static.txt`. Result (17:53:22): validate, routes and dataflow ok, 15 case findings, proof 1/3 root ends.
- ~17:54 read cases.mjs, static.mjs and the engine's re-ask code. Fixed: `missing` computed in `Request`; own send-back events `dateUnusable` and `partBlank`; `Dispatch` reads `vars.owner`; more cases. `check.sh --static <work>` → `logs/04-check-static.txt`. Result: 6 case findings left, proof 1/3.
- ~17:55 took `paths/smoke.json` over; wrote `as-is`, `moved-date`, `late-cancelled`, `withdrawn`.
- ~17:56 `check.sh <work>` → `logs/05-check.txt` (went to the background after 120 s). Result: `as-is`, `late-cancelled`, `withdrawn` PASS; `smoke` FAIL (my file check was wrong); `moved-date` NOT ENDED (my path lacked Payroll's second answer); generated: 7 PASS, 5 not.
- ~17:59 corrected `smoke` and `moved-date`. Tried `CHECK_GEN=0 check.sh …`: refused by the session's permissions, nothing ran.
- 17:59:44 wrote `approved-withdrawn`; `check.sh <work>` in the background → `logs/06-check.txt`.
- 18:00:22 (while it ran) wrote RESULT.md; `check.sh --mapping <work>` → `logs/07-check-mapping.txt`. Result: `MAPPING.md: ok`.
- ~18:01 the full check ended. Result: my 6 paths PASS; generated: 8 PASS, 3 REFUSED, 1 FAIL (`gen-cancelled-3`: it moves the start to a past date, so the escalation timer fires).
- 18:01:27 completed RESULT.md and this log. No background command left running.
- Real agent run (5b): none, the library has no agent states.

## Friction

- FRICTION: the task calls the skill v20; SKILL.md's title says v21, testing.md's title v20 and its item 8 v21. Followed the files as they are.
- FRICTION (re-ask and withdrawal form together): people.md and tables.md say an answer no rule takes is asked again by the engine; shapes.md says every waiting leaf also opens a withdrawal form. The engine re-asks only when **no** form of the leaf is open (`event-tables.ts`, `reaskOutcome`), so with both, an unusable answer leaves the leaf stuck. Found by a `cases.json` case that expected `reask` and got `WAIT`. Added explicit send-back events instead.
- FRICTION (`at` timers cannot be proved): `static.mjs` counts an `after` timer's event as the engine's, but not an `at` timer's, so every end behind an `at` is `no route to it walks with the data`. waits.md says "the layers prove the timer's route". Here `complete` and `incomplete` both lie behind three `at` timers. Showed them with scripted runs.
- FRICTION (no path files by hand): testing.md says to write none, but the generator makes no path through a timer, and neither the CLI nor the skill moves the clock. Wrote five paths besides the smoke path, using a past start date and a negative `escalateDaysBefore` so that the escalation does not fire first.
- FRICTION (`expect` in cases.json): testing.md gives `"wait"`; `cases.mjs` compares with `WAIT`. Used `WAIT`.
- FRICTION (DECLINE on a withdrawal form): shapes.md prescribes the form, tables.md wants every decline taken. A rule testing only `status` makes the engine wait on, which is what is wanted; the finding stays and is contested.
- FRICTION (GAP on timer-only leaves): a leaf with only a timer and a `"when": "false"` rule, as waits.md prescribes, is reported as a GAP. Contested.
- FRICTION (date arithmetic): tables.md lists it as a departure, "a computation no CEL expression gives". Integer CEL gives it (day number from year, month, day); only public holidays are out of reach.
- FRICTION (generated paths cannot be taken over): testing.md says to take over or delete a failing generated path. `gen-*.json` files carry no `"generated"` key, and the generator deletes and rewrites all of them on each run, so neither lasts.
- FRICTION (greedy answers): answers are not played strictly in order; each goes to its form as soon as one is open. A generated path meant to withdraw on a leaf's second visit answers the first visit's form instead and is REFUSED (`surface deleted`).
- FRICTION (time): the full `check.sh` spends about 60 s generating and running the `gen-*` paths, then runs them again. No documented option skips it, and `CHECK_GEN=0` needed an approval I did not have.

## Totals

- validate attempts: 2 (plus one inside each `--static` and full check)
- check.sh attempts: 5 that ran (2 `--static`, 2 full, 1 `--mapping`); 1 more refused by the permissions before it started
- wall time: 17:45:52 to 18:01:39, 15 min 47 s
