# LOG

Times are when the command ran, or when the step that wrote the file started.

| time | what | command | result |
| --- | --- | --- | --- |
| 16:30:06 | read the source, the skill, its references, the engine's docs | `cat` | every branch file read |
| 16:33:59 | wrote both charts and manifests; first validate | `validate --strict processes` | the missing prompts and stand-ins, as expected; D2 on `spec.md`; D5 on a composite `FixedPoint` |
| 16:34 | dissolved `FixedPoint` (one shared cell, four crossing); wrote prompts and fixtures; built the fake once | `sh setup.sh` in a copy | four commits, a non-empty diff from `main` |
| 16:35:05 | wrote the stand-ins; second validate | `validate --strict processes` | one warning left: D2 on `spec.md` |
| 16:35 | layers | `check.sh --routes --cases --paths-needed .` | `routes: ok`; 9 case findings |
| 16:35:51 | wrote `processes/cases.json`; `Reviews` tests `"spec.md" in files`; its `checkFailed` covers every child end but `reviewed` | `validate --strict`, `check.sh --routes --cases .` | valid, no warning; 2 case findings |
| 16:36:01 | two more cases | `check.sh --routes --cases .` | `routes: ok`, `cases: ok` |
| 16:36 | six scripted paths in a throwaway copy | `check.sh .scratch/try` | six PASS |
| 16:36 | wrote `MAPPING.md` | `check.sh --mapping .` | `MAPPING.md: ok` |
| 16:37 | a wrong-once stand-in in a second copy | `check.sh .scratch/try2` | sent back once, then accepted; two PASS |
| 16:37:05 | last pass | `validate --strict`, `check.sh --routes --cases --paths-needed .`, `sequence`, `check.sh --mapping .` | valid; both layers ok; mapping ok |
| 16:37:42 | removed the throwaway copies and checked the folder as left | `check.sh --routes --cases .`, `validate --strict` | both ok; valid |

FRICTION: `reference/tables.md` writes "`spawn` … (and `spawns`)" as if a leaf could start two kinds of children, and `reference/children.md` advises one process per kind; a table's `spawn` takes one process. Used one child process routed by a parameter.

FRICTION: the scope analysis counts neither a file read only in a `spawn`'s `parameters` nor an input file marked `"required": false`, so D2 called a file crossing two states unshared. Read it in `forEach` too, where it guards the spawn.

FRICTION: `cases.mjs` plays a stand-in row with the parameters and the row alone, so a `set` reading a variable an earlier state wrote reports `SET FAILS`. Gave `point` under `_params` in `cases.json`.

FRICTION: parameters given in `_params` are never absent in the first leaf's cases, so its "absent" branch reports `NO CASE`. Added hand cases with a blank tracker and the other axis.

FRICTION: step 3's mapping lint and the skill's `RESULT.md` contents assume path files; the shell writes none. `MAPPING.md` names no path.

FRICTION: the repository holds this scenario's `expectations.md` and earlier runs of it. A listing and a search showed their names; none was opened.

Totals: 5 validate runs by hand; 5 layer runs; 2 mapping runs; 2 full check runs, both on throwaway copies. Wall time: about 8 minutes.
