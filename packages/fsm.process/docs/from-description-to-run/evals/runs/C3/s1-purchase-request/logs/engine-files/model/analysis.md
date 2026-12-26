# Purchase requests: model of the source

One run handles one request. Every stage is a person's step, plus one decision on the amount. There is no agent work, child process, timer or outside call.

## Cast

| role | what it does | the source's words | sends |
|---|---|---|---|
| requester | **starts the run**; fills in the request; edits it when it is sent back | "Anyone on the team can ask to buy something for work"; "The requester fills in what they want to buy, why, and how much it costs"; "answers the question by editing the request" | `submitted`, `resubmitted`, `withdrawn` |
| manager | reviews each version of the request | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `approved`, `rejected`, `sentBack` |
| finance | second approval, for amounts above 1000 euros | "the finance team must also approve it after the manager does"; "Finance can approve or reject; they do not send requests back" | `approved`, `rejected` |
| buyer (assumed name) | orders the approved request and records the order number | "whoever orders records the order number" | `ordered`, `rejected` |

- Out of run: none. The source names no outside party to wait for or hand an end to.
- The manager is the requester's own ("Their manager"); the chart names the role only.

## Data

| value | meaning | written by | read by |
|---|---|---|---|
| `item` | "what they want to buy"; text, required | requester (`FillRequest`, `EditRequest`) | manager, finance, buyer; requester when editing |
| `reason` | "why"; text, required | requester (`FillRequest`, `EditRequest`) | manager, finance, buyer; requester when editing |
| `amount` | "how much it costs (in euros)"; a number above 0, decimals allowed, required | requester (`FillRequest`, `EditRequest`) | manager, `CheckAmount`, finance, buyer; requester when editing |
| `question` | "sends it back to the requester with a question"; text, required on `sentBack` only | manager (`ReviewRequest`) | requester (`EditRequest`); the manager on the next review |
| `orderNumber` | "records the order number"; text, required on `ordered` | buyer (`OrderRequest`) | the end `ordered` (the run's result) |
| `rejectedBy` | the role that ended the request: `requester`, `manager`, `finance` or `buyer`; the owner wants "the requester shown as the one who ended it" (q1), kept the same way for every role | the state whose event leads to `rejected` (code, from the event; nobody types it) | the end `rejected` (the run's result) |

`EditRequest` starts from the current `item`, `reason` and `amount`, and shows `question`. Its edits replace the earlier values, so every later stage reads the latest version. The answer is the edited request itself ("answers the question by editing the request"): there is no separate answer field.

## Outside

None. Ordering is done by a person outside the process; the process only records "the order number". The source names no purchasing system, email or tracker.

## States

| state | kind | role | the source's words | events and where each leads |
|---|---|---|---|---|
| `FillRequest` (first) | person's step | requester | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `submitted` → `ReviewRequest`; `withdrawn` (form declined) → end `rejected`, `rejectedBy` = `requester` (q1) |
| `ReviewRequest` | person's step | manager | "The manager approves it, rejects it, or sends it back to the requester with a question." | `approved` → `CheckAmount`; `rejected` → end `rejected`; `sentBack` (needs `question`) → `EditRequest`; form declined counts as `rejected` (gap 1) |
| `EditRequest` | person's step | requester | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `resubmitted` → `ReviewRequest`; `withdrawn` (form declined) → end `rejected`, `rejectedBy` = `requester` (q1) |
| `CheckAmount` | decision (engine; reads `amount`, threshold 1000) | (decision) | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `aboveLimit` (`amount` > 1000) → `ApproveFinance`; `withinLimit` (`amount` <= 1000) → `OrderRequest` |
| `ApproveFinance` | person's step | finance | "Finance can approve or reject; they do not send requests back." | `approved` → `OrderRequest`; `rejected` → end `rejected`; form declined counts as `rejected` (gap 1); no `sentBack` |
| `OrderRequest` | person's step | buyer | "Once approved, the request is ordered: whoever orders records the order number." | `ordered` (needs `orderNumber`) → end `ordered`; `rejected` (form declined, or the order cannot be placed) → end `rejected`, `rejectedBy` = `buyer`, no `orderNumber` (q2) |

## Ends

"A request ends when it is ordered or when anyone rejects it."

| end | what must hold |
|---|---|
| `ordered` | The manager approved the latest version of the request; when `amount` is above 1000, finance approved it too; `orderNumber` is recorded. |
| `rejected` | Someone refused the request: the manager, finance or the buyer rejected it, or the requester gave up on it (event `withdrawn`; not a separate end). `rejectedBy` names which of them ended it. No order number is recorded. |

No engine failure ends (`failed`, `timedOut`, `childFailed`): the process has no agent, timer or child.

## Loops

| loop | route | bound |
|---|---|---|
| send-back | `ReviewRequest` –`sentBack`→ `EditRequest` –`resubmitted`→ `ReviewRequest` | The source sets no number. The manager ends it by approving or rejecting; the requester can end it by giving up (`withdrawn` → end `rejected`, q1). |

Finance starts no loop: "they do not send requests back".

## Waits

None beyond waiting for each person to answer their form. The source gives no deadline, reminder or timer.

## Gaps

Settled from the source, not asked (the points asked of the owner are in `## Answers`):

1. **The manager or finance declines the form instead of choosing.** Reading: the same as rejecting, with `rejectedBy` naming that role; refusing to approve is a rejection, and it is an end the source names.
2. **Exactly 1000 euros.** "above 1000 euros" is strict: 1000 goes straight to ordering, 1000.01 goes to finance.
3. **The amount changes in an edit.** `CheckAmount` runs after the manager's approval, so it reads the amount the manager approved, not the first one.
4. **"Once approved"** means every approval needed: the manager's alone up to 1000, the manager's and then finance's above.
5. **Who orders** is unnamed ("whoever orders"). Reading: a separate role, `buyer` (assumed), named by its act; it may be any person.
6. **Number of send-backs.** The source sets no limit and gives the decision to the manager each time, so none is added.
7. **A reason for a rejection** is not asked for by the source, so none is required.
8. **Unusable values** (an empty text, an amount that is not a number above 0). Reading: the form does not accept them, as the source needs all three facts; this adds no route.

Sentences that are not stages:

- "Anyone on the team can ask to buy something for work." says who may start a run; it is carried by the `requester` role. Checking team membership is not asked for.
- Out of scope: none. No sentence exists only for the source's own runtime.

## Answers

- **q1** (owner): a requester who gives up, at the first form or after a send-back, ends the request as `rejected`, "with the requester shown as the one who ended it"; "no separate 'withdrawn' outcome". Decides `withdrawn` of `FillRequest` and `EditRequest`, the end `rejected`, and the value `rejectedBy`.
- **q2** (owner): an approved request that cannot be ordered, or that the buyer declines to order, ends as `rejected`, "with no order number", because "a request that will never be ordered should not stay open". Decides `rejected` of `OrderRequest`. "If the item is still wanted in another form, the requester makes a new request": that is a new run, so no route leads back from `OrderRequest`.
