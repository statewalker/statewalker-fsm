# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (782 lines) into 18 files (2728 lines). 12 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 5 ms)
cases: ok (6 table leaves, 3045 cases, 9 from cases.json; 199 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 12 paths: edit-request-edited-once-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       amount-check-above-threshold (ordered)
PASS       as-given (ordered)
PASS       edit-request-edited-once-asked-again (ordered)
PASS       edit-request-edited-once (ordered)
PASS       edit-request-given-up (rejected)
PASS       finance-review-rejected-2 (rejected)
PASS       finance-review-rejected (rejected)
PASS       manager-review-rejected-2 (rejected)
PASS       manager-review-rejected (rejected)
PASS       order-order-refused (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: FinanceReview:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/EditRequest: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/Order: orderRefused → the end rejected: sent as rejected
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | PurchaseRequest | 0 | 0 | 0 |
| 1 | contracts | 3 | 0 | 0 |
| 2 | PurchaseRequest | 1 | 0 | 0 |
| 2 | contracts | 0 | 0 | 0 |

Sent to the writer:

- high `PurchaseRequest`: No criterion, end or result says that the manager can send the request back to the requester with a question, or that the requester answers it by editing the request, which then returns to the manager. 'The manager approved the request as it was last edited' only fixes which version is approved. A process where the manager can only approve or reject, or where the requester never sees the question, would keep this contract. (it says: "The manager approves it, rejects it, or sends it back to the requester with a question.") Suggested: Add a criterion, when the manager sent the request back: the requester was given the manager's question and answered it by editing the request, and the manager then decided on the edited request.
- medium `PurchaseRequest`: The contract promises finance's approval above the threshold but not the limit on what finance may do. A process that lets finance send a request back to the requester or manager would still keep the contract, though the source forbids it. (it says: "Finance can approve or reject; they do not send requests back.") Suggested: Extend the finance criterion: the finance team only approves or rejects, and its rejection ends the request; it never sends the request back.
- low `PurchaseRequest`: The criterion on the order number does not say who orders and records it. The answers settle that this is a buyer, a role of its own, but the contract shows the buyer only as a possible value of rejectedBy. A process that has the requester or finance record the number would pass. (it says: "Once approved, the request is ordered: whoever orders records the order number.") Suggested: Say in the criterion that the buyer, a role of its own, ordered the approved request and recorded its order number.
- medium `PurchaseRequest/EditRequest`: The edit form is prefilled with the current item, purpose and amount, and `edited` only checks that the fields are not blank. A requester who submits it untouched fires `edited`, so nothing was edited and the question has no answer. The manager is still told "Edited to answer your question", and once they approve, the run can end ordered with this criterion counted as proven. (it says: "The requester was given the manager's question and answered it by editing the request, which then went back to the manager to decide.") Suggested: Let `edited` also require that the trimmed item, the trimmed purpose or the amount differs from vars.item, vars.purpose or vars.amount, and have its message say to change the request so that it answers the question.

What the last round sent back was then checked by code only.

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `edit-request-edited-once` | `ordered` | `EditRequest` sends `edited` back to `ManagerReview` once |
| `manager-review-rejected` | `rejected` | `ManagerReview` sends `rejected` |
| `manager-review-rejected-2` | `rejected` | `ManagerReview` sends `rejected`, declined |
| `edit-request-given-up` | `rejected` | `EditRequest` sends `rejected` (`givenUp`), declined |
| `amount-check-above-threshold` | `ordered` | `AmountCheck` sends `aboveThreshold` |
| `finance-review-rejected` | `rejected` | `FinanceReview` sends `rejected` |
| `finance-review-rejected-2` | `rejected` | `FinanceReview` sends `rejected`, declined |
| `order-order-refused` | `rejected` | `Order` sends `rejected` (`orderRefused`), declined |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-request-edited-once-asked-again` | `ordered` | `EditRequest` sends `edited` back to `ManagerReview` once; asked again first (a needed answer left blank): `Request`, `ManagerReview`, `EditRequest`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who orders an approved request and records the order number? | A buyer, a role of its own. The text only says "whoever orders", so a separate role lets the team give it to whoever does the purchasing without tying it to the requester, manager or finance. | assume | The role buyer, which answers the step Order. |
| `requester-gives-up` | How does a request end when the requester gives it up instead of submitting it or answering the manager's question? | It ends rejected, with the requester named as the one who stopped it. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it." | fact | Request.givenUp and EditRequest.givenUp set rejectedBy to requester and go to the end rejected. |
| `order-not-placed` | What happens when an approved request cannot be ordered, or whoever orders declines to? | It ends rejected, with the buyer named as the one who stopped it (recording a reason is common practice, not in the text). This fits "A request ends when it is ordered or when anyone rejects it" and adds no return path the text does not describe. | assume | Order.orderRefused sets rejectedBy to buyer and goes to the end rejected; no reason is recorded, as the text asks for none. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the manager role, not to the particular manager of the requester: The model addresses roles, not one person's manager; whoever assigns the role picks the requester's own manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- An approver who declines the form without a verdict rejects the request: The source names no other end for a request that is not approved. (source: "when anyone rejects it")
- The manager may send a request back any number of times: The source gives no bound, and each round waits on a person. (source: "then it goes back to the manager")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 782 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 18 generated files, 2728 lines; 12 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_buyer as buyer
  PurchaseRequest->>role_requester: Request: asks request
  role_requester-->>PurchaseRequest: answers request
  Note over PurchaseRequest: ManagerApproval
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_requester: EditRequest: asks editRequest
  role_requester-->>PurchaseRequest: answers editRequest
  Note over PurchaseRequest: again: EditRequest —edited→ ManagerReview
  PurchaseRequest->>role_finance: FinanceReview: asks financeReview
  role_finance-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_buyer: Order: asks order
  role_buyer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: FinanceReview —approvedByFinance→ Order
```

