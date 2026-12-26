# RESULT

`PurchaseRequest` takes a purchase request through the manager's approval and, above 1000 euros, the finance team's, to an order. All 16 paths passed (`verified` is true) with scripted answers; no real person or agent has run it.

## Check

`out/logs/check/summary.txt`, as recorded:

```
MAPPING.md: missing or empty
MAPPING.md lacks: PurchaseRequest/PurchaseRequest PurchaseRequest/FillInRequest PurchaseRequest/submitted PurchaseRequest/declined PurchaseRequest/ManagerReview PurchaseRequest/approved PurchaseRequest/sendBack PurchaseRequest/rejected PurchaseRequest/AnswerQuestion PurchaseRequest/answered PurchaseRequest/CheckAmount PurchaseRequest/aboveLimit PurchaseRequest/withinLimit PurchaseRequest/FinanceReview PurchaseRequest/OrderRequest PurchaseRequest/ordered PurchaseRequest/Rejected
MAPPING.md Goals: `PurchaseRequest` can end on `ordered`, `rejected`, which Goals does not name: name each, backticked, beside the outcome fact true there (SKILL step 3)
PASS       amount-at-limit (ordered)
PASS       amount-just-above (ordered)
PASS       answer-declines (rejected)
PASS       edit-raises-amount (ordered)
PASS       finance-declines (rejected)
PASS       finance-rejects (rejected)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       ordered-above-limit (ordered)
PASS       ordered-within-limit (ordered)
PASS       orderer-declines (rejected)
PASS       requester-declines (rejected)
PASS       sendback-bound (ordered)
PASS       sendback-once (ordered)
PASS       sendback-twice (rejected)
PASS       threshold-parameter (ordered)
```

The three `MAPPING.md` lines date from before `MAPPING.md` was written; the lint now prints `MAPPING.md: ok` (`logs/mapping.txt`). `logs/validate.txt` is also from an earlier step: its seven "has no trigger" errors predate the triggers file, which now has one trigger per state. The paths were not run again for this report.

## Paths

| path | what it plays | end |
| --- | --- | --- |
| `ordered-within-limit` | 80 euros, approved by the manager, no finance | `ordered` |
| `ordered-above-limit` | 1800 euros, approved by the manager and finance | `ordered` |
| `amount-at-limit` | exactly 1000 euros: no finance | `ordered` |
| `amount-just-above` | 1000.01 euros: finance | `ordered` |
| `threshold-parameter` | threshold set to 500, amount 600: finance | `ordered` |
| `sendback-once` | sent back once, edited, approved | `ordered` |
| `sendback-bound` | sent back 1000 times, then approved | `ordered` |
| `edit-raises-amount` | the edit goes from 950 to 1100 euros: finance | `ordered` |
| `sendback-twice` | sent back twice, then rejected by the manager | `rejected` |
| `manager-rejects` | the manager rejects | `rejected` |
| `finance-rejects` | finance rejects | `rejected` |
| `requester-declines` | the requester declines the new form | `rejected` |
| `manager-declines` | the manager declines the form | `rejected` |
| `answer-declines` | the requester declines to edit | `rejected` |
| `finance-declines` | finance declines the form | `rejected` |
| `orderer-declines` | the orderer declines the form | `rejected` |

## Questions

`model/questions.json` no longer holds the text of the answered questions, so the question column is reworded from their ids, their answers and the model.

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders the request and records the order number? | A separate orderer role that any authorised person may fill; not the requester, manager or finance. | assume | expert |
| `Q1` | Is there a limit on how many times a request can be sent back? | No limit: the text gives no cap, and the manager can approve or reject at any round. | fact | expert |
| `Q2` | Who does the ordering step? | A separate orderer role, the same answer as `cast:who-orders`. | assume | expert |
| `gap:idle-role:finance` | Finance has no step in the model: does it take part? | Yes: above 1000 euros finance approves or rejects after the manager; at 1000 or less the request goes straight to ordering. | fact | expert |

Questions left open: none.

## Assumptions

- **A separate orderer** (`cast:who-orders`, `Q2`). Reason: "whoever orders" names nobody in particular, and ordering is usually done by whoever holds purchasing duty.

These were decided while modelling and not asked:

- **Declining a form ends the request as `rejected`**, for every role, including an orderer who declines an already approved request. The source has only two ends, and `status` keeps "declined by" apart from "rejected by".
- **The threshold is a parameter**, `financeThresholdEuros`, default 1000. The descriptions of `aboveLimit` and `withinLimit` still say 1000 euros whatever its value.

## Outside resources

None: the source names no outside system, so there is no fake. The order itself is placed outside the run.

## Ambiguities and decisions

| ambiguity | decision |
| --- | --- |
| "whoever orders" | its own role, `orderer` (assumed, above) |
| "above 1000 euros" at exactly 1000 | strict: 1000 needs no finance |
| which amount counts after an edit | the edited one, compared after the manager's approval |
| how often a request can be sent back | no limit; the model's loop bound of 1000 is only the number of rounds tested, and the chart enforces none |
| an edit that changes nothing, or text of spaces only | it goes on to the manager with a note, so these "done when" facts are flagged, not enforced |
| sent back without a question | a fixed text tells the requester that no question was written |
| "their manager" | a role; the process does not work out which person it is, nor prevent one person from holding several roles |

## Untested

Every transition of the chart is taken by at least one path. No path covers:

- the text of `status`: `Rejected` requires it to be set, but no path checks that it names the right person;
- a send-back without a question, text of spaces only, and an edit that changes nothing (the notes to the manager);
- an order number of spaces only: by the code the step fails and the run ends on the engine's `failed`, so the orderer cannot correct it;
- an answer the form's schema refuses, such as a missing cost or a negative amount.

The process has no agent state: every step is a person's form or code, so there is none that a real agent has yet to run. No real person has filled in the forms.

## Next step

Run it with the real agent: `check.sh <work> claude real-<path>`, after writing a `paths/real-<path>.json` (none exists yet). With no agent state, this repeats the scripted answers and adds little; a run in which real people fill in the forms would show more.
