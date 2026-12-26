# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 17:22:04 | read the skill, every reference file and the source | `cat` | all branches apply: people, agents, tables, children, outside, waits, shapes |
| 17:26:02 | read the engine's table compiler for two points | `sed event-tables.ts` | an agent leaf may not `write`; a rule may not read `shared` by a computed path |

FRICTION: `tables.md` does not say that an agent leaf may not declare a `write`; found in `event-tables.ts`. A code leaf before it writes what it reads.
FRICTION: `children.md`'s "order between children" (a wait on a shared fact named by the item) needs trigger code: a table rule may read `shared` only by a literal path. The parent spawns layer after layer instead.
| 17:31:18 | drew the four charts (Followup, Lane, Gate, Release) | `validate --strict` by hand (1) | only A3, P6 and their E1 echoes: no prompt, no stand-in row yet |
| 17:33:21 | prompts, stand-in rows and fixtures written | `validate --strict` by hand (2) | only A2: an agent leaf must not declare what its rules set |
| 17:33:27 | first static check | `check.sh --static` (1) | 6 errors: NO CASE on rules over lists of objects, one unguarded shared read |
| 17:34:46 | cases.json with 62 hand cases, shared reads guarded, unset defaults read with `has()` | `check.sh --static` (2) | `static: ok`, 43 warnings |
| 17:35:11 | trial run in a copy with the layers on (1) | `check.sh` | stopped at the layers: GAP and SET FAILS on generated data |
| 17:35:25 | trial run, `CHECK_LAYERS=0` (2) | `check.sh` | 8 PASS, `plain` AMBIGUOUS |
| 17:36:24 | a stopped lane no longer goes back through `Next`; findings listed only once merged; issues filed listed once | `check.sh --static` (3, 4), trial (3) | ok; `gate-verdicts` failed on a text the report no longer repeats: path corrected |
| 17:36:42 | tried the path generator in a copy | `check.sh --static --paths`, `validate --strict` by hand (3) | 1 generated and failing on the generator's `_system` export, 18 not generated |
| 17:37:58 | MAPPING.md written, a case for `VersionPr` | `check.sh --mapping`, `--static` (5), trial (4) | ok, ok, 8 PASS |
| 17:38:45 | RESULT.md with the sequence; last check | `cli sequence`, `check.sh --static` (6) | static: ok, 38 warnings |

FRICTION: the default `check.sh` stops on GAP and SET FAILS that `--static` only warns about, so trial paths need `CHECK_LAYERS=0` when rules read lists of objects.
FRICTION: a process with a shared prompt `_system.md` breaks the path generator (its run copy exports a stand-in `_system`); left as is, noted in RESULT.md.
FRICTION: the skill asks to declare what a rule sets as an output "except on an agent state", which only the A2 warnings made clear for tables.
FRICTION: the repository also holds earlier runs of this scenario and its expectations file; neither was opened.

Totals: validate by hand 3; static checks 6 (and 1 with --paths in a copy); trial runs 4; mapping lint 2; wall time about 16 minutes.

## Second turn (review, 4 findings)

| time | what | command | result |
| --- | --- | --- | --- |
| 17:40:49 | read the check's summary and the findings | `cat` | no refusal; all four findings agreed with |
| 17:42:12 | `Hold` returns `openPr`, `Share` keeps every pass's record, `Prepare` has `add_repo`; path `open-pull-request` | `check.sh --static` (7), trial (5) | E1: a newline inside a CEL string |
| 17:42:31 | the string escaped | `check.sh --static` (8), trial (6) | static: ok, 36 warnings; 9 PASS |
| 17:44:43 | fakes of GitHub, CI and npm over bare origins, with `setup.sh` | `sh setup.sh` in a copy | 12 origins built |
| 17:45:24 | the fakes driven by hand through the chain and each failure case, ten copies side by side | `.scratch/fake-test.sh` | 75 checks ok |
| 17:45:34 | the seed against the `Collect` stand-in rows; each repository's tests on `main` | `.scratch/seed-check.mjs` | 7 rows match, 11 repositories pass |
| 17:46:12 | MAPPING.md and RESULT.md updated; last check | `check.sh --mapping`, `--static` (9), trial (7), `cli sequence` | ok; static: ok, 36 warnings; 9 PASS |

Rewriting `scripted/standins.json` dropped the rows the shell's path generator had added for `paths/gen-checkFailed.json`; the shell writes both again.

Totals, both turns: validate by hand 3; static checks 9 (and 1 with --paths in a copy); trial runs 7; mapping lint 3; wall time about 22 minutes.
