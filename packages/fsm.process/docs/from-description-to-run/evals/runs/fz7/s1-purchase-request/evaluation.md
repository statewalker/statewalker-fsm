# Evaluation: s1-purchase-request, Formalize export fz7 (style `tables`)

I reran everything on two fresh copies (`<scratch>/fzi/fz7/s1-purchase-request/eval/s1-purchase-request/a` and `b`), using the frozen fz7 snapshot's `check.sh` (copied to `…/eval/s1-purchase-request/scripts`) with `FSM_CLI=<scratch>/frozen-fz7/packages/fsm.process/scripts/cli.mjs`. There is no `LOG.md`, so C8 comes from `logs/metrics.json` and `logs/formalize-history.txt`. The library has no code: 6 table leaves, 13 rules and 9 `${}` interpolations (RESULT.md "Code"). The chart is flat: one root and six leaves.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` prints `valid: PurchaseRequest` with no warnings. `check.sh` prints `validate: ok; build: ok` on a and on b (exit 0). |
| C2 | 3 | 6/6 PASS on both copies, and no `AMBIGUOUS` line. Every expected path is covered. Small ordered: `blank-answers` (1000 €, `CheckAmount:withinThreshold`, `!FinanceReview`, so the boundary is tested; the path also has re-asks and one send-back). Large ordered after both approvals: `repeat-question` (1500 €). Manager rejects: `manager-rejects`. Finance rejects: `finance-rejects` (1001 €, the other side of the boundary). Send back once, then approve: `blank-answers`. **Robustness path:** `repeat-question` sends back twice with the same question, and the requester resubmits unchanged both times (every answer equals the first fill-in). The route pins `AnswerQuestion:submitted` twice, `visits.ManagerReview = 3`, and `forms.managerReview#3` holds the unchanged "Standing desk"/"1500". The path ends `ordered`. **fz6's fault is gone.** |
| C3 | 3 | Every sentence maps to a state (MAPPING Stages): the form (what, why, amount), the manager's 3-way enum plus a question, the loop with the question shown (`${vars.managerQuestion}`) and the request pre-filled (`defaults`), finance approval only, after the manager, with no send-back, strict `>` against `financeThresholdEur` (default 1000), the order number, and the ends `ordered`/`rejected`. **No "edit must differ" rule:** `AnswerQuestion.submitted` checks only that what/why are not blank. Declines go to `rejected` ("anyone rejects it"), which the expert confirmed for Order. The blank re-asks (what, why, order number) are form validation that blocks no path the source names. RESULT.md says openly that "The source states no such rule"; I count it as no invention. The sendBack-needs-a-question rule follows from "with a question". |
| C4 | 3 | People's steps are `asks` (`questions`; `approval` for finance). The amount decision is a table leaf over `vars.request.amount` and `params.financeThresholdEur`, with `"true"` last. There are no waits, agents or children, as the expectations say. **Hierarchy:** no composites. That is right for six leaves in one phase, though an "Approval" region (ManagerReview, AnswerQuestion, CheckAmount, FinanceReview, outcome "approved or rejected") would be the natural grouping under a group-where-logical rule. The root declares `outputs` (request, managerQuestion, orderNumber), each leaf declares what it writes, and later leaves' `inputs` read them. **Tier/effort:** not applicable, since there are no agent states. **"Where this state sits"** (Formalize's own prompt, `home/runs/054c30c8…/instances/root.4/jobs/agent.ListStates.1.json`): "Part of the process Formalize — Turn a written process into a checked FSM process library and export it … Started by its state Formalize › Model › Analyse — Start the analyses (Cast, Data, Outside, States) at once … Process States — Find the states, ends and loops of the source … Its part of Analyse's outcome is model/states.json …". The ancestors' context does reach the agent. |
| C5 | 3 | Descriptions are imperatives. Outcomes are checkable ("The request holds what to buy, why, and the amount in euros.", "The order number is recorded in orderNumber."). Event descriptions name one fact each ("The check found the amount not above financeThresholdEur."). The root's outcome comes from `Order` (orderNumber) and from the five `rejected` leaves (MAPPING Goals). One small gap: ManagerReview/FinanceReview `rejected` also fires on a decline, while its description says only "refused". |
| C6 | 3 | No code, only `when` rules over `forms`, `vars` and `params`, first match wins. Each decline tests its own status. The decision ends on `"true"`. The only loops go through a person. No counters. |
| C7 | 3 | Copies a and b give identical PASS lists, and all six `*.trace.json` files have identical md5 sums. There are no children and no files. |
| C8 | 3 | Machine time 314 s (wall 331, expert 18), 17 agent calls, $1.80. There were 3 reworks, each one check send-back: `ListStates` "a question lacks id, about or question" (history:351), `Events` "CheckAmount.withinThreshold 'The decision read the amount at 1000 euros or less.' joins two facts ("or")" (history:97), and `Chart` "Order.ordered sets orderNumber, which no rule, form text, write, spawn, prompt input or outcome reads" (history:147). Verify ran one round (`fault: none`). One question round, with 3 questions. No dead end. |
| C9 | n/a | No agent states. |

**Total: 24/24.**

## Expert answers

- `cast:who-orders` → the requester (assume). **Honoured:** `Order` has roles and addressee `requester`. But **no path proves it**, since the path format has no way to check an addressee.
- `states:decline-after:Order` → `rejected` (fact). **Honoured and proven:** `decline-order` pins `Order:rejected` and ends `rejected`. This fixes fz6, which left this event untaken.
- `states:condition:AnswerQuestion` → an unchanged request may be resubmitted (assume). **Honoured and proven** by `repeat-question` (see C2).

No answer was overridden.

## Path checks

The paths pin what makes them distinct. They exclude states (`!FinanceReview`, `!CheckAmount`, `!Order`), count `visits` in the loop, and check form texts: `answerQuestion#2` shows the question, `managerReview#3` the unchanged request, `financeReview` the 1001 € amount, and each re-ask's message in `blank-answers`. No check is vacuous. Weak spots:
- `decline-order` repeats repeat-question's two send-backs without pinning them. That adds steps but no proof.
- `coverage.json` lists `AnswerQuestion:rejected` as untaken. No path has finance give an invalid answer (the FinanceReview re-ask).

## Findings

1. **skill, medium:** the Chart check flagged the root's result variable as unread: "Order.ordered sets orderNumber, which no rule, form text, write, spawn, prompt input or outcome reads". orderNumber is a declared root output, and the same rework happened in fz6. Fix: in `formalize/processes/Formalize/triggers/formalize.ts`, count variables in an ancestor's `outputs.variables` as read, or say so in `prompts/Chart.md`.
2. **skill, medium:** ListStates' questions lacked `about`, the same rework as in fz6, and it costs an Opus call each run. Fix: show the exact question object in `formalize/processes/States/prompts/ListStates.md`, and name the missing key in the reason from `States/triggers/states.ts`.
3. **skill, low:** the Events check reads "1000 euros or less" as two facts. Fix: in the event-description check in `Formalize/triggers/formalize.ts`, exempt comparative "or less/more/above/below/later/earlier", or have `prompts/Events.md` word thresholds as "not above X".
4. **skill, low:** untaken events a scripted person can take (`AnswerQuestion:rejected`) pass Verify. Fix: in `formalize/processes/Paths/prompts/WritePaths.md` and the Paths check, require a path for each one, or a reason.
5. **skill, low:** Cast answers cannot be proven by a path. Fix: add an `addressees` check to `.claude/skills/fsm-process-from-description/scripts/trace.mjs`/`check.sh`, and have WritePaths pin one per Cast answer.
6. **skill, low:** RESULT.md lists the merged duplicate question as a second row. Fix: in `Formalize/prompts/Report.md`, list it once with its aliases.

There are no FRICTION lines, since the export has no LOG.md.
