# LOG

Work folder `<work>`; `$FSM` is `node <repo>/packages/fsm.process/scripts/cli.mjs`. Times are read with `date` at the points marked `*`; the others lie between their neighbours (several actions went out in one batch).

- 17:35:43* start. Read `SKILL.md`, the source, then `chart.md`, `tables.md`, `testing.md`, `agents.md`, `people.md`, `children.md`, `outside.md`, `shapes.md` (not `waits.md`: no wait, deadline or timer), the example, `scripts/check.sh`, `mapping.mjs`, `ask-owner.sh`, the Newsletter and NewsSection charts, `docs/data-scopes.md`, `docs/authoring.md` lines 106–405.
- FRICTION: the task names skill v20, `SKILL.md` titles itself v21, `testing.md` "v20" with v21 items. Followed the files as they are.
- 17:36 wrote `logs/owner-1.md` (two questions), `.gitignore`.
- 17:37:26* `<skill>/scripts/ask-owner.sh <work> logs/owner-1.md`: both answers came back, (a) and (a).
- 17:37–17:40 step 1 and 2: wrote `MAPPING.md`, `processes/CodeReview/{process.json,process.fsm.json}`, `processes/AxisReview/{process.json,process.fsm.json}`.
- 17:40:11* `$FSM validate --strict <work>/processes` → `logs/01-validate.txt`: A3 and E1 on `rounds` for the five agent states without prompts (expected at step 2), and D5 on the composite `SpecSource`.
- FRICTION: `validate` prints its findings on stderr, so `… | tee logs/<nn>.txt` saves an empty file when it fails; neither SKILL nor the task says so. `01-validate.txt` was filled from the terminal's text afterwards.
- `check.sh --mapping <work>` → `logs/02-check-mapping.txt`: `MAPPING.md: ok`.
- FRICTION: `chart.md` says to group a root of more than about eight states by phase and also to ungroup what D5 reports; grouping `FindSpec` and `AskSpec` (2 shared cells, 6 crossing) fails `--strict`. Ungrouped: the root has nine leaves.
- 17:40–17:41 step 4: wrote the five prompts, both `scripted/` folders, copied `scripts/standins.ts` to both `lib/`, wrote `fixtures/` and `processes/cases.json`; updated `MAPPING.md` for the ungrouping.
- `$FSM validate --strict <work>/processes` → `logs/03-validate.txt`: `valid: AxisReview, CodeReview`.
- 17:41:56* `check.sh --static <work>` → `logs/04-check-static.txt`: 6 findings; proof AxisReview 2/3, CodeReview 6/9; the smoke went to `unresolved`.
- FRICTION: the case generator builds no case where a parameter with default `""` is set, or where a required parameter (`repo`) has a value: `NO CASE` on `pointGiven`, `specAxis`, `pinned`, and `SET FAILS … No such key: repo`. `testing.md` offers `_params` and cases; gave both.
- FRICTION: a `write` leaf checking its own file is reported as a `GAP`, with invented file contents, though the leaf writes the file on entry. Made `Aggregate`'s rule `true` (the write fixes the headings, the engine checks the file).
- Fixed one case of mine: an answer in the wrong order is `revise` for an agent state, not `wait`. (FRICTION: `testing.md` names only the event, `wait` and `reask` as `expect`.) Removed a stand-in row that could never play.
- 17:42:44* `check.sh <work>` → `logs/05-check.txt`: validate, build, routes, cases, dataflow ok; proof CodeReview 8/9; 7 paths PASS.
- FRICTION: the generated paths wrote rows of their own into `processes/*/scripted/standins.json` (`"when": { "path": "^(gen-…)$" }`, placeholder outputs such as `"x"`), and reformatted both files. No reference file says that the check edits the library. Kept the rows, since the generated paths need them.
- FRICTION: `_params` and cases without `fixedPoint` made every `CheckTracker` case carry the placeholder `fixedPoint: "x"`, so `cancelled` had "no route that walks with the data". Added a `CheckTracker` case with `fixedPoint: ""`.
- FRICTION: the generators reach `reviewed` only by the shortest route: both `AskSpec` loops were generated to `axisLost` ("no child end makes its join take axesReported"). Wrote `paths/no-spec.json` and `paths/spec-named.json`, adapted from `gen-axisLost-3` and `gen-axisLost-2`, against "write no path files from scratch".
- Wrote `paths/real-coupons.json` (the main chain through the repository and the tracker, the fixed point asked).
- `check.sh <work>` → `logs/06-check.txt`: validate, build, routes, cases, dataflow ok; proof 3/3 and 9/9; 10 paths PASS.
- 17:44:09* `check.sh <work> scripted real-coupons` → `logs/07-check-dry-real.txt`: PASS (`reviewed`).
- FRICTION: the shared generator's static pass (`logs/check/shared-static.txt`) ignores a case's `outputs` and reports three `RULE CASE FAILS`; the skill's own layer takes the same cases. Contested in `RESULT.md`.
- Read `agent.StandardsReview.1.json` and `agent.SpecReview.1.json` of the run `spec-named`: neither reviewer is shown the other's material.
- 17:44 `check.sh <work> claude real-coupons`, in the background → `logs/08-check-claude.txt`: PASS (`reviewed`), first try, about 45 s; finished before 17:45:03*. Read `review.md`, the reports and the agents' outputs; `spec.md` is identical to the fake's issue 12.
- 17:45:35* wrote `RESULT.md`; checked the `revise` loops against the traces. No background command left running.
- FRICTION: `outside.md` asks to run the fake's own tests in a copy; the session's permissions do not allow running them. Not done.

## Totals

- validate attempts: 2 (the first fails as step 2 expects, the second is valid)
- check.sh attempts: 6 (`--mapping` 1, `--static` 1, full 2, scripted `real-coupons` 1, claude `real-coupons` 1)
- wall time: 17:35:43 to 17:45:42, 9 min 59 s
