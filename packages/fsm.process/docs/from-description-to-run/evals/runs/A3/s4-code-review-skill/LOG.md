# LOG: A3, s4-code-review-skill

Start 18:39:56.

| time | action | command | result |
| --- | --- | --- | --- |
| 18:39:56 | read SKILL.md, the source, every reference file, `example/`, `check.sh`, `mapping.mjs`, `static.mjs` | Read, `cat` | SKILL.md is titled v22; the task says v20 |
| 18:40:15 | read the Newsletter example, `authoring.md` (events tables, hierarchies), `data-scopes.md` | `cat`, `sed -n` | done |
| 18:43 | steps 1 to 3: MAPPING.md, both manifests, both charts | Write | written |
| 18:43:53 | validate 1 (no prompts yet) | `cli.mjs validate --strict` → `logs/01-validate.txt` | the expected A3 and E1 on `rounds`, and one D5 on the composite `IdentifySpec` |
| 18:43:55 | mapping lint | `check.sh --mapping` → `logs/02-mapping.txt` | `MAPPING.md: ok` |
| 18:45:36 | flattened `IdentifySpec` (chart.md says to on D5); step 4: prompts, stand-ins, `cases.json`, `fixtures/` | Edit, Write | written |
| 18:45:50 | validate 2 | `cli.mjs validate --strict` → `logs/03-validate.txt` | `valid: AxisReview, CodeReview`, no warnings |
| 18:45:51 | check 1 | `check.sh <work>` → `logs/04-check.txt` | layers: `Aggregate` NO CASE; 1 PASS, 3 FAIL, 1 NOT ENDED; about 6 min, 5 of them one path without `repo` waiting for its limit |
| 18:52:20 | read `static.mjs`, `cases.mjs`, `shared/smoke.mjs` to see how parameters are chosen | `sed -n`, Grep | rules must read `params.x`, and a hand path gives the other start values |
| 18:52:49 | `CheckStart` reads `params`; `Aggregate` case added; `paths/real-shop.json` written | Edit, Write | written |
| 18:52:49 | check with `CHECK_LIMIT=60` in front | (refused: outside the session's permissions) | not run; ran it plain instead |
| 18:53:00 | check 2 | `check.sh <work>` → `logs/05-check.txt` | layers ok, 9/9 and 3/3 ends proved; 9 PASS, `walk-unconfigured` FAIL |
| 18:54:00 | took over `walk-unconfigured`, added `paths/user-asked.json`; check 3 | `check.sh <work>` → `logs/06-check.txt` | 10 PASS; `walk-unconfigured` was overwritten and FAILs again |
| 18:54:25 | check 4, dry run of the real path | `check.sh <work> scripted real-shop` → `logs/07-dry-real.txt` | PASS (reported) |
| 18:54:40 | check 5, real agent, detached | `check.sh <work> claude real-shop` → `logs/08-claude-real.txt` | see below |
| 18:55 | own path for `unconfigured` | Write `paths/user-unconfigured.json` | written |
| 18:55:30 | real run 1 ended; read `review.md`, the tracker's log and both reviewers' job files | `cat`, `grep` | PASS (reported); each reviewer saw only its own sources |
| 18:56:00 | check 6 | `check.sh <work>` → `logs/09-check.txt` | 11 PASS; `walk-unconfigured` FAIL (contested) |
| 18:56:44 | RESULT.md written; the `specText` warning found right, `specFound` made stricter, a case added | Write, Edit | fixed |
| 18:57:00 | check 7 | `check.sh <work>` → `logs/10-check.txt` | 11 PASS; `walk-unconfigured` FAIL (contested) |
| 18:57:30 | check 8, real agent again on the fixed chart | `check.sh <work> claude real-shop` → `logs/11-claude-real.txt` | PASS (reported) |
| 18:58:17 | RESULT.md and LOG.md finished | Edit | done |

Times with `date` output behind them: 18:39:56, 18:40:15, 18:43:53, 18:45:36, 18:52:10, 18:52:49, 18:53:27, 18:54:30, 18:55:03, 18:55:30, 18:56:17, 18:56:44, 18:58:17. The others are estimates between them: several entries were written together, not one by one.

FRICTION: the shared checker's `READ BEFORE WRITE` prints the same warning whether or not the rule leading to the reader requires the value. Four of the five were noise, one was a real gap, and nothing tells them apart.

FRICTION: a required start parameter with no default (`repo`) is left out of a generated path when no other path gives it (`gen-unconfigured`): the CLI refuses the run ("parameters.repo is required"), and check.sh does not see the refusal: it waits the whole 300 s and reports "no end". Worked around by writing the real path first, whose parameters the generator then borrows. testing.md does not say it borrows them, nor that only parameters read as `params.x` in a `when` are varied.

FRICTION: testing.md says to take a failing generated path over by deleting `"generated"`. For `walk-<end>.json` this does nothing: static.mjs writes it again, over the edited file, because only the smoke path and `gen-*` count as covering an end (`gen-*` files are deleted on each run too). The end `unconfigured` needs `trackerDoc` absent, and the generator replaces an absent value by a placeholder text, so `walk-unconfigured` can never pass. Kept my version as `paths/user-unconfigured.json` and contested the generated one.

FRICTION: testing.md names the expectations `"wait"` and `"reask"`; the scripts want `"WAIT"`, and `"revise"` for an agent state. It also says an agent's outputs go in `"outputs"` or `"vars"`, but the shared checker ignores `"outputs"` (CASE FAILS). Used `"vars"`.

FRICTION: a check rewrites the hand-written `scripted/standins.json` files (rows gated to `gen-*` paths, the file reformatted). testing.md does not say so.

FRICTION: outside.md asks to run each check of the fake by itself first; the session may only run `check.sh`, so the fake repositories were tried only through it.

FRICTION: the task names skill v20, SKILL.md and testing.md say v22, `check.sh`'s comments and the example's smoke path say v20. Followed the files as they are.

FRICTION: chart.md asks to group a root of more than about eight states by phase, while D5 refuses a group sharing little; the only candidate pair (`FindSpec`, `AskSpec`) was refused. Kept nine flat states, as chart.md allows, and said so in MAPPING.md.

FRICTION: tables.md says every state declares its reads as `inputs`, children.md says a spawning state must not declare material one child must not see. `ReviewAxes` therefore reads `specRef`, `specText`, `standards` in its spawn without declaring them.

## Totals

- validate attempts: 2 run on their own (each `check.sh` run validates again)
- check.sh attempts: 9 (1 `--mapping`, 5 full, 1 scripted dry run of the real path, 2 with the real agent), and 1 refused by the session's permissions
- wall time: 18:39:56 to 18:59, about 19 minutes
