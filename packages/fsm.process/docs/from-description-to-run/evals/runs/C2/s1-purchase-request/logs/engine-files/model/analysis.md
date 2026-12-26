# Analysis: Purchase requests

Source: `source.md`, "Purchase requests". One run is one request.

## Cast

| role | what it does | sends | notes |
| --- | --- | --- | --- |
| requester | "fills in what they want to buy, why, and how much it costs (in euros)"; when sent a question, "answers the question by editing the request" | `submitted`, `resubmitted`, `declined` | **starts the run**: "Anyone on the team can ask to buy something for work" |
| manager | "Their manager reviews the request": "approves it, rejects it, or sends it back to the requester with a question" | `approved`, `rejected`, `sentBack` | the requester's manager ("their") |
| finance | "the finance team must also approve it after the manager does"; "can approve or reject; they do not send requests back" | `approved`, `rejected` | one role; one member's answer is the team's |
| orderer (assumed) | "whoever orders records the order number" | `ordered`, `declined` | the source names no job, only the act; see G3 |

No agent, service or outside system acts. No role is out of run.

## Data

| value | what | written by | read by |
| --- | --- | --- | --- |
| item | "what they want to buy" | requester (FillRequest, edited in AnswerQuestion) | manager, finance, orderer; requester when editing |
| reason | "why" | requester (same) | manager, finance, orderer; requester when editing |
| amount | "how much it costs (in euros)"; a number above 0, decimals allowed | requester (same) | manager, finance, orderer; the decision CheckAmount; requester when editing |
| question | what the manager asks: "sends it back to the requester with a question" | manager (ReviewRequest, on `sentBack` only, and then required) | requester (AnswerQuestion) |
| order number | "records the order number"; text, not empty | orderer (PlaceOrder) | the result of the run at `ordered` |

item, reason and amount are all required at every submission. The latest edited values replace the earlier ones and are what every later stage reads.

## Outside

None. The source names no system or resource. The purchase itself is made by the orderer outside the process; the run only records the order number.

## States

| state | kind | role | the source's words | events → target |
| --- | --- | --- | --- | --- |
| FillRequest | person's step (form: item, reason, amount) | requester | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `submitted` → ReviewRequest; `declined` → end `rejected` (q1) |
| ReviewRequest | person's step (choice, plus the question when sending back) | manager | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `approved` → CheckAmount; `rejected` → end `rejected`; `sentBack` → AnswerQuestion; form declined = `rejected` (G4) |
| AnswerQuestion | person's step (shows the question; form prefilled with item, reason, amount) | requester | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `resubmitted` → ReviewRequest; `declined` → end `rejected` (q1) |
| CheckAmount | decision on amount, threshold 1000 euros | (decision) | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `financeNeeded` (amount > 1000) → ApproveFinance; `withinLimit` (amount <= 1000) → PlaceOrder |
| ApproveFinance | person's step (choice of two; no send-back offered) | finance | "the finance team must also approve it"; "Finance can approve or reject; they do not send requests back." | `approved` → PlaceOrder; `rejected` → end `rejected`; form declined = `rejected` (G4) |
| PlaceOrder | person's step (form: order number) | orderer | "Once approved, the request is ordered: whoever orders records the order number." | `ordered` → end `ordered`; `declined` → end `rejected` (q2) |

## Ends

Source: "A request ends when it is ordered or when anyone rejects it."

- `ordered`: the order number is recorded; the manager approved the request as last edited; when its amount is above 1000 euros, finance approved it too.
- `rejected`: the manager or finance rejected the request, or (q1, q2) the requester or orderer declined their step; no order number is recorded. There is no separate withdrawn end.

No engine failure (`failed`, `timedOut`, `childFailed`) is routed: there are no agents, timers or children.

## Loops

- **Question loop**: ReviewRequest –`sentBack`→ AnswerQuestion –`resubmitted`→ ReviewRequest ("then it goes back to the manager"). No bound in the source. The manager ends it by approving or rejecting; the requester can also end it by declining (q1). Each round shows the manager's newest question and the latest values.
- **Unusable form**: a submission with a missing field, an amount that is not a number above 0, a send-back without a question, or an empty order number is not accepted; the same person is asked again in the same state until it is usable or declined.

There is no loop from finance: "they do not send requests back".

## Waits

None beyond waiting for each person's answer. The source gives no deadline, reminder or timer, so none is added.

## Gaps

Settled by the analyst (no route, bound or rule depends on the owner's answer, or the source settles it):

- **G3, who orders.** "whoever orders" names no job. Reading: a role named by its act, `orderer`, marked assumed.
- **G4, manager or finance declines the form instead of choosing.** Reading: the same as `rejected`; refusing the request is the decline the source gives them.
- **G5, exactly 1000 euros.** "above 1000 euros" is strict: 1000 goes straight to ordering, 1000.01 goes to finance.
- **G6, which amount counts.** The requester may change the amount while "editing the request". Reading: the threshold is read after the manager's approval, on the latest amount, so an edit across 1000 changes the route.
- **G7, step 5 "Once approved".** Up to 1000 euros it means the manager's approval; above it, the finance approval as well, since step 4 ("must also approve") is more specific.
- **G8, answering without changing the fields.** The answer is given "by editing the request", so there is no separate answer field; the requester puts it in the request (usually the reason). A resubmission with nothing changed is accepted; the manager judges it.
- **G9, a rejection's reason and telling the requester.** The source asks for neither; neither is added.

Out of scope: nothing. "Anyone on the team can ask to buy something for work" adds no stage; it says who may start the run, and membership is not checked.

## Answers

The owner gave both answers as assumptions: the source's text does not state them.

- **q1** (owner, accepting the recommendation): if the requester gives up, on the first form or when asked a question, the request ends as rejected, with no separate withdrawn end. Decides `declined` → end `rejected` in FillRequest and AnswerQuestion.
- **q2** (owner, accepting the recommendation): whoever orders can decline, and the request ends as rejected with no order number. It does not go back to the requester or the manager; if the need remains, the requester makes a new request (a new run). Decides `declined` → end `rejected` in PlaceOrder.
