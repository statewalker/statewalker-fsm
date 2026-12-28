# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (823 lines) into 23 files (3381 lines). 17 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 20 pairs, 10 covering routes; 6 ms)
cases: ok (6 table leaves, 1147 cases, 10 from cases.json; 150 ms)
  paths-needed: 6 crossings, 6 covered, 0 no path checks; keep 2 of 17 paths: as-given, edit-edited-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       as-given (ordered)
PASS       edit-edited-asked-again (ordered)
PASS       edit-edited (ordered)
PASS       edit-withdrawn (rejected)
PASS       finance-finance-approved-sets-2 (ordered)
PASS       finance-finance-approved-sets (ordered)
PASS       finance-finance-rejected (rejected)
PASS       finance-rejected-sets-2 (rejected)
PASS       finance-rejected-sets (rejected)
PASS       finance-undecided (ordered)
PASS       order-not-yet (ordered)
PASS       ordered (ordered)
PASS       rejected (rejected)
PASS       review-manager-approved-sets-2 (ordered)
PASS       review-manager-rejected (rejected)
PASS       review-rejected-sets-2 (rejected)
PASS       review-undecided (ordered)
  unproved  PurchaseRequest: 1 of 20 pair(s) no path's trace takes, each on a covering route: Finance:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: withdrawn → the end rejected: sent as rejected
EVENT   PurchaseRequest/Review: managerRejected → the end rejected: sent as rejected
EVENT   PurchaseRequest/Edit: withdrawn → the end rejected: sent as rejected
EVENT   PurchaseRequest/Finance: financeRejected → the end rejected: sent as rejected
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 3 | 0 | 0 |
| 1 | results | 2 | 0 | 0 |
| 1 | words | 1 | 1 | 0 |
| 2 | bounds | 1 | 0 | 0 |
| 2 | results | 1 | 0 | 0 |
| 2 | words | 0 | 0 | 0 |

Sent to the writer:

- high `PurchaseRequest/Approval/Review`: A manager who declines the review form (status "declined") has chosen none of approve, reject or ask, yet `rejected` sets managerVerdict "unanswered" and rejectedBy "manager" and the request ends for good. The form's message gives no warning that declining does this, and the owner settled that a request with an undecided manager keeps waiting. (it says: "It keeps waiting for the same manager or finance team. Silence never approves, rejects or passes it on.") Suggested: Make a declined review form leave the request waiting with the manager (a self-transition back to Review, as Order's `notYet` does), so that only the verdict "reject" rejects.
- high `PurchaseRequest/Finance`: If finance declines the approval form without deciding, `rejected` sets financeVerdict "unanswered" and rejectedBy "finance". A manager-approved request then ends as turned down by finance, although finance never chose to reject it. (it says: "It keeps waiting for the same manager or finance team. Silence never approves, rejects or passes it on.") Suggested: Route a declined finance form back to Finance to keep waiting, and reject only on decision "reject".
- low `PurchaseRequest/Amount`: The finance limit is the start parameter financeThreshold (default 1000) rather than a fixed rule. A run started with, say, 5000 orders a 3000 euro request without finance ever seeing it. (it says: "When the amount is above 1000 euros, the finance team must also approve it after the manager does.") Suggested: Drop the parameter and compare the amount with 1000.
- medium `PurchaseRequest/Approval/Review and PurchaseRequest/Finance`: When the manager or finance turns the form down without choosing a verdict, the `declined` event ends the run as `rejected` and records rejectedBy as "manager" or "finance", although nobody rejected the request (the verdict itself reads "unanswered"). Neither form warns of this, unlike the Edit form, which says that declining withdraws the request. (it says: "The manager approves it, rejects it, or sends it back to the requester with a question.") Suggested: Treat a declined review or finance form as no decision and ask the same role again, so that only an explicit reject ends the request.
- low `PurchaseRequest`: On a rejection, the comment the manager or finance writes is stored in managerNote or financeNote, but no later step shows it and the process results carry only rejectedBy and orderNumber. A run that ends rejected therefore hands the requester and the caller no reason, even when one was written. Suggested: Add managerNote and financeNote to the process outputs and to the contract's results.
- medium `PurchaseRequest`: The comment the manager or finance writes beside a rejection is stored in managerNote or financeNote, but the run ends at once. No later state or message reads it, and the process results carry only rejectedBy and orderNumber, so the requester never gets the reason, although the manager's form invites "anything you want to add". Suggested: Add managerNote and financeNote (optional) to the process outputs and to the contract's results, so that whoever started the request receives the reason with rejectedBy.
- low `PurchaseRequest/Order`: The order form goes to the requester and any team member with the same words, "Order it as approved", and never says the requester is the one to order by default. A team member who opens it can take it as theirs to buy while the requester, told the same, buys it too. (it says: "The requester places the order and records the order number by default, whatever the amount.") Suggested: Say in the order form's message that the requester places the order by default, and that someone else records a number here only if they placed the order themselves.
- medium `PurchaseRequest/Approval/Review and PurchaseRequest/Finance`: Both forms now tell the decider that what they write beside a rejection "is handed to the requester", but no state shows or sends rejectionNote to the requester: on "rejected" the run simply ends and the note is only a process result, which goes to whoever started the run. A manager or finance can therefore write a reason believing the requester will read it, when the process itself never delivers it. Suggested: Reword both messages to say only what happens (the comment is recorded in the request's result, with who rejected it), or add a step that shows the requester rejectedBy and rejectionNote before the run ends.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `PurchaseRequest/Review and PurchaseRequest/Finance`: If the manager or finance declines the form instead of choosing a verdict, the run ends for good as rejected by them, although they never chose to reject and neither message warns of this (unlike the Edit message). The same refusal at Order only asks again. (it says: "The manager approves it, rejects it, or sends it back to the requester with a question.") Suggested: On a declined review or finance form, ask the same person again and reject only on an explicit reject verdict (at the least, say in both messages that declining rejects the request).

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `review-undecided` | `ordered` | `Review` sends `undecided` back to `Review` twice, the second round with the same answers |
| `edit-edited` | `ordered` | `Edit` sends `edited` back to `Review` twice, the second round with the same answers |
| `finance-undecided` | `ordered` | `Finance` sends `undecided` back to `Finance` twice, the second round with the same answers |
| `order-not-yet` | `ordered` | `Order` sends `notYet` back to `Order` twice, the second round with the same answers |
| `review-manager-rejected` | `rejected` | `Review` sends `rejected` (`managerRejected`) |
| `edit-withdrawn` | `rejected` | `Edit` sends `rejected` (`withdrawn`), declined |
| `finance-finance-rejected` | `rejected` | `Finance` sends `rejected` (`financeRejected`) |
| `review-manager-approved-sets-2` | `ordered` | `Review` sets `managerNote` where not `has(answer.comment)` |
| `review-rejected-sets-2` | `rejected` | `Review` sets `rejectionNote` where not `has(answer.comment)` |
| `finance-finance-approved-sets` | `ordered` | `Finance` sets `financeNote` where `has(answer.comment)` |
| `finance-finance-approved-sets-2` | `ordered` | `Finance` sets `financeNote` where not `has(answer.comment)` |
| `finance-rejected-sets` | `rejected` | `Finance` sets `rejectionNote` where `has(answer.comment)` |
| `finance-rejected-sets-2` | `rejected` | `Finance` sets `rejectionNote` where not `has(answer.comment)` |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-edited-asked-again` | `ordered` | `Edit` sends `edited` back to `Review` twice, the second round with the same answers; asked again first (a needed answer left blank): `Request`, `Review`, `Edit`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | A 300 euro request has just been approved by the manager. Who places the order and records the order number: the requester, the manager, finance, or someone else? | The requester places the order and records the order number by default, whatever the amount. The text's "whoever orders" does not fix a role, so if someone else on the team places the order, they should be able to record the number instead. | assume | Order: role requester, also team member; the answer ordered records orderNumber. |
| `i2` | An approved request turns out to be impossible to order as approved: the item is sold out, or now costs more than was approved. What happens to the request? | Accept the default: no separate ending is added. The request stays approved and waiting until it can be ordered as approved, and a different item or a higher price needs a new request, because the approval covered only what was asked at that amount. The text does not say how to close a request that can never be ordered. | assume | Order.notYet leads back to Order; no end is added, and Order's message says that another item or a higher price needs a new request. |
| `i3` | The manager sends a request back with a question, and the requester no longer wants the item or never answers. Can the requester withdraw it, or does it close after some time? | While a sent-back request is with the requester, they can withdraw it, which counts as a rejection ("when anyone rejects it"), so unwanted requests do not stay open forever. There is no automatic closing on a time limit: if they neither answer nor withdraw, it waits. | assume | Edit.withdrawn leads to the end rejected; Edit has no deadline. |
| `i4` | The manager, or finance on a request above 1000 euros, has not decided after a week or two. Does the request keep waiting, go to someone else, or end? | It keeps waiting for the same manager or finance team. Silence never approves, rejects or passes it on. This is common practice rather than text: the text requires their approval and gives no time limit or substitute. | fact | Review and Finance have no deadline and no other role; a form put aside (undecided) leads back to the same step. |
| `i5` | The manager has sent the same request back three times and is still not satisfied with the answer. Can they send it back again, or must they now approve or reject it? | They can send it back again, with no limit. The text allows the manager to "approve it, reject it, or send it back" at each review and sets no cap, and a manager who is still not satisfied can reject. Having no cap is normal practice. | fact | Review.sentBack leads to Edit and back to Review, with no loops bound. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review goes to the manager role, not to the one person who manages this requester.: The model addresses roles, not a person looked up from the requester. (source: "Their manager reviews the request.")
- Declining the Order form leads back to Order, not to an end.: The owner settled (i2) that an approved request stays approved and waiting until it can be ordered; no end fits. (source: "Once approved, the request is ordered")
- Declining the Review or Finance form leads back to the same form, not to the end rejected.: The owner settled (i4) that an undecided request keeps waiting for the same manager or finance team. (source: "The manager approves it, rejects it, or sends it back")
- The finance limit is the parameter financeThreshold with the default 1000, not a number fixed in the rule.: The source's 1000 euros holds in every run that does not set another value, and the modelling guide asks for a value the source fixes to be a parameter with that default. Only a start that sets it on purpose changes the limit; whoever may start runs should leave it alone. (source: "above 1000 euros")

## Assumptions and ambiguities

- A requester who gives the request up before submitting it ends it as rejected.: The source names no other end without an order; the owner settled the same for a request sent back. (source: "when anyone rejects it")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 823 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 23 generated files, 3381 lines; 17 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_team_member as team member
  PurchaseRequest->>role_requester: Request: asks request
  role_requester-->>PurchaseRequest: answers request
  Note over PurchaseRequest: Approval
  PurchaseRequest->>role_manager: Review: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_requester: Edit: asks edit
  role_requester-->>PurchaseRequest: answers edit
  Note over PurchaseRequest: again: Edit —edited→ Review
  PurchaseRequest->>role_finance: Finance: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_requester: Order: asks order (or team member)
  role_requester-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Finance —financeApproved→ Order
```

