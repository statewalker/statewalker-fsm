# MAPPING: Purchase requests

Source: `source.md`, "Purchase requests". One process, `PurchaseRequest`; one run carries one request. Every step is a person's, plus one decision on the amount: no agents, children, timers or outside systems.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `FillRequest` | the start of a run: the `requester` role; team membership is not checked by the process |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `FillRequest` | a person's step (form: `item`, `reason`, `amount`) |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ReviewRequest` | a person's choice with text |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `FillRequest`, `ReviewRequest` | the same person's step on a later visit: the form shows the question and opens with the last values |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `CheckAmount`, `ReviewFinance` | a decision from data (`amount` against `constants.financeThreshold`), then a person's step |
| "Finance can approve or reject; they do not send requests back." | `ReviewFinance` | the form's choices: approve, reject |
| "Once approved, the request is ordered: whoever orders records the order number." | `OrderRequest` | a person's step (form: `orderNumber`) |
| "A request ends when it is ordered or when anyone rejects it." | ends `ordered`, `rejected` | ends |

## Required contents

| content | carried by |
| --- | --- |
| "what they want to buy" | `item`, required and not blank; shown to the manager, finance and the buyer |
| "why" | `reason`, required and not blank; shown to the manager, finance and the buyer |
| "how much it costs (in euros)" | `amount`, a number of at least one cent; shown to the manager, finance and the buyer, read by `CheckAmount` |
| "with a question" | `question`, required and not blank when sending back; shown to the requester on the next visit, and to the manager on the next review |
| "the order number" | `orderNumber`, required and not blank |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the amount is at most 1000 euros, exactly 1000 included | `CheckAmount` `financeNotNeeded` to `OrderRequest`: "above 1000 euros" excludes 1000 |
| the manager rejects, or declines the form | `rejected` end, `status` `declined` |
| finance rejects, or declines the form | `rejected` end, `status` `declined` |
| the requester declines the form, on any visit | `rejected` end, `status` `withdrawn` (owner's answer q1) |
| the buyer declines the form: the request cannot be ordered | `rejected` end, `status` `cancelled` (owner's answer q2) |
| the manager sends back with a question | `sentBack` to `FillRequest`, then `submitted` to `ReviewRequest` (loop, unbounded: owner's answer q3; the manager ends it by a verdict, the requester by withdrawing) |
| a send-back without a question; a blank item, reason or order number | the same form is asked again with a message (engine re-ask, unbounded: the person may decline) |
| the requester resubmits unchanged | accepted: the manager judges whether the question is answered |
| the edit moves the amount across 1000 euros | the last submitted `amount` decides: `CheckAmount` runs after the manager's approval |
| success | `ordered` end, `status` `ordered`: approved by the manager, by finance too above 1000 euros, `orderNumber` recorded |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "Once approved, the request is ordered" and "the finance team must also approve it after the manager does" | the more specific wins: above 1000 euros, approved means by both |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `FillRequest` | `submitted`, `rejected` (`FillRequest`) |
| manager | `ReviewRequest` | `approved` (`ReviewRequest`), `rejected` (`ReviewRequest`), `sentBack` |
| finance | `ReviewFinance` | `approved` (`ReviewFinance`), `rejected` (`ReviewFinance`) |
| buyer (assumed) | `OrderRequest` | `ordered`, `rejected` (`OrderRequest`) |
| (decision) | `CheckAmount` | `financeNeeded`, `financeNotNeeded` |

## Goals

- `PurchaseRequest`'s outcome "approved by the manager as last edited" (`ordered`): `ReviewRequest`, on the values `FillRequest` last submitted.
- "by finance too when its amount is above 1000 euros" (`ordered`): `CheckAmount` reads the amount, `ReviewFinance` approves.
- "is ordered and orderNumber records the order" (`ordered`): `OrderRequest`; the role `buyer` orders and records.
- "it is rejected, status naming how" (`rejected`): `FillRequest` (withdrawn), `ReviewRequest` and `ReviewFinance` (declined), `OrderRequest` (cancelled).
- "with no order number" (`rejected`): only `OrderRequest`'s `ordered` sets `orderNumber`, and it ends the run.

## Readings for RESULT.md

- `buyer` is an assumed name: the source says only "whoever orders".
- A manager or finance member who declines the form rejects the request.
- No reason is asked with a rejection, and no step has a deadline: the source names neither.
- `amount` must be at least 0.01; a new form shows 0, which is refused until the requester gives the cost.
- `status` is added so that the one `rejected` end says who ended the request.
- Departures from tables: none. Outside resources: none, so `fixtures/` is not needed. Agent states: none, so there are no prompts or stand-ins.
