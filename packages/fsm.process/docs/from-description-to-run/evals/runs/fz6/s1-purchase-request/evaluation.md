# Evaluation: s1-purchase-request, Formalize export fz6 (style `tables`)

I reran everything on two fresh copies (`<scratch>/fzi/fz6/s1-purchase-request/eval/s1-purchase-request/a` and `b`), using the frozen fz6 snapshot's `check.sh` and `FSM_CLI=<scratch>/frozen-fz6/packages/fsm.process/scripts/cli.mjs`. A third copy, `c`, holds one probe path. There is no `LOG.md`, so C8 is scored from `logs/metrics.json` and `logs/formalize-history.txt`. The library has no code: 6 table leaves, 13 rules, 10 `${}` interpolations and one `defaults` map (`logs/code-size.json`, RESULT.md "Code"). The chart is flat: one root and six leaves.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` prints `valid: PurchaseRequest` with no warnings. `check.sh` prints `validate: ok; build: ok` on a and on b. `check.sh --mapping a` prints `MAPPING.md: ok`. |
| C2 | 2 | 6/6 PASS on copy a and on copy b (7 s each). No `AMBIGUOUS` line. Five of the six expected paths are there and correct. Small ordered: `ordered-within` (1000 €, `CheckAmount:withinThreshold`, `!FinanceReview`, so the boundary is tested). Large ordered after both approvals: `ordered-after-question` (1450 €, `FinanceReview:approved`). Also `manager-rejects`, `finance-rejects`, and send back once then approve (`ordered-after-question`). **The robustness path does not do what the expectation asks.** The expectation is "send back twice with the same question, the requester resubmitting the request unchanged the second time; the process must still reach the manager again". In `same-question` the second, unchanged resubmission (640 € as sent back) is refused: the route pins `AnswerQuestion:reask`. The path then adds a third answer that changes `reason`, so the path passes. Probe `c/paths/probe-unchanged.json` (send back, resubmit the pre-filled values unchanged, approve, order) gives `NOT ENDED probe-unchanged (... form answerQuestion ... is open and the path has no answer left for it)`. The form is asked again with "Edit the request to answer the question, ...". |
| C3 | 2 | Every source sentence has a Stages row and a state: requester form (item, reason, amountEur), manager 3-way enum plus question, loop with the question shown (`${vars.managerQuestion}`) and the request pre-filled (`defaults`), finance approve/reject only (`approval` ask, no send-back), strict `>` against the parameter `financeThresholdEur`, order number, the ends `ordered`/`rejected`. The purchaser role comes from the expert's answer. **One invention:** `AnswerQuestion.resubmitted` requires the edit to differ from the request sent back (`process.fsm.json:186`, `... && (item != vars.item \|\| reason != vars.reason \|\| amountEur != vars.amountEur)`). MAPPING.md says "the edit must change the request", and RESULT.md lists it as a modelling decision that no one was asked about. The source says only that the requester "answers the question by editing the request". It sets no rule that an unchanged answer is refused, and the scenario's robustness expectation says the opposite. The fact first appears in ListStates' outcome (`logs/model/states.json:41`). |
| C4 | 3 | People's steps are `asks` (`questions`; `approval` for finance). The amount decision is a table leaf over `vars.amountEur` and `params.financeThresholdEur`, with `"true"` last. There are no waits, agents or children, and none are needed. **Hierarchy:** there are no composites. With six leaves and one phase, that is the right call. The root declares `outputs` (item, reason, amountEur, decisions, managerQuestion, orderNumber), each leaf declares the ones it writes, and the inputs of later leaves read them, so outputs flow up to the root. **Tier/effort:** not applicable, since there are no agent states. **"Where this state sits":** no agent prompt exists in the produced library. Formalize's own ListStates prompt (`home/runs/e15149d3…/instances/root.4/jobs/agent.ListStates.2.json`) shows the chain working for Formalize itself: "Part of the process Formalize — Turn a written process into a checked FSM process library … Started by its state Formalize › Model › Analyse — Start the analyses (Cast, Data, Outside, States) at once … Process States — Find the states, ends and loops of the source … Its part of Analyse's outcome is model/states.json …". |
| C5 | 3 | Descriptions are imperatives. Outcomes are checkable through variables (`managerDecision`, `managerQuestion`, `financeDecision`, `orderNumber`), which fixes fz5's unstored manager verdict. Each event description states one fact ("The check found the amount above financeThresholdEur."). The root's `ordered` comes from `Order` and `rejected` from the five refusing leaves, as MAPPING Goals says. The invented "differs" fact in AnswerQuestion's outcome is counted under C3. |
| C6 | 3 | No code. The rules are ordered first-match, each decline tests its own status, and the decision ends on `"true"`. fz5's stall is gone. Answered values no rule takes are asked again with the rule's `message`: `FillIn:reask` for amount 0, `Order:reask` for a blank order number, `ManagerReview:reask` for a blank question. All three are exercised by paths. The only loop goes through a person. No counters. |
| C7 | 3 | Copies a and b give identical PASS lists, and all six `*.trace.json` files are identical. There are no children and no files. |
| C8 | 3 | Machine time 322 s (wall 333, expert 11), 17 agent calls, $1.85. There were 3 reworks, each one check send-back: `Events` "person's state FillIn has no decline event…" (history:94), `Chart` "Order.ordered sets o…" (history:149), and `ListStates` "a question lacks id, about or question" (history:358). ListStates' third call is the planned re-analysis after the answers. Verify ran one round (`fault: none`). One question round, with 2 questions. No dead end. |
| C9 | n/a | No agent states. |

**Total: 22/24.** C2 and C3 both lose a point to the same rule, the "must differ" guard. It is an invention (C3), and it makes the scenario's explicit robustness path fail (C2). If one fault should cost only one point, the score is 23.

## Expert answers

- `cast:who-orders` → "a separate purchaser role" (assume). **Honoured.** `Order` has roles and addressee `purchaser`, and MAPPING Cast and RESULT Assumptions say so.
- `states:decline-after:Order` → "rejected, no notOrdered end" (fact). **Honoured in the chart** (`["Order","rejected",""]`), **but untested.** `coverage.json` lists `Order:rejected` as untaken, so the one event this answer created has no path.

No answer was overridden.

## Path checks

The paths pin what makes them distinct. They exclude states (`!FinanceReview`, `!CheckAmount`, `!Order`), count `visits` in the loops, and check form texts: `managerReview#3` must show the edited item and amount, and `financeReview` the amount. Weak spots:
- `same-question`'s `"answerQuestion#2": "Is there a cheaper model?"` cannot tell the second question from the first, because they are the same text.
- The `vars` checks `managerDecision`/`financeDecision` repeat what the route already pins.
- No path declines `AnswerQuestion` or `Order` (both are `untaken`).
- The robustness path is bent to fit the chart (C2).

There are 6 paths, against fz5's 14.

## Tables

The tables are correct apart from the invented guard. They are readable: one CEL line per rule, and form texts show the data being judged. Every variable is set and read: `financeDecision` only through `Order`'s inputs, and no message reads it. That is harmless.

## Against fz5

| | fz5 | fz6 |
| --- | --- | --- |
| machine time | 408 s | 322 s (−21 %) |
| cost | $2.31 | $1.85 (−20 %) |
| agent calls / reworks | 14 / 1 | 17 / 3 |
| rules / table leaves | 17 / 7 | 13 / 6 |
| paths | 14 | 6 |
| score | 23 | 22 |

fz5 lost its point to a blank-value stall, which the engine's re-ask now fixes. fz6 loses its points to a stricter guard than the source asks for. ListStates (Opus, $0.54, 29 % of the cost) is now the most expensive stage.

## Findings

1. **skill (Formalize States prompt), high.** `formalize/processes/States/prompts/ListStates.md:31` says "each fact the source asks of what the state makes". Opus read "answers the question by editing the request" as the fact "the request differs from the version sent back" (`logs/model/states.json:41`). Events and Chart then turned that fact into a guard that refuses an unchanged resubmission. **Fix:** in ListStates.md, add "an outcome never adds a condition on a person's answer that the source does not state: in particular, never require an answer to differ from a previous one; a stricter reading is a question for Gaps, not an outcome". In the Chart check (or ChartTexts' lint), flag a `when` that compares a form's value with the `vars` its `defaults` pre-filled.
2. **skill (Formalize Paths prompt), medium.** WritePaths fitted the robustness path to the chart: it pinned `AnswerQuestion:reask` and added a third answer that changes the request, instead of showing that the chart refuses the unchanged resubmission the loop allows. Verify then passed it (`fault: none`). **Fix:** in `formalize/processes/Paths/prompts/WritePaths.md`, require every loop path to resubmit the pre-filled values unchanged at least once, never adding answers to get past a re-ask. In `formalize/processes/Formalize/prompts/Verify.md`, make a `reask` on a loop's edit state count as a fault for the chart, not the path.
3. **skill (Formalize Verify/Paths coverage), medium.** The event the expert's `states:decline-after:Order` answer created (`Order:rejected`) is untaken, and so is `AnswerQuestion:rejected`. RESULT.md reports both as gaps, but nothing sends them back. **Fix:** in `formalize/processes/Formalize/prompts/Verify.md` (or the Paths check), send back to Paths when an `untaken` pair comes from an answered question, so that every expert answer gets a path proving it.
4. **skill (Formalize Events prompt), low.** The Events rework ("person's state FillIn has no decline event") happened although `Events.md:25` and its done-when line already require a decline. **Fix:** put "every person's state has a `declined` event" first in Events.md's output example list, or add a decline row for every person state of `states.json` before the agent runs. This saves one Sonnet call (≈ 25 s).
