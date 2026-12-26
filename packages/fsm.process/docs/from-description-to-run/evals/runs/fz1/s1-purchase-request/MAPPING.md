# MAPPING

Source: "Purchase requests" (`source.md`). One process, `PurchaseRequest`: it holds both the request's lifecycle and its handling. State names below are short for `PurchaseRequest/<State>`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work" | `PurchaseRequest` | the root; the requester starts the run |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)" | `PurchaseRequest/FillInRequest` | a person's step (form: item, why, cost) |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question" | `PurchaseRequest/ManagerReview` | a person's decision, with a question |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager" | `PurchaseRequest/AnswerQuestion` | a person's step (form pre-filled with the request), in a loop |
| "When the amount is above 1000 euros" | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEuros`, default 1000) |
| "the finance team must also approve it after the manager does. Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's approval |
| "Once approved, the request is ordered: whoever orders records the order number" | `PurchaseRequest/OrderRequest` | a person's step (form: order number) |
| (engine) one exit for "when anyone rejects it" | `PurchaseRequest/Rejected` | a check: `status` names who turned the request down |

## Rules moved or left out

| source | where, why |
| --- | --- |
| "they do not send requests back" (finance) | `FinanceReview` has no `sendBack` event, and its form offers only approve or reject |
| "after the manager does" | the only way into `FinanceReview` is `ManagerReview` `approved`, then `CheckAmount` `aboveLimit` |
| "Once approved" | `OrderRequest` is entered only from `CheckAmount` `withinLimit` or `FinanceReview` `approved` |
| "Their manager" | role `manager`; finding which person is the requester's manager is out of scope: the source gives no rule for it |
| "Anyone on the team" | role `requester`; checking team membership is out of scope: the source names no list or system |
| "the request is ordered" (placing the order with a supplier) | done by the orderer outside the run; `OrderRequest` only records the number: the source names no ordering system |

Nothing else of the source is left out.

## Done when

| state | done when | checked by |
| --- | --- | --- |
| `FillInRequest` | the request states what, why and the amount | the form's schema (all three required, amount at least 0); text of spaces only passes, with a note on the manager's form |
| `ManagerReview` | the decision is approved, rejected or sentBack; a question when sent back | the form's schema for the decision; an empty question is replaced by a fixed text asking the manager to be clearer |
| `AnswerQuestion` | the request differs from the version sent back | the form's schema for the contents; an unchanged request still goes on, with a note on the manager's form |
| `CheckAmount` | the amount is compared with the threshold | the decision itself; "above" is strict |
| `FinanceReview` | the finance decision is approved or rejected | the approval form |
| `OrderRequest` | the order number is not empty | the form's schema; a number of spaces only makes the step fail (`failed`) |
| `Rejected` | `status` names who rejected or declined | the check in `Rejected` |

## Otherwise

| case | route |
| --- | --- |
| the requester declines the new form | `FillInRequest` `declined` to `Rejected`; path `requester-declines` `route` |
| the manager rejects | `ManagerReview` `rejected` to `Rejected`; path `manager-rejects` `route` |
| the manager declines the form | `ManagerReview` `declined` to `Rejected`; path `manager-declines` `route` |
| the manager sends back with a question | `ManagerReview` `sendBack` to `AnswerQuestion`; path `sendback-once` `route` |
| the requester declines to edit | `AnswerQuestion` `declined` to `Rejected`; path `answer-declines` `route` |
| the amount is exactly 1000 euros | `CheckAmount` `withinLimit` to `OrderRequest`; path `amount-at-limit` `route` |
| the amount is just above 1000 euros | `CheckAmount` `aboveLimit` to `FinanceReview`; path `amount-just-above` `route` |
| an edit takes the amount above the limit | `CheckAmount` reads the edited amount: `aboveLimit`; path `edit-raises-amount` `route` |
| finance rejects | `FinanceReview` `rejected` to `Rejected`; path `finance-rejects` `route` |
| finance declines the form | `FinanceReview` `declined` to `Rejected`; path `finance-declines` `route` |
| the orderer declines the form | `OrderRequest` `declined` to `Rejected`; path `orderer-declines` `route` |

## Ends

| end | what the source requires on every route in |
| --- | --- |
| `ordered` | "A request ends when it is ordered": a non-empty order number. Only way in: `OrderRequest` `ordered`, after the manager's approval, and finance's when the amount is above the threshold |
| `rejected` | "or when anyone rejects it": `status` names who. Only way in: `Rejected` `rejected`, from the two rejections (manager, finance) and the five declined forms |
| `failed` (engine) | not in the source: a step whose code or check fails, for example an order number of spaces only |

## Loops

| loop | bound |
| --- | --- |
| `ManagerReview` `sendBack` to `AnswerQuestion`, `answered` back to `ManagerReview` | none: the source gives no cap and the answer to `Q1` is "No limit"; the manager ends it by approving or rejecting, either person by declining. The model's `bound` of 1000 is not in the chart; it is the number of rounds that path `sendback-bound` plays (`visits`) |

## Outside resources

| resource | fake |
| --- | --- |
| none: the source names no outside system | none needed; the paths script the people's answers |

## Conflicts

| conflict | order chosen |
| --- | --- |
| none found in the source | none needed |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillInRequest`, `AnswerQuestion` | `submitted`, `answered`, `declined` |
| manager | `ManagerReview` | `approved`, `sendBack`, `rejected`, `declined` |
| finance | `FinanceReview` | `approved`, `rejected`, `declined` |
| orderer | `OrderRequest` | `ordered`, `declined` |
| (check, decision, clock) | `CheckAmount`, `Rejected` | `aboveLimit`, `withinLimit`, `rejected` (`Rejected`) |

No role is out of run. There is no handler or join that sends an event, and no clock.

## Goals

- `PurchaseRequest`'s outcome "the request is ordered and orderNumber is not empty" (`ordered`): `OrderRequest`, for a request that `FillInRequest` or `AnswerQuestion` filled in, `ManagerReview` approved, `CheckAmount` routed and, above the threshold, `FinanceReview` approved.
- `PurchaseRequest`'s outcome "it is rejected and status names who rejected or declined it" (`rejected`): `FillInRequest`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` or `OrderRequest` sets `status`; `Rejected` checks it.
- No outcome is reached on `failed` (engine): a step's code or check failed, and the chart does not route it.
- The process has no other composite and no child process.
