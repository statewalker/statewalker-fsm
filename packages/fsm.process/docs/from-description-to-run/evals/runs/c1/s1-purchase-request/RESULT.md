# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (787 lines) into 18 files (2731 lines). 12 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 5 ms)
cases: ok (6 table leaves, 2331 cases, 9 from cases.json; 169 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 12 paths: edit-edited-once-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       amount-large (ordered)
PASS       as-given (ordered)
PASS       edit-edited-once-asked-again (ordered)
PASS       edit-edited-once (ordered)
PASS       edit-given-up (rejected)
PASS       finance-finance-rejected-2 (rejected)
PASS       finance-finance-rejected (rejected)
PASS       order-order-refused (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
PASS       review-rejected-2 (rejected)
PASS       review-rejected (rejected)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: Finance:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/Edit: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/Finance: financeRejected → the end rejected: sent as rejected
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

- high `PurchaseRequest`: No criterion, parameter or result says what a request must contain. A run could send the manager a request with no reason, or an amount not in euros, and still meet the contract, although the finance threshold depends on that amount. (it says: "The requester fills in what they want to buy, why, and how much it costs (in euros).") Suggested: Add a criterion: the request the manager decided on states what to buy, why, and its cost in euros, as the requester filled them in.
- high `PurchaseRequest`: The contract never says that the manager can send a request back with a question, or that the requester answers it by editing the request before the manager decides again. The first criterion only mentions a last edit. A process where the manager can only approve or reject, or where the requester never sees the question, would pass. (it says: "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager.") Suggested: Add a criterion, when the manager sent the request back: the requester received the manager's question and answered it by editing the request, and the manager then decided on the edited request.
- medium `PurchaseRequest`: Two rules on who may do what are missing. Nothing says finance can only approve or reject, so a process where finance sends requests back would pass. Nothing says the order is placed and its number recorded by a buyer, as the answers settle; the criterion says only 'the person who ordered', so the requester or manager could be asked to do it in that role. (it says: "Finance can approve or reject; they do not send requests back.") Suggested: Say that finance's decision is only an approval or a rejection, never a return to the requester or manager, and that the order number is the one recorded by the buyer who ordered.
- medium `PurchaseRequest/Edit`: The edit form is prefilled with the current item, purpose and amount, and `edited` only checks that they are filled in, not that any of them changed. A requester who submits the form untouched goes back to Review with the same request and the question unanswered. If the manager then approves, the run ends ordered although the criterion that Edit.edited is said to prove was not met. (it says: "The requester was shown the manager's question and answered it by editing the request, and the manager then decided on the edited request.") Suggested: Have the `edited` condition also require that the trimmed item, the trimmed purpose or the amount differs from vars.item, vars.purpose or vars.amount, and have its message say to change the request so that it answers the question.

What the last round sent back was then checked by code only.

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `edit-edited-once` | `ordered` | `Edit` sends `edited` back to `Review` once |
| `review-rejected` | `rejected` | `Review` sends `rejected` |
| `review-rejected-2` | `rejected` | `Review` sends `rejected`, declined |
| `edit-given-up` | `rejected` | `Edit` sends `rejected` (`givenUp`), declined |
| `amount-large` | `ordered` | `Amount` sends `large` |
| `finance-finance-rejected` | `rejected` | `Finance` sends `rejected` (`financeRejected`) |
| `finance-finance-rejected-2` | `rejected` | `Finance` sends `rejected` (`financeRejected`), declined |
| `order-order-refused` | `rejected` | `Order` sends `rejected` (`orderRefused`), declined |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-edited-once-asked-again` | `ordered` | `Edit` sends `edited` back to `Review` once; asked again first (a needed answer left blank): `Request`, `Review`, `Edit`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who orders an approved request and records the order number? | A buyer, a role of its own. The text says only "whoever orders", and a separate purchasing role keeps ordering apart from requesting and approving. One person may hold that role alongside another. | assume | The role buyer, who answers the step Order. |
| `requester-gives-up` | What happens when the requester gives up the request, at the start or when asked a question? | It ends rejected, stoppedBy naming the requester. The text gives only two endings, ordered or rejected ("when anyone rejects it"), so a withdrawal needs no separate end. | assume | The answer givenUp of the steps Request and Edit: it sets stoppedBy to requester and goes to the end rejected. |
| `order-not-possible` | What happens when an approved request cannot be ordered (out of stock, a changed price)? | It ends rejected, stoppedBy naming the buyer. The text has no path back after approval, and a changed price or item can be submitted as a new request, which gets fresh approval. | assume | The answer orderRefused of the step Order: it sets stoppedBy to buyer and goes to the end rejected. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review goes to the manager role, not to the manager of this particular requester.: The model addresses roles, not one person by their relation to another; whoever runs the process gives the role to the requester's manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- The manager may send a request back any number of times.: The source gives no bound, and each round is a person's choice. (source: "A request sent back goes to the requester again")
- An approver who turns the form down without a verdict rejects the request.: Without their approval the request cannot go on, and rejected is the only other end the source names. (source: "when anyone rejects it")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 787 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 18 generated files, 2731 lines; 12 generated paths.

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
  Note over PurchaseRequest: ManagerReview
  PurchaseRequest->>role_manager: Review: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_requester: Edit: asks edit
  role_requester-->>PurchaseRequest: answers edit
  Note over PurchaseRequest: again: Edit —edited→ Review
  PurchaseRequest->>role_finance: Finance: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_buyer: Order: asks order
  role_buyer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Finance —financeApproved→ Order
```

