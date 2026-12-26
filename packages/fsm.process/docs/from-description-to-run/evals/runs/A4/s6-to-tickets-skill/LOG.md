# LOG: A4, s6-to-tickets-skill

Paths: `<skill>` = `packages/fsm.process/docs/from-description-to-run/alternatives/A-skill/skill`; `<work>` = this folder; `$FSM` = `node <repo>/packages/fsm.process/scripts/cli.mjs`.
Honesty note: the entries up to 21:40 were written together at 21:41, from the `date` calls made as the work went; a time marked `~` lies between two of those calls.

- 21:28:06 start. Read `SKILL.md`, the source.
  - FRICTION: the task says skill v20, but `SKILL.md` and `testing.md` say v23 (`check.sh`'s header, v20/v21/v23). I followed the folder as it is.
- ~21:28 Read `reference/chart.md`, `tables.md`, `testing.md` (every session), `people.md`, `agents.md`, `outside.md`, `shapes.md`, `children.md` (kinds of stage present); not `waits.md` (no wait). Read `example/`, `scripts/check.sh`, `standins.ts`, `mapping.mjs`, `docs/authoring.md` (events tables, hierarchies), `docs/data-scopes.md`, the Newsletter example.
- ~21:30 Wrote `logs/owner-1.md`; `<skill>/scripts/ask-owner.sh <work> logs/owner-1.md`: three answers (unreadable reference: ask the user; partial publish: stop and report; user walks away: `cancelled`).
- 21:30:15 Designed the chart. Wrote `MAPPING.md`, `processes/ToTickets`, `processes/TicketFile`.
  - FRICTION: the order of steps. Step 1 says when to ask the owner only in a general section; the answer added a state (`AskSource`), so asking before drawing the chart is what pays. The skill does not say so.
- 21:33:14 validate 1: `$FSM validate --strict <work>/processes` → 4 A3, 4 E1 on `rounds` (expected before prompts), 2 warnings D2 (`logs/01-validate.txt`).
- ~21:34 Wrote the four prompts, `scripted/index.ts`, `standins.json`; copied `lib/standins.ts`.
- 21:34:23 validate 2 → still 2 warnings D2 (`logs/02-validate.txt`); `check.sh --mapping <work>` → `MAPPING.md: ok` (`logs/03-mapping.txt`).
  - FRICTION: D2 said `reference.md` and `codebase.md` are used only by `Context`, though `Draft`, in `Breakdown`, lists both as inputs. Cause: `src/definitions/scopes.ts:454-459` counts a leaf's `"required": false` input for variables but not for files, so an optional file read across composites is invisible (also to `cli scopes` and the sequence diagram: `Draft` shows no read of them). `chart.md` says to declare such a cell at the common parent. Worked around: removed the two root cells; `Context`'s `outputs` declare the files.
- ~21:35 Wrote `fixtures/` (a fake `gh`, a tracker document, a spec, the `shop` codebase, `setup.sh`), `processes/cases.json`.
  - FRICTION: `outside.md` asks to run each check the fake offers (the `shop` test suite) and the fake CLI itself; this session may run neither `node <file>` nor `sh`. Only the real run exercises the fake `gh`; the `shop` tests were never run.
- ~21:36 validate 3 → `valid: TicketFile, ToTickets` (`logs/04-validate.txt`).
- 21:36:42 check 1: `check.sh <work>` → 3 findings (NO CASE `explorationNeeded`, `toIssues`; GAP `WriteTicketFiles`), proof 4/7, 9 generated paths PASS, smoke NOT ENDED (`logs/05-check.txt`).
  - FRICTION: the generated smoke path took the route `FindSource:inContext` with no `plan` in its `params`, although `plan` defaults to "": the run asked for a source, with no answer for it. The generator walks with a case's value of a defaulted parameter and does not write that value to the path. Took the smoke path over, on the main chain.
  - FRICTION: a rule on parameters only (`ChooseTracker`, `CheckExplored`) gets NO CASE until `cases.json` gives the parameter's value; `testing.md` mentions this only for rules reading several inputs together. Added cases.
  - The GAP: the join tested `c.end == "written"`, the child's only end; the rule now waits for `status == "done"` (a failed child is `childFailed`).
  - Seen in the run: the terminal form card does not show a field's `description`, so the quiz's three questions were invisible there. Put them in the message as well.
    FRICTION: `people.md` does not say that a field's `description` may not be shown.
- 21:38:21 check 2: `check.sh <work>` → routes, cases, dataflow ok; proof 5/7; 14 paths PASS, smoke `published` (`logs/06-check.txt`).
- 21:40:12 Added a `CheckSetup` case for the local tracker and `paths/own-new-reference.json`. Check 3: `check.sh <work>` → 16 paths PASS, proof still 5/7 (`logs/07-check.txt`).
  - FRICTION: `proof.md` says no route to `published` walks with the data ("else the end is unreachable with real data"), while nine runs of the same check end there. A case for every step on that route did not help, and `testing.md` gives no way to see which data the walk used. Contested in `RESULT.md`.
- ~21:40 check 4: `check.sh <work> scripted real-issue` → PASS (`logs/08-check-real-dry.txt`). Added the `fixtures/` checks; check 5, the same → FAIL only on them, as `agents.md` says it must (`logs/09-check-real-dry.txt`).
- 21:40:32 check 6: `check.sh <work> claude real-issue`, in the background → `PASS real-issue (published)`, five agent calls, seen done at 21:42:59 (`logs/10-check-real-claude.txt`).
  - Read the fake tracker's state and log, `reference.md`, `codebase.md` and both quiz forms: they meet the outcomes.
  - The agent found that the fake shop's `npm test` fails on Node 22 (see the FRICTION on running the fake's checks). Left as it was, recorded in `RESULT.md`.
- 21:43:31 Wrote `RESULT.md`; corrected this log. No background command is left running.

## Totals

- validate attempts: 3 (by hand; `check.sh` validates again on each run)
- check.sh attempts: 6 (3 full, 2 scripted dry runs of `real-issue`, 1 with claude), plus 1 `--mapping`
- owner: 1 call, 3 questions
- wall time: 21:28:06 to about 21:44, 16 minutes
