# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team" | `PurchaseRequest/FillRequest` | the role `requester`, who starts the run |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillRequest` | a person's step, re-asked while a field is blank |
| "Their manager reviews the request." | `PurchaseRequest/ManagerReview` | a person's step |
| "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's choice with text (`approved`, `rejected`, `sendBack`); a send-back without a question is re-asked (`questionMissing`) |
| "answers the question by editing the request" | `PurchaseRequest/AnswerQuestion` | a person's step, re-asked while a field is blank |
| "When the amount is above 1000 euros, the finance team must also approve it" | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEur`, default 1000) |
| "after the manager does" | `PurchaseRequest/CheckAmount` | order: the amount is checked only after the manager's `approved` |
| "Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's decision |
| "they do not send requests back" | `PurchaseRequest/FinanceReview` | a rule: the state has no send-back event |
| "Once approved, the request is ordered" | `PurchaseRequest/Order` | a person's step |
| "whoever orders records the order number" | `PurchaseRequest/Order` | a person's step, by the `requester` (assumed), re-asked while the number is blank |
| "A request ends when it is ordered or when anyone rejects it." | `PurchaseRequest/PurchaseRequest` | the process and its two ends |
| (engine) one place every rejection passes, serving "when anyone rejects it" | `PurchaseRequest/Rejected` | code: checks that `rejectedBy` names a role |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| done when "ordered" | `ordered` end; checked in `Order`: `orderNumber` holds the number (`ordered`); a blank one is `numberMissing`, back to `Order` |
| done when "anyone rejects it" | `rejected` end; checked in `Rejected`: `rejectedBy` names the role (`rejected`) |
| otherwise: a blank field in the request | `FillRequest` `incomplete`, back to `FillRequest` |
| otherwise: a blank field in the edited request | `AnswerQuestion` `incomplete`, back to `AnswerQuestion` |
| otherwise: a send-back with no question | `ManagerReview` `questionMissing`, back to `ManagerReview` |
| otherwise: the manager rejects | `ManagerReview` `rejected`, to `Rejected`, end `rejected` |
| otherwise: finance rejects | `FinanceReview` `rejected`, to `Rejected`, end `rejected` |
| otherwise: an actor declines a form | `declined` in `FillRequest`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` or `Order`, to `Rejected`, end `rejected` (a modelling choice: the source names no other end) |
| end `ordered`, every route in | the manager approved; above the threshold finance approved too; the order number is recorded |
| end `rejected`, every route in | `rejectedBy` names the role that rejected or declined |
| loop: "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `ManagerReview` `sendBack` to `AnswerQuestion`, `resubmitted` to `ManagerReview`; unbounded, as the source gives no limit; either actor may decline |
| loop: re-asks (`incomplete`, `questionMissing`, `numberMissing`) | back to the same state; the model sets no bound; the actor may decline |
| amount above the threshold | `CheckAmount` `financeRequired` to `FinanceReview` |
| amount at or below the threshold | `CheckAmount` `financeNotRequired` to `Order` |
| outside resources | none, so no fake |
| conflicts in the source | none |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillRequest`, `AnswerQuestion`, `Order` | `submitted`, `resubmitted`, `ordered`, `declined` (`FillRequest`), `declined` (`AnswerQuestion`), `declined` (`Order`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `rejected` (`ManagerReview`), `sendBack`, `declined` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`), `declined` (`FinanceReview`) |
| (check, decision, clock) | `FillRequest`, `ManagerReview`, `AnswerQuestion`, `CheckAmount`, `Order`, `Rejected` | `incomplete` (`FillRequest`), `incomplete` (`AnswerQuestion`), `questionMissing`, `numberMissing`, `financeRequired`, `financeNotRequired`, `rejected` (`Rejected`) |

## Goals

- `PurchaseRequest`, "it is ordered" (`ordered`): `Order` puts the number in `orderNumber`.
- `PurchaseRequest`, "anyone rejects it" (`rejected`): `Rejected` confirms that `rejectedBy` names the role, set on the route from `FillRequest`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` or `Order`.
