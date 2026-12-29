# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (841 lines) into 21 files (3129 lines). 15 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 20 pairs, 10 covering routes; 6 ms)
cases: ok (6 table leaves, 1730 cases, 11 from cases.json; 219 ms)
  paths-needed: 6 crossings, 6 covered, 0 no path checks; keep 1 of 15 paths: finance-left-open
  branches: 2 decision branches, 2 taken by a path
PASS       answer-edited-asked-again (ordered)
PASS       answer-edited (ordered)
PASS       answer-left-open (ordered)
PASS       as-given (ordered)
PASS       finance-approved-sets-2 (ordered)
PASS       finance-approved-sets (ordered)
PASS       finance-left-open (ordered)
PASS       finance-rejected (rejected)
PASS       order-rejected-2 (rejected)
PASS       order-rejected (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
PASS       review-approved-sets-2 (ordered)
PASS       review-left-open (ordered)
PASS       review-rejected (rejected)
  unproved  PurchaseRequest: 1 of 20 pair(s) no path's trace takes, each on a covering route: Finance:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: notRequested → the end rejected: sent as rejected
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 1 | 2 | 0 |
| 1 | results | 0 | 1 | 0 |
| 1 | words | 0 | 2 | 0 |
| 2 | bounds | 0 | 0 | 0 |

Sent to the writer:

- high `PurchaseRequest/Review and PurchaseRequest/Finance`: The messages tell an approver whose own request this is to "leave it" to someone else, but turning the form down fires `rejected` in both states. A manager or finance member who leaves their own request that way ends it as "by turning the review down" or "by turning the approval down", and the other approver never gets it. (it says: "No, nobody approves their own request. A manager's request is reviewed by that manager's own manager, and a finance member's request above 1000 euros gets finance approval from a different finance member.") Suggested: Make a declined form in Review and Finance keep the request waiting (a self-transition, as Answer's leftOpen does), so that only an explicit reject verdict ends it.

Open, each worth an issue:

- medium `PurchaseRequest/Review and PurchaseRequest/Finance`: The ban on approving one's own request is only a sentence in the message. Both forms go to the whole role, the requester is neither recorded nor excluded, and an approval by the requester is accepted, so the run goes on to Order. (it says: "No, nobody approves their own request.") Suggested: Record who submitted the request and exclude that person from the Review and Finance addressees, or refuse an approval whose author is the requester.
- medium `PurchaseRequest/Order`: Turning the order form down ends an approved request as rejected, with no reason, although the form offers an explicit "rejected" result that requires one. A requester who only dismisses the form, for example because they cannot place the order yet, loses both approvals and has to start again. (it says: "Whoever is ordering can reject the request with a reason ("A request ends when it is ordered or when anyone rejects it")") Suggested: Send a declined order form back to Order (a self-transition), leaving rejection to the "rejected" result with its reason.
- medium `PurchaseRequest/Review, PurchaseRequest/Finance, PurchaseRequest/Order`: A declined form ends the request as `rejected` and records a rejection nobody chose ("by turning the review down", "the approval down" or "the order down"), although the Review and Finance messages tell a person with their own request to "leave it" to someone else. A manager or finance member who declines the form to do that kills the request (at Finance or Order, an already approved one) instead of leaving it for another approver, while Answer treats the same decline as still waiting. (it says: "The manager approves it, rejects it, or sends it back to the requester with a question.") Suggested: On `declined` at Review, Finance and Order, keep the request waiting in the same state (as Answer's `leftOpen` does), so that only an explicit reject verdict or result ends it and writes `rejection`.
- medium `PurchaseRequest/Review and PurchaseRequest/Finance`: Both forms tell a person looking at their own request to leave it to someone else, but turning the form down ends the request as rejected, and neither message says so. A manager or finance member who dismisses their own request to leave it kills it ("The manager, by turning the review down" or "Finance, by turning the approval down"), so the other approver never gets it. (it says: "The manager approves it, rejects it, or sends it back to the requester with a question.") Suggested: Make a declined review or finance form leave the request waiting in the same state (a self-transition, as Answer's leftOpen does), so that only an explicit reject ends it.
- medium `PurchaseRequest/Order`: A rejection at ordering with a blank reason is refused, but turning the order form down ends the approved request at once with no reason ("The requester, by turning the order down"). A requester who dismisses the form because they cannot order yet loses the manager's and finance's approvals. (it says: "A request ends when it is ordered or when anyone rejects it.") Suggested: Make a declined order form leave the request in Order (a self-transition), so it is rejected only through result "rejected" with a reason.

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `review-left-open` | `ordered` | `Review` sends `leftOpen` back to `Review` twice, the second round with the same answers |
| `answer-edited` | `ordered` | `Answer` sends `edited` back to `Review` twice, the second round with the same answers |
| `answer-left-open` | `ordered` | `Answer` sends `leftOpen` back to `Answer` twice, the second round with the same answers |
| `finance-left-open` | `ordered` | `Finance` sends `leftOpen` back to `Finance` twice, the second round with the same answers |
| `review-rejected` | `rejected` | `Review` sends `rejected` |
| `finance-rejected` | `rejected` | `Finance` sends `rejected` |
| `order-rejected` | `rejected` | `Order` sends `rejected` |
| `order-rejected-2` | `rejected` | `Order` sends `rejected`, declined |
| `review-approved-sets-2` | `ordered` | `Review` sets `managerNote` where not `has(answer.comment)` |
| `finance-approved-sets` | `ordered` | `Finance` sets `financeNote` where `has(answer.comment)` |
| `finance-approved-sets-2` | `ordered` | `Finance` sets `financeNote` where not `has(answer.comment)` |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `answer-edited-asked-again` | `ordered` | `Answer` sends `edited` back to `Review` twice, the second round with the same answers; asked again first (a needed answer left blank): `Request`, `Review`, `Answer`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | A 300 euro request has just been approved by the manager. Who places the order and records the order number: the requester, the manager, finance, or a separate purchasing person? | Accept the default: the requester places the order and records the order number, whatever the amount. The text says only "whoever orders records the order number" and names no purchasing role, so this adds none. | assume | Order is the requester's form, for every amount. |
| `i2` | A request has waited two weeks for the manager, or for finance, and nobody has answered. Does it keep waiting, go to someone else, or end? | It keeps waiting for the same person or team. Silence never approves, rejects or closes a request. This is practice, not text: the text gives no time limit or escalation. A reminder is harmless but not required. | fact | Review and Finance have no deadline, and a form turned down there (leftOpen) keeps the request waiting: only a verdict moves it. |
| `i3` | The manager sent a request back with a question, and the requester no longer needs the item or never answers. Can the requester withdraw it, or does it close by itself after some time? | It does not close by itself: "A request ends when it is ordered or when anyone rejects it." No separate withdrawal or timeout is needed. A requester who no longer needs the item says so in their edit and sends it back, and the manager rejects it. If they never answer, it stays with them. | fact | Answer has no deadline and no route to an end: edited goes to Review, leftOpen stays at Answer; its message says how to drop the item. |
| `i4` | The manager has already sent the same request back three times and still has a question. Can they send it back again, or must they now approve or reject it? | Yes, they can send it back again; there is no limit. The text lets the manager "send it back to the requester with a question" and sets no cap. They can also reject at any time they are reviewing it. | fact | Review.sentBack leads to Answer and back to Review with no loop bound. |
| `i5` | A request approved at 900 euros turns out to cost 1100 euros when it is being ordered, or the item is no longer available. Is it ordered anyway, sent back for approval, or closed? | Do not order it at a higher price or as a different item, because the approval covers what was requested and a higher amount could bypass finance. Whoever is ordering can reject the request with a reason ("A request ends when it is ordered or when anyone rejects it"), and the requester raises a new request, which goes through approval again. No route back to approval is needed. | assume | Order.rejected, which requires a reason and ends rejected; Order's message says to order only as approved. |
| `i6` | A manager wants to buy something for their own work, or a finance team member asks for something above 1000 euros. May they approve their own request? | No, nobody approves their own request. A manager's request is reviewed by that manager's own manager, and a finance member's request above 1000 euros gets finance approval from a different finance member. This is standard practice (separation of duties), not stated in the text. | fact | The messages of Review and Finance say so, and leftOpen keeps an approver's own request waiting for another; the departure on addressing persons says what is not enforced. |
| `cancel-anytime:PurchaseRequest.ends.rejected` | the source allows rejected at any point, but 1 waiting steps cannot end the run there (PurchaseRequest/Answer): may it happen while they wait, and what happens to the work in progress? | No. Rejection does not need to be possible while the request waits for the requester's answer. It happens only at a review: the manager's ("The manager approves it, rejects it, or sends it back to the requester with a question") or finance's ("Finance can approve or reject"). "A request ends when it is ordered or when anyone rejects it" refers to those reviewers, not to a rejection at any moment. In the Answer step the requester edits the request and it goes back to the manager, who can reject it then. No interruption is needed, so there is no work in progress to deal with. | fact | Answer leads only to Review (edited) or stays (leftOpen); the process has no cancel; Review.rejected and Finance.rejected are the reviewers' rejections. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the role manager and the approval to the role finance, not to one person: that it is the requester's own manager, and nobody deciding their own request, is asked in the forms' messages and not enforced.: The model can address roles only, not one particular person. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- An approver who turns the form down without a verdict decides nothing: the request keeps waiting for the same role.: The owner said only a verdict ends a request, silence never does, and nobody approves their own request: an approver leaving their own request to another must not end it. (source: "Their manager reviews the request")
- A requester who gives up before submitting ends the run as rejected.: The source names no other end without an order, and nobody else has seen the request. (source: "when anyone rejects it")
- A requester who turns the question's form down is asked again: the request stays with them.: The owner said an unanswered request does not close and has no withdrawal of its own. (source: "A request sent back goes to the requester again")
- An approved request that cannot be ordered as approved still ends rejected at Order, by the requester who orders it.: The owner's answer i5 allows it for that case; the later answer that rejection happens only at a review was about a request waiting for the requester's answer. (source: "Once approved, the request is ordered")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 841 lines of JSON; 1 process(es), 6 leaves (0 agent), 7 states with composites;
- library: 21 generated files, 3129 lines; 15 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  PurchaseRequest->>role_requester: Request: asks request
  role_requester-->>PurchaseRequest: answers request
  PurchaseRequest->>role_manager: Review: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_requester: Answer: asks answer
  role_requester-->>PurchaseRequest: answers answer
  PurchaseRequest->>role_finance: Finance: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_requester: Order: asks order
  role_requester-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Answer —edited→ Review
  Note over PurchaseRequest: again: Finance —approved→ Order
```

