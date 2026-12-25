# LOG: eval i14 s1-purchase-request

| time | action | command | result |
| --- | --- | --- | --- |
| 07:59:47 | install deps, read SKILL.md | `pnpm install`; `cat SKILL.md` | install done (2 bin warnings for vscode app, harmless) |
| 08:00:36 | read source + reference files | `cat source.md reference/*.md`, example/ | 4 reference files + example read |
| 08:00:36 | create work folder, `.gitignore` (`.home/`) | `mkdir -p …; echo .home/ > .gitignore` | ok |
| 08:00:59 | step 1: MAPPING.md (rows, declines, ends, loops, cast, goals) | write MAPPING.md | written |
| 08:01:25 | step 2: chart (process.json, process.fsm.json) + validate | `$FSM validate processes` → logs/01-validate.txt | only P1 errors (7 leaves without trigger), as expected |
| 08:01:49 | step 2/3 fix: one end name `rejected` for every rejection | `sed` in process.fsm.json | Manager/Finance send `rejected` |
| 08:01:49 | step 4: handlers + triggers, validate | `$FSM validate processes` → logs/02-validate.txt | valid, 1 warning P11 (Request handler reads `question`, undeclared) |
| 08:01:55 | declare `question` as optional input of Request, validate | `$FSM validate processes` → logs/03-validate.txt | `valid: PurchaseRequest`, no warnings |
| 08:02:43 | step 5: 8 path files | write paths/*.json | small-ordered, large-ordered, sendback-twice, manager-unclear, order-blank, manager-rejects, finance-rejects, requester-withdraws |
| 08:02:43 | run all paths | `CHECK_LIMIT=90 check.sh .` → logs/04-check.txt | 8/8 PASS, no AMBIGUOUS |
| 08:03:19 | step 5b skipped (no agent states); step 6 RESULT.md | write RESULT.md | written |

## FRICTION

- FRICTION: chart.md's example routes the composite's exit `decline` and a leaf's `reject` under different names; nothing says the root's ends should share one event name. With Manager `reject` leaving the root and the pass-through `Abandoned` returning `rejected`, the run would have ended on two different events for one source end. Did instead: named every rejection event `rejected` (Manager, Finance, Abandoned) so the source's single end is one event.
- FRICTION: patterns.md "Declines" (an approver who declines rejects) and the pass-through `Withdrawn → rejected` example conflict in detail for a form *inside a composite*: is a decline an event of its own (`declined`) or folded into `rejected`? The skill says "When a reject and a decline end alike, each trigger assigns a variable telling them apart". Did instead: folded into `rejected` with `managerDecision: "declined"` / `financeDecision: "declined"`.
- FRICTION: the purchaser's decline of the `order` form has no fitting end in the source ("ordered or rejected"); patterns.md says go to the non-success end "even when that end names an act nobody did". Followed it (`rejected`, `status: "notOrdered"`), though "rejected" after approval reads oddly; noted in RESULT.md.
- FRICTION: P11 (handler reads a variable not declared) is not in chart.md's list of "validator findings met most"; the fix (declare as optional input) was guessed from the message.
- FRICTION: testing.md "Declines: … each other form's decline is listed in RESULT.md" leaves three of four decline routes (manager, finance, purchaser) unrun; the purchaser's goes through a different leaf (`Abandoned`) and status value than the manager's, still only listed. Did as written.
- FRICTION: the skill's step 1 says "Read it once, whole" and also lists ~10 kinds of rows; for a 6-sentence source the MAPPING ends longer than the chart, with no guidance on what can be merged.

## Totals

- validate attempts: 3 standalone (+1 inside check.sh)
- check.sh attempts: 1
- wall time: 07:59:47 → 08:03:19 (about 4 minutes)
