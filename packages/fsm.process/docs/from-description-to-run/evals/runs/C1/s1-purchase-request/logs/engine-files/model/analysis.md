# Analysis: Purchase requests

One run carries one request, from the requester's form to an order number or a rejection. All steps are done by people, plus one decision on the amount. There is no agent work, child process, timer or outside system.

## Cast

| role | what it does | source |
|---|---|---|
| `requester` | **starts the run**; fills in the request; answers the manager's question by editing it | "Anyone on the team can ask to buy something for work"; "The requester fills in what they want to buy, why, and how much it costs"; "answers the question by editing the request" |
| `manager` | reviews every request: approves, rejects, or sends back with a question | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question" |
| `finance` | approves or rejects requests above 1000 euros, after the manager | "the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back" |
| `buyer` (assumed name) | orders the approved request and records the order number | "whoever orders records the order number" |

`out of run`: none. The source waits for nobody outside these roles and hands neither end to anyone.

## Data

| value | content | written by | read by | source |
|---|---|---|---|---|
| `item` | what to buy; text, required | requester (`FillRequest`) | manager, finance, buyer; requester when editing | "what they want to buy" |
| `reason` | why; text, required | requester (`FillRequest`) | manager, finance, buyer; requester when editing | "why" |
| `amount` | cost in euros; positive number, required, decimals allowed | requester (`FillRequest`) | manager, finance, buyer; the decision `CheckAmount`; requester when editing | "how much it costs (in euros)" |
| `question` | the manager's question; text, required when sending back, otherwise not written | manager (`ReviewRequest`) | requester, on the visit after a send-back; manager, on the next review | "sends it back to the requester with a question" |
| `orderNumber` | the order's number; non-empty text | buyer (`OrderRequest`) | the end `ordered` | "records the order number" |

- The threshold, 1000 euros, is a fixed rule: "above 1000 euros".
- `item`, `reason` and `amount` keep their last submitted values: editing starts from them, and every later stage reads the edited ones.
- `question` is absent on the first visit to `FillRequest`; each send-back replaces it.

## Outside

None. The order is placed by a person outside the process; the run only receives the number: "whoever orders records the order number".

## States

| state | kind | role | source's words | events and where they lead |
|---|---|---|---|---|
| `FillRequest` (initial) | person's step (form: `item`, `reason`, `amount`; on a later visit prefilled, with `question` shown) | requester | "The requester fills in what they want to buy, why, and how much it costs (in euros)"; "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager" | `submitted` → `ReviewRequest`; `withdrawn` (the form is declined) → end `rejected` (q1) |
| `ReviewRequest` | person's step (review: shows the request, and the earlier `question` if any) | manager | "The manager approves it, rejects it, or sends it back to the requester with a question" | `approved` → `CheckAmount`; `sentBack` (needs a non-empty `question`) → `FillRequest`; `rejected` (also when the form is declined) → end `rejected` |
| `CheckAmount` | decision on `amount` | none (decision) | "When the amount is above 1000 euros, the finance team must also approve it after the manager does" | `financeNeeded` (`amount` > 1000) → `ReviewFinance`; `financeNotNeeded` (`amount` <= 1000) → `OrderRequest` |
| `ReviewFinance` | person's step (review: shows the request; no send-back choice) | finance | "Finance can approve or reject; they do not send requests back" | `approved` → `OrderRequest`; `rejected` (also when the form is declined) → end `rejected` |
| `OrderRequest` | person's step (form: `orderNumber`; shows the request) | buyer | "Once approved, the request is ordered: whoever orders records the order number" | `ordered` (needs a non-empty `orderNumber`) → end `ordered`; `rejected` (the form is declined) → end `rejected` (q2) |

`FillRequest` serves steps 1 and 3: same role, same fields, same next state. An edit may leave some fields unchanged.

Routes to cover:

1. At most 1000 euros, approved, ordered.
2. Above 1000 euros, approved by manager and finance, ordered.
3. Exactly 1000 euros: no finance.
4. Sent back, edited, approved, ordered.
5. Sent back, with the edit moving the amount across 1000: the edited amount decides.
6. Rejected by the manager.
7. Rejected by finance.
8. Withdrawn by the requester, on the first visit and after a send-back.
9. Declined at ordering.

## Ends

| end | what must hold | source |
|---|---|---|
| `ordered` | the manager approved the request as last edited; finance approved it too when `amount` > 1000; `orderNumber` is recorded | "A request ends when it is ordered"; "Once approved, the request is ordered: whoever orders records the order number" |
| `rejected` | the manager or finance rejected it, or the requester or buyer declined their form (q1, q2); no `orderNumber` is recorded | "or when anyone rejects it" |

Engine failures (`failed`, `timedOut`, `childFailed`): none routed, as there are no agents, timers or children.

## Loops

| loop | bound or who ends it | source |
|---|---|---|
| `ReviewRequest` –`sentBack`→ `FillRequest` –`submitted`→ `ReviewRequest` | no limit; the manager ends it by approving or rejecting, the requester by withdrawing (q3) | "sends it back to the requester with a question"; "then it goes back to the manager" |

Finance opens no loop: "they do not send requests back". An incomplete form is refused by its required fields and is not a loop of the process.

## Waits

None beyond waiting for each person's form. The source gives no deadline, timer or outside reply.

## Answers

The owner answered all three questions, each as recommended. `q1` and `q2` are the owner's assumptions, since the text does not cover them; for `q3` the owner notes that the text sets no limit.

| id | the answer that holds | whose | what it decides |
|---|---|---|---|
| `q1` | A request the requester gives up on ends as rejected; there is no separate "withdrawn" end. | owner | `FillRequest`: `withdrawn` → end `rejected`, on the first visit and after a send-back |
| `q2` | When an approved request cannot be ordered, the person ordering declines it and it ends as rejected. If the item is still needed, the requester can make a new request. | owner | `OrderRequest`: `rejected` → end `rejected`; no retry and no new end |
| `q3` | No limit on send-backs: the manager ends the exchange by approving or rejecting. | owner | the loop `ReviewRequest` → `FillRequest` → `ReviewRequest` has no counter and no bound |

## Gaps

None is open; these are the readings taken without asking.

| id | open point | reading taken, and why |
|---|---|---|
| G4 | "whoever orders" names no role. | A role named by its act, `buyer` (assumed). It changes no route or rule. |
| G5 | Which amount counts when an edit changes it. | The last submitted one: the check comes "after the manager does" approve, so after all edits. |
| G6 | Exactly 1000 euros. | No finance approval: "above 1000 euros" excludes 1000. Settled by the source. |
| G7 | "Once approved" could mean the manager's approval alone. | Above 1000 euros it means both approvals; the more specific sentence wins: "finance team must also approve it". |
| G8 | A manager or finance member closes the review without a verdict. | It counts as `rejected`: neither step has another negative answer in the source, and a send-back needs a question. |
| G9 | The source asks for no reason with a rejection. | None is required. |
| G10 | The requester resubmits without changing anything. | It is accepted and goes to the manager, who judges whether the question is answered. |
| G11 | No deadline for any person. | None is added; the run waits. |

Out of scope: no sentence. "Anyone on the team can ask to buy something for work" is carried by the `requester` role; the process does not check team membership or who manages whom.
