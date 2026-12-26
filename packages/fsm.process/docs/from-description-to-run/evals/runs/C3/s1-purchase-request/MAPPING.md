# MAPPING: purchase requests

One process, `PurchaseRequest`: one run is one request. Every step is a person's form, plus one decision on the amount. No agent, child process, wait or outside system, so there are no prompts, stand-ins or `fixtures/`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `FillRequest` | a person's step, asked again until all three are usable |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Review/ReviewRequest` | a person's choice with text; the question is needed only to send back |
| "A request sent back goes to the requester again, who answers the question by editing the request" | `Review/EditRequest` | a person's step, the form filled with the current request and showing the question |
| (engine) the review and its send-backs, steps 2 and 3 | `Review` | composite: its two states share `question` |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `CheckAmount` | a decision from data (`request.amount` against `financeThreshold`, default 1000) |
| "Finance can approve or reject; they do not send requests back." | `ApproveFinance` | a person's approval, no send-back |
| "Once approved, the request is ordered: whoever orders records the order number." | `OrderRequest` | a person's step recording the order number |

## Sentences that are not stages

| source | where |
| --- | --- |
| "Anyone on the team can ask to buy something for work." | who may start a run: the role `requester`. Checking team membership is not asked for. |
| "and then it goes back to the manager" | the transition `EditRequest` `resubmitted` to `ReviewRequest` |
| "A request ends when it is ordered or when anyone rejects it." | the ends `ordered` and `rejected` |

## Required contents

| item | carried by |
| --- | --- |
| "what they want to buy" | `request.item`, text, required |
| "why" | `request.reason`, text, required |
| "how much it costs (in euros)" | `request.amount`, a number from 0.01, cents allowed, required |
| "with a question" | `question`: the rule `sentBack` needs it, else the manager is asked again; shown in `EditRequest`, and to the manager on the next review |
| "the order number" | `orderNumber`, text, required by the rule `ordered` |
| the owner's "requester shown as the one who ended it" | `rejectedBy`, set by each rule `rejected`: `requester`, `manager`, `finance` or `buyer` |

Every later form shows the item, the reason and the amount of the latest version.

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the requester gives up, at the first form or after a send-back (owner, q1) | declining the form: `rejected`, `rejectedBy` = `requester`. The analysis calls this event `withdrawn`; the chart sends `rejected` itself, because the event that leaves the root names the end, and the owner wants no separate withdrawn end. |
| the manager rejects or declines the form | `rejected`, `rejectedBy` = `manager` (gap 1: refusing to approve is a rejection) |
| finance rejects or declines the form | `rejected`, `rejectedBy` = `finance` (gap 1) |
| the order cannot be placed, or the buyer declines (owner, q2) | declining the form: `rejected`, `rejectedBy` = `buyer`, no `orderNumber`; no route back, a new wish is a new run |
| the amount is at most 1000 euros | `withinLimit` to `OrderRequest`; exactly 1000 is not "above" (gap 2) |
| the amount is above 1000 euros | `aboveLimit` to `ApproveFinance`; it is the last rule, so nothing skips finance unless its amount read at most the threshold |
| an edit changes the amount | `CheckAmount` comes after the manager's approval, so it reads the approved amount (gap 3) |
| an item, reason, question or order number that is blank | the same form is asked again with a message; no route (gap 8) |
| loop: send-back, `ReviewRequest` `sentBack` to `EditRequest` `resubmitted` to `ReviewRequest` | no bound: the source gives none; the manager ends it by deciding, the requester by giving up (gap 6) |
| success | `ordered` |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `FillRequest`, `EditRequest` | `submitted`, `resubmitted`, `rejected` (`FillRequest`, `EditRequest`) |
| manager | `ReviewRequest` | `approved` (`ReviewRequest`), `sentBack`, `rejected` (`ReviewRequest`) |
| finance | `ApproveFinance` | `approved` (`ApproveFinance`), `rejected` (`ApproveFinance`) |
| buyer (assumed) | `OrderRequest` | `ordered`, `rejected` (`OrderRequest`) |
| (decision) | `CheckAmount` | `aboveLimit`, `withinLimit` |

## Goals

- `PurchaseRequest`: "the manager approved its latest version" (`ordered`): `Review`, whose only exit `approved` is the manager's, after the last edit.
- `PurchaseRequest`: "finance approved it too when its amount is above financeThreshold" (`ordered`): `CheckAmount` and `ApproveFinance`.
- `PurchaseRequest`: "orderNumber is recorded" (`ordered`): `OrderRequest`.
- `PurchaseRequest`: "rejectedBy names the role that ended it" (`rejected`): `FillRequest`, `Review`, `ApproveFinance`, `OrderRequest`, each its own role.
- `PurchaseRequest`: "no order number is recorded" (`rejected`): `OrderRequest` sets `orderNumber` only with `ordered`.
- `Review`: "the manager approved the latest version of request": `ReviewRequest`, reached again after every `EditRequest`.
- `Review`: "rejectedBy names who ended it": `ReviewRequest` (the manager), `EditRequest` (the requester).
- Action "fills in": `FillRequest`, requester. Action "reviews": `ReviewRequest`, manager. Action "answers the question by editing the request": `EditRequest`, requester. Action "must also approve": `ApproveFinance`, finance. Action "records the order number": `OrderRequest`, buyer.

## Readings to report

- `buyer` is an assumed name for "whoever orders"; it may be any person.
- `manager` is the requester's own manager; the chart names the role, and the host decides who holds it.
- The threshold is the start parameter `financeThreshold`, default 1000 euros.
- A rejection's reason is not required, since the source asks for none (gap 7).
- No departure from the tables: every rule is expressed in CEL.
- An edit may bring the amount under the threshold; the request then needs no finance approval. The rule cases pin the threshold at its default: 1000 stays within, 1000.01 goes to finance.
- Three generated smoke routes cannot be played: two need a small amount in the first form where the generator always answers with the large one, and one needs an answer the approval form's schema refuses. Their rules are proved by the cases.
