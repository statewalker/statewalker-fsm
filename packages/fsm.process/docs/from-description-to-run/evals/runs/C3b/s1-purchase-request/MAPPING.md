# MAPPING: purchase requests

One process, `PurchaseRequest`, one run per request. Every state is a person's form or a decision on data: no agent (so no prompts and no stand-ins), no child, no timer, no outside system (`fixtures/` is empty).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `Request` | who may start a run: the role `requester`; membership of the team is not checked (`out of scope`: the source gives no list of members) |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | a person's step, asked again until the item and the reason are not blank |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ManagerApproval/ManagerReview` | a person's choice with text; the question is needed to send back |
| "A request sent back goes to the requester again, who answers the question by editing the request" | `ManagerApproval/Revise` | a person's step, showing the question, pre-filled with the request |
| "and then it goes back to the manager" | `ManagerApproval` | the phase holding the review loop; its states share `question` |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `CheckAmount` | a decision from data: latest amount against `financeThreshold` (default 1000) |
| "Finance can approve or reject; they do not send requests back." | `FinanceReview` | a person's approval, two choices |
| "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step, asked again until the number is not blank |
| "A request ends when it is ordered or when anyone rejects it." | `PurchaseRequest` | the two ends |

## Required contents

| item | carried by |
| --- | --- |
| "what they want to buy" | `request.item`, from `Request` and `Revise`, shown to the manager, finance and the orderer |
| "why" | `request.reason`, the same way |
| "how much it costs (in euros)" | `request.amount`, the same way; read by `CheckAmount` |
| "with a question" | `question`, from `ManagerReview` to the form of `Revise`, and shown to the manager again at the next review |
| "the order number" | `orderNumber`, from `Order` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| an answer of spaces, or a send-back without a question | the same form asked again with a message (`Request`, `Revise`, `ManagerReview`, `Order`) |
| the amount is not above the threshold (exactly 1000 included) | `CheckAmount` `withinLimit` to `Order` |
| an edit changes the amount | `CheckAmount` runs after the manager's approval, on the latest `request` |
| the manager or finance rejects | `rejected` end, `stopped.cause` `rejected`, with the comment when given |
| finance's answer is not an approval | `FinanceReview` `rejected`: the form takes only approve or reject, so the rule after `approved` takes every other answer; no send-back |
| the requester declines a form (owner's answer q2) | `rejected` end, `stopped.cause` `withdrawn` (`Request`, `Revise`) |
| the manager or finance declines to review (q2) | `rejected` end, `stopped.cause` `declined` |
| the orderer declines to order (q2) | `rejected` end, `stopped.cause` `cancelled`; no `orderNumber` |
| sent back, edited, reviewed again (q3) | loop `ManagerReview` `sentBack`, `Revise` `resubmitted`, without a limit: the manager ends it by approving or rejecting, the requester by withdrawing |
| end `ordered` | the manager approved the latest version, finance too when the amount is above the threshold (the only routes into `Order`), and `orderNumber` is recorded |
| end `rejected` | `stopped` names the role, the cause and the comment on every route in; no `orderNumber` |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `Request`, `Revise` | `submitted`, `resubmitted`, `rejected` |
| manager | `ManagerReview` | `approved`, `sentBack`, `rejected` |
| finance | `FinanceReview` | `approved`, `rejected` |
| orderer (a role of its own, any person: owner's answer q1) | `Order` | `ordered`, `rejected` |
| (decision) | `CheckAmount` | `financeNeeded`, `withinLimit` |

## Goals

- `PurchaseRequest`'s outcome "the request is ordered and orderNumber holds its order number" (`ordered`): `Order`, reached only through `ManagerApproval` and `CheckAmount`, and `FinanceReview` when the amount is above the threshold.
- `PurchaseRequest`'s outcome "it is rejected and stopped says who stopped it and why" (`rejected`): `Request`, `ManagerReview`, `Revise`, `FinanceReview`, `Order`.
- `ManagerApproval`'s outcome "the manager approved the latest version of request": `ManagerReview` (the approval), `Revise` (the latest version); "stopped says who stopped it and why": `ManagerReview`, `Revise`.
- Action "records the order number": `Order`, by the orderer.
