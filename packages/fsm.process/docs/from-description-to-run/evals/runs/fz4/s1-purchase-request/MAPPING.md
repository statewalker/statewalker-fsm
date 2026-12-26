# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team" / "A request" | `PurchaseRequest/FillIn` (the requester starts the run) | a person's step |
| "The requester fills in what they want to buy, why, and how much it costs" (in euros) | `PurchaseRequest/FillIn` | a person's step (form `request`) |
| "Their manager reviews the request." | `PurchaseRequest/ManagerReview` | a person's step |
| "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's choice with text |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/EditRequest`, then `PurchaseRequest/ManagerReview` | a person's step (loop) |
| "When the amount is above 1000 euros" | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEur`, default 1000) |
| "the finance team must also approve it after the manager does" | `PurchaseRequest/FinanceReview` (reached only from the manager's approval, through `PurchaseRequest/CheckAmount`) | a person's approval |
| "Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's choice |
| "they do not send requests back" | `PurchaseRequest/FinanceReview` has no send-back event | a rule kept by leaving the route out |
| "Once approved, the request is ordered" | `PurchaseRequest/Order` | a person's step |
| "whoever orders records the order number" | `PurchaseRequest/Order` (role `orderer`, an assumption) | a person's step (form `order`) |
| "A request ends when it is ordered or when anyone rejects it." | `PurchaseRequest/Order`, `PurchaseRequest/Rejected` | the "done when" |
| (engine) one exit for every rejection or decline, serving "when anyone rejects it" | `PurchaseRequest/Rejected` | pass-through decision |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| done when "it is ordered" | `Order` `ordered`: the order number is recorded (non-blank); end `ordered` |
| done when "anyone rejects it" | `ManagerReview` `rejected` or `FinanceReview` `rejected`, through `Rejected`; end `rejected`, `status` names who |
| a form is declined (the source does not say) | `declined` from `FillIn`, `ManagerReview`, `EditRequest`, `FinanceReview` or `Order`, through `Rejected`; end `rejected`, `status` names who declined |
| otherwise: amount not above the threshold | `CheckAmount` `financeNotRequired` to `Order` |
| a blank item or reason | `incomplete`: `FillIn` or `EditRequest` asks again (loop, unbounded: the requester may decline) |
| a send-back with no question | `questionMissing`: `ManagerReview` asks again (loop, unbounded: the manager may decline) |
| a blank order number | `numberMissing`: `Order` asks again (loop, unbounded: the orderer may decline) |
| the manager sends the request back | `sendBack` to `EditRequest`, `resubmitted` to `ManagerReview` (loop, unbounded: the source gives no limit) |
| end `ordered`, required on every route in | the manager approved; above the threshold finance approved too; the order number is recorded |
| end `rejected`, required on every route in | `status` names who rejected or declined |
| outside resources | none, so no fakes |
| conflicts | none |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillIn`, `EditRequest` | `submitted`, `resubmitted`, `declined` (`FillIn`), `declined` (`EditRequest`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sendBack`, `rejected` (`ManagerReview`), `declined` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`), `declined` (`FinanceReview`) |
| orderer | `Order` | `ordered`, `declined` (`Order`) |
| (check, decision, clock) | `FillIn`, `EditRequest`, `ManagerReview`, `Order`, `CheckAmount`, `Rejected` | `incomplete`, `questionMissing`, `numberMissing`, `financeRequired`, `financeNotRequired`, `rejected` (`Rejected`) |

## Goals

- `PurchaseRequest` ends on `ordered`, with `orderNumber` holding the order number: `Order`.
- `PurchaseRequest` ends on `rejected`, with `status` naming who rejected or declined: `Rejected`, fed by `FillIn`, `ManagerReview`, `EditRequest`, `FinanceReview` and `Order`.
