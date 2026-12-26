# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 16:00:20 | read the skill, its references, the example, authoring.md, data-scopes.md, the table examples | cat | the source is an agent skill with modes, forms, an outside tracker: every branch file but children applies |
| 16:06:49 | step 1-2: design settled, no question for the owner | - | every open point is settled by the source or ordinary practice (RESULT.md, Decisions) |
| 16:06:51 | chart and manifest written, first validate | `$FSM validate --strict processes` | prompts missing (expected), 4 D2 warnings |
| 16:07 | prompts written, validate 2 | same | 4 D2 warnings: shared files declared too high |
| 16:08:22 | stand-ins, shared files moved to root outputs, validate 3, layers 1 | `check.sh --routes --cases --paths-needed .` | valid; routes ok; cases 8 findings |
| 16:09:04 | processes/cases.json written, validate 4, layers 2 | same | 1 finding: Gate's flag for an unknown state |
| 16:09:47 | Gate made to ask by default, validate 5, layers 3; fakes written and tried by hand | same; `gh` by hand | routes ok, cases ok; the fake answers as expected |
| 16:10:18 | trial 1 in a scratch copy: the generated smoke path and 9 others | `check.sh .scratch/trial` | 9 PASS, smoke NOT ENDED (its route did not match the run) |
| 16:11 | overrides go straight to Confirm, flag variable dropped, decisions reordered; validate 6, layers 4 | same | valid; ok; smoke route now a real one |
| 16:11:26 | trial 2, 16 paths | `check.sh .scratch/trial` | 16 PASS |
| 16:12:15 | MAPPING.md written; read the prompt and the forms of trial 2 | `check.sh --mapping .` | ok; found a stale send-back reason shown by Direct |
| 16:12:52 | forms show only the reasons meant for them; validate 7, layers 5 (in trial 3), trial 3 with a path forcing the case | same | 17 PASS |
| 16:13:32 | last validate, layers 6, mapping lint, sequence | same | valid; routes ok; cases ok; MAPPING.md ok |

FRICTION: a file input marked `"required": false` is not counted as a read by `scopes.ts`, so D2 calls a shared optional file misplaced. Declared those files as optional outputs of the root instead of cells.
FRICTION: the engine adds the last send-back reason to any form opened again, whoever it was for (an agent's check message reaches the maintainer). `tables.md` does not say so. Each such form tests `state.reason` for its own fixed text.
FRICTION: the generated smoke path takes a covering route without the values agents return, so a decision on them ends on its last rule. The order of rules in Start, Outcome and Interpret was chosen so that the route is one a run can take; their meaning is unchanged.
FRICTION: `cases.mjs` evaluates a stand-in row without the state's earlier variables, so a `set` reading one reports SET FAILS. The unmatched text of ReadItem names no number for that reason.
FRICTION: layer 2 cannot fill an object parameter (`labels`); its value is in `cases.json` `_params`.

Totals: validate by hand 8; layer runs 6; scratch path runs 3; wall time from 16:00:20 to 16:13:32.

## Turn 2: review, round 1

| time | what | command | result |
| --- | --- | --- | --- |
| 16:15:15 | read the check summary and the two findings | cat | both agreed with; the FLOW advice is about routes no run takes |
| 16:15:38 | Apply accepts an unchanged item, Direct keeps the guidance; validate 9, layers 7, trial 4 | `$FSM validate --strict processes`, `check.sh --routes --cases .`, `check.sh .scratch/trial` | valid; 3 case findings: guidance unset on a route no run takes; the trial stopped there |
| 16:16:02 | that read guarded; validate 10, layers 8, mapping lint, sequence, trial 5 with 3 new paths | same | valid; routes ok; cases ok; MAPPING.md ok; 20 PASS |
| 16:16:16 | RESULT.md, MAPPING.md updated | - | done |

Totals, both turns: validate by hand 10; layer runs 8; scratch path runs 5; wall time 16:00:20 to 16:13 and 16:15:15 to 16:16:16.

## Turn 3: review, round 2

| time | what | command | result |
| --- | --- | --- | --- |
| 16:18:51 | read the check summary and the finding | cat | agreed with; `Apply` has the same trap in its send-back |
| 16:19:15 | OpenTriage clears a settled conflict, both effect states may finish what is missing; item #48 in the fake and the stand-ins; validate 11, layers 9, mapping lint, sequence, trial 6 | `$FSM validate --strict processes`, `check.sh --routes --cases .`, `check.sh .scratch/trial` | valid; routes ok; cases ok; MAPPING.md ok; 21 PASS |
| 16:19:28 | RESULT.md, MAPPING.md updated | - | done |

FRICTION: outside.md lets a state whose work is the effect only correct its record when sent back. For labels and closing, which can be repeated, that ends a run on a trifle, so they may be finished; the comment keeps the rule.

Totals, all turns: validate by hand 11; layer runs 9; scratch path runs 6; wall time of this turn 16:18:51 to 16:19:28.
