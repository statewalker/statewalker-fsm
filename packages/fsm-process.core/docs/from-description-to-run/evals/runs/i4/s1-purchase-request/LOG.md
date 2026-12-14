# LOG — eval i4, s1-purchase-request

Work: `packages/fsm-process.core/docs/from-description-to-run/evals/runs/i4/s1-purchase-request` (`<work>`). `FSM="node packages/fsm-process.core/scripts/cli.mjs"`, `CHECK=.claude/skills/fsm-process-from-description/scripts/check.sh`.

| time | action | command | result |
| --- | --- | --- | --- |
| 23:27:02 | Start; install deps | `pnpm install` | done in 3.3s; 2 WARN about missing `dist/node/bin.js` bins in apps (not used) |
| 23:27:02 | Read the skill | `cat SKILL.md` | 6 steps + 6 engine rules |
| 23:27:10 | Read the source and the four references + check.sh | `cat reference/*.md scripts/check.sh`, `source.md` | source: 5 steps, ends ordered / rejected |
| 23:27:20 | Read the Expense example (forms) | `cat examples/processes/Expense/...` | form trigger/handler shape confirmed |
| 23:27:34 | Created work folder, `.gitignore` (`.home/`) | `mkdir -p …; echo .home/ > .gitignore` | ok |
| 23:27:50 | Step 1+3: wrote `MAPPING.md` (stages, ends, loops, resources, goals, decisions) | Write | 6 source rows + 2 engine rows, 3 ends, 2 loops |
| 23:28:05 | Step 2: wrote `process.json`, `process.fsm.json` | `$FSM validate processes` → `logs/01-validate.txt` | exit 1, only 6× P1 (no trigger) — as step 2 expects |
| 23:28:26 | Step 4: wrote `triggers/purchase.ts`, `handlers/main/purchase.ts` | `$FSM validate processes` → `logs/02-validate.txt` | `valid: Purchase`, no warnings |
| 23:28:40 | Handler: repeat the "no question" reason to the manager only | sed on handler | ok |
| 23:28:48 | Step 5: wrote 12 path files | heredocs; JSON parse check | 12 valid JSON |
| 23:29:07 | Ran all paths | `$CHECK <work>` → `logs/03-check.txt` | 12 PASS, 1 AMBIGUOUS (manager-reject vs sendback-unchanged-twice) |
| 23:29:25 | Added `visits` + `!Manager:sendBack` to manager-reject | `$CHECK <work>` → `logs/04-check.txt` | 12 PASS, no AMBIGUOUS |
| 23:29:35 | Verified form messages (question reaches the requester; unusable reason reaches the manager) | `grep logs/check/sendback-*.txt` | messages as intended |
| 23:29:45 | Read `trace.mjs` route check: `!State:event` is never evaluated | `sed -n 70,110p trace.mjs` | vacuous check found (FRICTION 4) |
| 23:30:00 | Removed the vacuous step; rerun | `$CHECK <work>` → `logs/05-check.txt` | 12 PASS, no AMBIGUOUS |
| 23:30:00 | Step 5b | — | skipped: no agent states |
| 23:30:09 | Step 6: wrote `RESULT.md` | Write | ok |
| 23:30:30 | Commit + push | `git add <work>; git commit; git push` | see below |

## FRICTION

1. FRICTION: `reference/chart.md`'s worked example *is* this process (`Purchase` with `Request`, `Approval/{Manager, Route, Finance, Approved}`, `Order`, amount > 1000 → finance), and code.md/testing.md reuse it (`Manager` sendBack trigger, `Route` trigger, a Purchase path file). For this scenario the skill hands over the answer's shape; the eval measures copying more than modelling. Did instead: followed the source, and added what the example lacks (declines → `cancelled`, `unusable` send-back without a question, boundary 1000).
2. FRICTION: SKILL.md's path-file line lists checks `route?, visits?, children?, files?`, but testing.md (and `trace.mjs`) also support `vars`. Did instead: used `vars` per testing.md (needed to tell `small-ordered` and `boundary-1000` apart).
3. FRICTION: testing.md documents negation only for a state (`"!Finance"`, `"!root.2/Review:fix"` — the latter suggests `!State:event` works). In `trace.mjs` a negated step compares the whole `State:event` text to a state name, so `"!Manager:sendBack"` never fails: a silently vacuous check (check 04 passed with it). Did instead: removed it and relied on `visits` to separate the paths (check 05).
4. FRICTION: code.md says `ctx.previousReason` is set by a trigger's `facts.reason` but is silent on how long it lasts (does the manager, re-entered after the requester resubmits, still see the send-back question as a "previous reason"?). Did instead: the Manager handler repeats the reason only when it is its own "no question" reason (prefix match), the Request handler uses the `question` variable instead of `previousReason`.
5. FRICTION: step 6 asks `RESULT.md` for "the real-agent run" and 5b says "(when the process has agent states)"; for a forms-only process nothing says what to write. Did instead: stated N/A in RESULT.md.
6. FRICTION (minor): the AMBIGUOUS check needs a distinguishing check even when the two paths' route lists already differ in intent (`Request, Manager:reject` is a subsequence of a send-back loop's route); the hint lists what to add but not that `route` is a subsequence match, so a plain route never excludes a loop. Did instead: added `visits`.
7. FRICTION (env): `pnpm install` warns that `fsm-process.core/dist/node/bin.js` is missing for two apps; nothing in the skill needs it (the CLI runs from `scripts/cli.mjs`). Ignored.

## Totals

- validate attempts: 2 standalone (`01` P1-only by design, `02` valid) + 3 inside check.sh = 5
- check.sh attempts: 3 (`03` AMBIGUOUS, `04` PASS, `05` PASS)
- paths: 12 / 12 PASS
- wall time: 23:27:02 → 23:30:30, about 3.5 minutes
