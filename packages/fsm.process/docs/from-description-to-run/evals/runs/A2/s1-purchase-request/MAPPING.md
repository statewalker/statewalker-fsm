# MAPPING: Purchase requests

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, `PurchaseRequest`; no agent work, no children, no outside system the run calls.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)" | `FillRequest` | a person's step (form: item, purpose, amount), `submitted` |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question" | `ManagerReview` | a person's decision: `approved`, `rejected`, `sentBack` with a question |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager" | `FillRequest` again | the same form reopened on the last answer, the question shown; `submitted` leads to `ManagerReview` (loop through a person, unbounded: the source states no bound) |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does" | `CheckAmount` | (engine) a decision from data: `amount` against `financeThreshold` (1000): `aboveThreshold`, `withinThreshold` |
| "Finance can approve or reject; they do not send requests back" | `FinanceReview` | a person's decision with two options only: `approved`, `rejected` |
| "Once approved, the request is ordered: whoever orders records the order number" | `PlaceOrder` | a person orders outside the run and records the number (form), `ordered` |

## Sentences moved or left out

| source | where, why |
| --- | --- |
| "Anyone on the team can ask to buy something for work" | who starts the run: any requester; no membership check, the source gives no list of the team |
| "A request ends when it is ordered or when anyone rejects it" | the two ends, `ordered` and `rejected` |

## Required contents

| item | carried to |
| --- | --- |
| what they want to buy | `item`, a required field of `FillRequest`, shown to every later person |
| why | `purpose`, a required field, shown to every later person |
| how much it costs, in euros | `amount`, a required number, read by `CheckAmount` and shown to every later person |
| the manager's question | a field of the manager's form, required by the `sentBack` rule, kept in `question`, shown on the reopened `FillRequest` form and at the manager's next review |
| the order number | `orderNumber`, required by the `ordered` rule |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a blank item or purpose | asked again (`reask`) |
| the manager sends back without a question | asked again (`reask`): the source has it sent back "with a question" |
| a blank order number | asked again (`reask`) |
| the amount is 1000 euros or less | `withinThreshold`, straight to `PlaceOrder` |
| the requester declines the form, first time or after a question | `rejected` end, `status` `withdrawn` (assumed) |
| the manager declines the form | `rejected` end, as a rejection (assumed) |
| finance declines the form | `rejected` end, as a rejection (assumed) |
| the orderer declines the form | `rejected` end, `status` `notOrdered` (assumed) |
| end `ordered` | needs the manager's approval, finance's when the amount is above the threshold, and the order number |
| end `rejected` | needs one person's refusal; `status` names whose |
| loop `ManagerReview` to `FillRequest` | until the manager approves or rejects |

Two sentences deciding one case: "Once approved, the request is ordered" and "above 1000 euros, the finance team must also approve it after the manager does". The second is more specific and wins: the manager's approval goes to `CheckAmount`, never straight to `PlaceOrder` (cases `CheckAmount` in `processes/cases.json`).

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillRequest` | `submitted`, `rejected` (`FillRequest`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `rejected` (`ManagerReview`), `sentBack` |
| finance | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer (assumed) | `PlaceOrder` | `ordered`, `rejected` (`PlaceOrder`) |
| (decision) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

Outside resources: none. The order is placed by the orderer outside the run and reported back in a form.

## Goals

- "The request is ordered under its order number" (`ordered`): `FillRequest` (item, purpose, amount), `ManagerReview` (the manager's approval, or the question the edit answers), `CheckAmount` (whether finance must approve), `FinanceReview` (finance's approval when the amount is above the threshold), `PlaceOrder` (orderNumber).
- "or it is rejected, status naming who stopped it" (`rejected`): `FillRequest` (`withdrawn`), `ManagerReview` (`rejectedByManager`), `FinanceReview` (`rejectedByFinance`), `PlaceOrder` (`notOrdered`).
- Actions the source assigns: "fills in" and "editing the request": `FillRequest`, requester; "reviews": `ManagerReview`, manager; "must also approve": `FinanceReview`, finance; "records the order number": `PlaceOrder`, orderer.
