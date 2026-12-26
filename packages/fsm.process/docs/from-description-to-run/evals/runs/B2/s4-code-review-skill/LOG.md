# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 17:47:40 | read the source, the skill and its references | - | no owner question: the source settles every route |
| 17:51:25 | drew both charts, validated by hand (1) | `validate --strict` | only P6, A3, E1 (no prompts, no stand-ins yet) and D2 on `spec.md` |
| 17:52:49 | wrote prompts, fixtures, stand-ins, `MAPPING.md`; check 1 | `check.sh --mapping`, `--static --witness` | mapping ok; 1 error (D2), 13 warnings |
| 17:53:27 | the spec's text carried in `spec`, `commits` set by the rule, `processes/cases.json`; check 2 | `check.sh --static` | ok, 4 warnings |
| 17:53:42 | trial paths in a copy | `check.sh <copy>` | stopped before the paths: the 4 warnings count as findings there |
| 17:54:51 | generated paths in a copy without `paths/` | `check.sh --static --smoke --paths <copy>` | 0 of 3 pass, smoke not generated: no start parameters, so the required `repo` was missing |
| ~17:55 | rules of `PinDiff` guarded on `pin`, `Aggregate`'s rule `true`; check 3, trials and generator in parallel | the same three | ok, 0 warnings; 4 of 4 trials, 5 of 5 generated pass |
| 17:55:56 | trials for the ends the generator leaves out, `failed` row; check 4, trials, smoke and generator in parallel | the same three | ok, 0 warnings; 7 of 7 trials, smoke, 5 of 5 generated pass |
| 17:56:25 | wrote `RESULT.md` | `fsm sequence` | done |

- FRICTION: `tables.md` says "`spawn` (and `spawns`)" but not that a leaf spawns one process only: two reviewers of different kinds became one child process keyed by `axis`.
- FRICTION: a file read in a spawn's `parameters` is not counted as a read by the scope analysis (`scopes.ts` merges variables, parameters and shared paths, not files), so D2 calls the cell unused: the text goes in a variable instead.
- FRICTION: `cases.mjs` evaluates stand-in rows without the inputs their `when` names, so a rule whose `set` reads an input reports `SET FAILS`: the rules test that input too.
- FRICTION: the generator takes start parameters only from a hand path in `paths/`; without one, a required parameter with no default is left out and the run is refused at its start, reported as "no end within 30s".
- FRICTION: with those parameters given, it does not leave optional ones out, so `unconfigured`, `cancelled` and the fixed-point form are "not generated": trial paths cover them.

Totals: 1 validate by hand; 5 static checks of the work folder (the last after this report); in scratch copies 3 path checks and 3 generator checks; wall time about 9 minutes.
