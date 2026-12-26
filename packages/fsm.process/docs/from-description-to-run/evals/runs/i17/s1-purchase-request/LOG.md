# LOG: eval i17 s1-purchase-request

Work folder: `packages/fsm.process/docs/from-description-to-run/evals/runs/i17/s1-purchase-request` (`<work>`). `FSM=node packages/fsm.process/scripts/cli.mjs`, `S=.claude/skills/fsm-process-from-description`.

| time | action | command | result |
| --- | --- | --- | --- |
| 01:33:00 | start; install | `pnpm install` | done in 13.2s (2 bin warnings in apps/fsm-process-vscode, unrelated) |
| 01:33:00 | read skill | `cat $S/SKILL.md` | branches: people only (no agent, child, outside, wait, shape) |
| 01:33:10 | read source and references | `cat source.md reference/{chart,code,testing,people}.md example/MAPPING.md example/processes/Talk/*` | Talk is the closest model (send-back, length decision, committee) |
| 01:33:30 | read check.sh | `sed -n 1,80p $S/scripts/check.sh` | usage understood |
| 01:33:56 | create work folder, `.gitignore` | `mkdir -p …; echo .home/ > .gitignore` | ok |
| 01:34:12 | step 1: MAPPING.md | write `MAPPING.md` | stages, otherwise/ends/loops, cast, goals |
| 01:34:33 | step 2: chart + validate | `$FSM validate processes` → `logs/01-validate.txt` | only P1 (6 leaves without trigger): step 2 done |
| 01:34:37 | step 3: mapping lint | `$S/scripts/check.sh --mapping <work>` → `logs/02-mapping.txt` | 12 lines "no path file paths/…json" |
| 01:34:56 | step 4: triggers, handlers + validate | `$FSM validate processes` → `logs/03-validate.txt` | `valid: PurchaseRequest`, no warnings |
| 01:35:37 | step 5: 8 paths + check | `$S/scripts/check.sh <work>` → `logs/04-check.txt` | 8/8 PASS, no AMBIGUOUS, no MAPPING line |
| 01:35:42 | mapping lint again | `$S/scripts/check.sh --mapping <work>` → `logs/05-mapping.txt` | `MAPPING.md: ok` |
| 01:35:50 | remove an empty `"files": {}` from `orderer-declines.json`; recheck | `$S/scripts/check.sh <work>` → `logs/06-check.txt` | 8/8 PASS |
| 01:36:10 | step 5b | none | no agent states: noted in RESULT.md |
| 01:36:17 | step 6: RESULT.md | write `RESULT.md` | done |
| 01:36:40 | commit, push | `git add <work>; git commit; git push` | see final reply |

## FRICTION

- FRICTION: Step 3's "done when" requires `check.sh --mapping` to print `MAPPING.md: ok`, but the lint also checks that every MAPPING row naming a path has its path file, and testing.md/people.md ask rows to name paths ("path `chair-declines`, its `route`") while paths are written only in step 5. So step 3 cannot be done as ordered. Did instead: accepted the "no path file" lines at step 3 (no key problems), wrote the paths in step 5, reran the lint (`MAPPING.md: ok`).
- FRICTION: The skill is silent on how the requester's decline maps onto a source with only "ordered" and "rejected" ends. people.md says "else to the source's non-success end … even when that end names an act nobody did", so a withdrawn request ends `rejected` with `status: withdrawn`, which reads oddly ("rejected" while nobody rejected). Followed the rule; recorded in RESULT.md. Same for the orderer's decline after approval (`cancelled`).
- FRICTION: chart.md says several causes of one end "share it", so the event name must be the same in every leaf (`rejected`), including a leaf where the fact is "the requester declined the form", while the Talk example names that event `decline`. The skill doesn't say whether the shared end event should be named after the source's end ("rejected") or the act ("decline"). Chose `rejected` (the source's word for the end) and gave each leaf's description its own fact.
- FRICTION (minor): "Read before writing rows each file whose kind of stage it has": "whoever orders" sounds like people.md's "whoever answered earlier" but isn't the same thing (it's just an unnamed actor). Did instead: treated it as an assumed role `orderer`, not an answeredBy addressee.
- FRICTION (minor): The check counts aren't named in a way that can be compared: check.sh runs `validate` itself, so "number of validate runs" is unclear. Did instead: reported both counts (by hand, and inside check.sh).

## Totals

- validate attempts: 2 by hand (`logs/01`, `logs/03`); plus 2 inside check.sh.
- check.sh attempts: 2 full runs (both 8/8 PASS), plus 2 `--mapping` runs.
- wall time: 01:33:00 → 01:36:40, about 4 minutes.
