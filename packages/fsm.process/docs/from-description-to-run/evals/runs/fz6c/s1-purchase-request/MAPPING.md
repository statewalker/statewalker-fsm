# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team" | `PurchaseRequest/FillIn` | the role that starts the run (requester) |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step |
| "Their manager reviews the request." / "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's step with a three-way choice |
| "who answers the question by editing the request" | `PurchaseRequest/EditRequest` | a person's step |
| "When the amount is above 1000 euros" | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEur`, default 1000) |
| "the finance team must also approve it after the manager does" / "Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's approval |
| "Once approved, the request is ordered" / "whoever orders records the order number" | `PurchaseRequest/Order` | a person's step (requester, assumed) |
| (engine) holds the stages of "A request ends when it is ordered or when anyone rejects it" | `PurchaseRequest/PurchaseRequest` | the root composite |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| moved or left out | the title line is ignored; no sentence of the source is out of scope |
| done when: `FillIn` | the request says what to buy, why, and its amount in euros, or status names the requester as who declined; checked by the `FillIn` trigger |
| done when: `ManagerReview` | approved, rejected, or sent back with a question recorded; checked by the `ManagerReview` trigger |
| done when: `EditRequest` | the request differs from the version sent back and is complete, or status names the requester; checked by the `EditRequest` trigger |
| done when: `CheckAmount` | an amount above `financeThresholdEur` goes to finance, any other to ordering; checked by the `CheckAmount` trigger |
| done when: `FinanceReview` | approved or rejected by the finance team; checked by the `FinanceReview` trigger |
| done when: `Order` | the order number is recorded, or status names the requester; checked by the `Order` trigger |
| `FillIn` declined | `rejected` (`FillIn`) to end `rejected`; covered by `decline-fill-in` |
| the manager rejects or declines the form | `rejected` (`ManagerReview`) to end `rejected`; covered by `rejected-by-manager` |
| the manager sends back with a blank or no question | `noQuestion`: stays in `ManagerReview`, nothing assigned; covered by `send-back-without-question` |
| the manager sends back with a question | `sendBack` to `EditRequest`, then `edited` back to `ManagerReview` (loop, unbounded: the source gives no limit; the manager may reject and the requester may decline) |
| the edit changes nothing, or blanks the item or reason | `unchanged`: stays in `EditRequest`, nothing assigned (loop, unbounded: the requester may decline); covered by `same-question-twice` |
| `EditRequest` declined | `rejected` (`EditRequest`) to end `rejected`; covered by `decline-edit` |
| the amount is not above 1000 euros | `withinThreshold` to `Order`, without finance |
| the amount is above 1000 euros | `aboveThreshold` to `FinanceReview` |
| finance rejects or declines the form | `rejected` (`FinanceReview`) to end `rejected`; finance has no send-back ("they do not send requests back"); covered by `rejected-by-finance` |
| `Order` declined | `rejected` (`Order`) to end `rejected`; covered by `decline-order` |
| end `ordered` | on every route in: approved by every approver its amount needs, and the order number recorded |
| end `rejected` | on every route in: no order number, and status names who rejected or declined |
| outside resources | none, so no fake |
| conflicts | none found in the source |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillIn`, `EditRequest`, `Order` | `filledIn`, `rejected` (`FillIn`), `edited`, `unchanged`, `rejected` (`EditRequest`), `ordered`, `rejected` (`Order`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sendBack`, `noQuestion`, `rejected` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| (check, decision, clock) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`, "The request is ordered with its order number recorded" (`ordered`): `Order` records the number, after `ManagerReview` and, above the threshold (`CheckAmount`), `FinanceReview`.
- `PurchaseRequest`, "it is rejected and its status names who rejected or declined it" (`rejected`): whichever of `FillIn`, `ManagerReview`, `EditRequest`, `FinanceReview` or `Order` gave `rejected` records the status.
