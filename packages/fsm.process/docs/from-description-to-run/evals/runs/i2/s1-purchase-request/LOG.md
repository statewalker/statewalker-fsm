# LOG — i2 / s1-purchase-request

| time | action | command | result |
| --- | --- | --- | --- |
| 22:35:27 | Start; read SKILL.md | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, 5 engine rules |
| 22:35:30 | Read source | `cat …/scenarios/s1-purchase-request/source.md` | 5 numbered steps, 2 ends (ordered, rejected), 1 loop (send back) |
| 22:35:33 | Created work folder, `.gitignore` (`.home/`) | `mkdir -p <work>/logs` | ok |
| 22:35:37 | Installed deps | `pnpm install` | Done in 3.9s (3 WARN: missing dist/node/bin.js bins, harmless) |
| 22:35:45 | Read references chart/patterns/code/testing + check.sh | `cat reference/*.md scripts/check.sh` | read |
| 22:35:55 | Read Expense example (closest shape) | `cat examples/processes/Expense/...` | forms + approval |

FRICTION: code.md's form trigger checks only `r.status === "answered"`, while the Expense example also checks `r.answer.action === "accept"`. Unclear which is required. Did: checked both (status answered and action accept).

| time | action | command | result |
| --- | --- | --- | --- |
| 22:36:16 | Step 1: wrote MAPPING.md (8 rows, 3 ends, 1 loop, no outside resources) | write file | ok |
| 22:36:35 | Step 2: wrote process.json + process.fsm.json; validate | `$FSM validate processes` → logs/01-validate-chart.txt | only 6× P1 (no trigger): step 2 done |
| 22:36:40 | Step 3: goals section added to MAPPING.md | write file | every fact and child matched |
| 22:36:51 | Step 4: wrote triggers/purchase.ts, handlers/main/purchase.ts; validate | `$FSM validate processes` → logs/02-validate-code.txt | `valid: Purchase`, no warnings |
| 22:37:02 | Step 5: wrote 8 answers files in paths/ | write files + JSON parse check | all parse |
| 22:37:17 | Ran check.sh | `check.sh <work>` → logs/03-check.txt (+ logs/check/) | 8/8 PASS (13 s) |
| 22:37:30 | Read sendback-twice-unchanged log to confirm the loop ran 3× and the question shows | `head logs/check/sendback-twice-unchanged-reject.txt` | Request visits 1–3, question in message |
| 22:37:41 | Step 6: wrote RESULT.md; totals | write file | done |

FRICTION: Step 3 ("check the goals") has no format and no checker; it is unclear whether it lives in MAPPING.md as prose or a table. Did: a "Goals" section in MAPPING.md, one bullet per outcome fact naming the child.
FRICTION: chart.md says to end several approved paths "in one small leaf that sends the parent's exit (`Approved`)", but neither chart.md nor code.md shows that leaf's trigger (a leaf without form or data has nothing obvious to watch). Did: `observe({ watch: ["state:visit"] }, …)` returning `approved`; no handler, no outputs; validate accepted it.
FRICTION: Source step 3 says the requester "answers the question by editing the request", but the skill gives no way to pre-fill a form with the previous answer (`ctx.form` overrides list only `message` and `display`). Did: put the question and the current values into the form message; the requester re-enters the fields.
FRICTION: Every form shows a Decline button, and SKILL.md rule 5 says to route `failed`/`childFailed` "wherever common sense says", but it is silent on a declined form that the source does not mention: unrouted, the run just waits forever. Did: no cancel end (the source names only two ends); recorded as ambiguity 4 in RESULT.md; not tested with a path (it would only produce NOT ENDED after the 300 s wait).
FRICTION: Rule 1 vs the send-back loop: Request, Manager and Route are all re-visited, so their outputs must be `required: false`; the skill says so, but nothing checks it (validate passes either way). Did: marked them all `required: false` up front; Order.orderNumber stays required.

## Totals

- validate attempts: 2 standalone (logs/01, logs/02) + 1 inside check.sh
- check.sh attempts: 1 (8/8 PASS)
- wall time: 22:35:27 → 22:37:41 (2 min 14 s)
