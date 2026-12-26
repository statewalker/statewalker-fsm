# Purchase requests: model of the source

All people and one amount rule: no agent, no child process, no timer, no outside call. A run handles one request.

## Cast

| role | what it does | source | notes |
| --- | --- | --- | --- |
| requester | fills in the request; answers the manager's question by editing it | "Anyone on the team can ask to buy something for work."; "The requester fills in…"; "goes to the requester again, who answers the question by editing the request" | starts the run |
| manager | reviews: approves, rejects or sends back with a question | "Their manager reviews the request." | the requester's own manager |
| finance | approves or rejects requests above 1000 euros, after the manager | "the finance team must also approve it after the manager does" | any member of the team; never sends back |
| orderer | orders and records the order number | "whoever orders records the order number" | a separate role any person may hold, not tied to the requester, the manager or finance (`q1`) |

Out of run: none. Nobody outside the run is waited for or handed an end.

## Data

| value | written by | read by | source |
| --- | --- | --- | --- |
| `item` (what; text, required) | requester, in Request and Revise | manager, finance, orderer; Revise (prefilled) | "what they want to buy" |
| `reason` (why; text, required) | requester, in Request and Revise | manager, finance, orderer; Revise (prefilled) | "why" |
| `amount` (euros; number, required) | requester, in Request and Revise | manager, finance, orderer; CheckAmount; Revise (prefilled) | "how much it costs (in euros)" |
| `question` (text, required when sending back) | manager, in ManagerReview | requester, in Revise | "sends it back to the requester with a question" |
| `orderNumber` (text, required) | orderer, in Order | the run's result | "records the order number" |
| who stopped the request (role) and why (the cause, with the person's comment when given) | the step that ends the run: Request, ManagerReview, Revise, FinanceReview, Order | the run's result at `rejected` | owner's answer `q2`: "the result says who stopped it and why" |

The latest edit replaces the earlier `item`, `reason`, `amount`; every later reader sees the latest values.

## Outside

None the process acts on. The order itself is placed by a person, outside the run ("whoever orders records the order number"): the process only receives the order number. It calls no shop, no purchasing system and no email.

## States

| state | kind | role | source's words | events → where |
| --- | --- | --- | --- | --- |
| Request | person's step (form) | requester | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `submitted` → ManagerReview; declined (`withdrawn`) → end `rejected` |
| ManagerReview | person's step (review, three choices) | manager | "The manager approves it, rejects it, or sends it back to the requester with a question." | `approved` → CheckAmount; `rejected` → end `rejected`; `sentBack` (with `question`) → Revise; declined → end `rejected` |
| Revise | person's step (form, prefilled with the request, showing the question) | requester | "who answers the question by editing the request, and then it goes back to the manager" | `resubmitted` → ManagerReview; declined (`withdrawn`) → end `rejected` |
| CheckAmount | decision (code): latest `amount` > 1000 | (decision) | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `financeNeeded` (amount > 1000) → FinanceReview; `withinLimit` (amount ≤ 1000) → Order |
| FinanceReview | person's step (approval, two choices) | finance | "Finance can approve or reject; they do not send requests back." | `approved` → Order; `rejected` → end `rejected`; declined → end `rejected` |
| Order | person's step (form) | orderer | "Once approved, the request is ordered: whoever orders records the order number." | `ordered` (with `orderNumber`) → end `ordered`; declined (`cancelled`) → end `rejected` |

Notes:
- Request and Revise are separate: Revise also shows the question and the current values, and follows a different event.
- FinanceReview must offer no send-back.
- Usable values: `item`, `reason`, `question` and `orderNumber` not blank; `amount` a positive number. These are constraints of the form fields, not stages.

## Ends

"A request ends when it is ordered or when anyone rejects it."

| end | what must hold | routes in |
| --- | --- | --- |
| `ordered` | The manager approved the latest version of the request; finance approved it too when its amount is above 1000 euros; the order number is recorded. | Order |
| `rejected` | The manager or finance rejected the request, or a person declined their step; the result says who stopped it (the role) and why (the cause: `rejected`, `declined`, `withdrawn`, `cancelled`, with the comment when given); no order number is recorded. | Request, ManagerReview, Revise, FinanceReview, Order |

Engine failures (`failed`, `timedOut`, `childFailed`): none needed; there is no agent, timer or child.

## Loops

| loop | source | bound |
| --- | --- | --- |
| ManagerReview → `sentBack` → Revise → `resubmitted` → ManagerReview | "A request sent back goes to the requester again … and then it goes back to the manager." | No limit (`q3`). The manager can end it at any review by approving or rejecting; the requester can end it by declining (`q2`). |

No loop from finance: "they do not send requests back".

A round may repeat exactly (the same question, the same edit) and must still work.

## Waits

None beyond each person's form. The source gives no deadline, reminder or timer (Gap 1).

## Answers

- `q1`: a separate `orderer` role that any person may hold, not tied to the requester, the manager or finance. Whose: owner. Decides the role of Order.
- `q2`: a withdrawal, a reviewer declining to act, or an order not placed ends the request as `rejected`, and the result says who stopped it and why; no third end. Whose: owner. Decides the decline route of Request, ManagerReview, Revise, FinanceReview and Order, and the result at `rejected`.
- `q3`: no limit on send-backs; the manager can end the exchange at any review by approving or rejecting. Whose: owner. Decides the loop ManagerReview → Revise → ManagerReview.

## Gaps

1. **No deadlines.** Reading: each form waits until answered; a deadline would add a rule the source does not ask for. Not asked.
2. **Exactly 1000 euros.** "above 1000 euros" is strict: 1000 goes straight to Order, 1000.01 goes to finance. Settled by the source.
3. **The amount changes in an edit.** The check runs after the manager's approval, so it reads the latest amount: raised above 1000, finance is needed; lowered to 1000 or less, it is not. Settled by "after the manager does".
4. **"must also approve it" and "Once approved".** Approved means by the manager, and also by finance when the amount is above 1000. No conflict.
5. **"answers the question by editing the request".** The answer is the edited request; there is no separate answer field. Resubmitting unchanged values is accepted: the manager judges whether the question is answered.
6. **Reason for a rejection.** The source does not ask for one. Reading: an optional comment, never required; the result's "why" (`q2`) is then the cause alone.
7. **The same person in two roles** (a manager requesting, a finance member requesting). The source sets no rule. Reading: none is enforced; roles are addressed, not people.

Out of scope: no sentence. "Anyone on the team can ask to buy something for work." is not a stage: it says who may start the run (Cast, requester); team membership is not checked by the process.
