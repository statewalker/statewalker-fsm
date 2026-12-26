# MAPPING

Source: `source.md`, "Purchase requests". One run of `PurchaseRequest` is one request.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest` | who starts a run; no stage, membership is not checked |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `FillRequest` | a person's step (form: `item`, `reason`, `amount`), asked again until complete |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ReviewRequest` | a person's choice with text; a send-back needs its question |
| "A request sent back goes to the requester again, who answers the question by editing the request" | `AnswerQuestion` | a person's step (shows the question, form pre-filled with the request); the answer is the edit, so there is no answer field |
| "and then it goes back to the manager" | `AnswerQuestion` `resubmitted` to `ReviewRequest` | the loop's way back |
| "When the amount is above 1000 euros" | `CheckAmount` | a decision from data: `amount` above `financeThreshold` (default 1000) |
| "the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back." | `ApproveFinance` | a person's choice of two, no send-back offered |
| "Once approved, the request is ordered: whoever orders records the order number." | `PlaceOrder` | a person's step (form: `orderNumber`); the purchase itself is made outside the run |
| "A request ends when it is ordered or when anyone rejects it." | ends `ordered`, `rejected` | the root's two ends |

## Required contents

| item | carried by |
| --- | --- |
| "what they want to buy" | `item`: required in the forms of `FillRequest` and `AnswerQuestion`; shown to manager, finance and orderer |
| "why" | `reason`: the same |
| "how much it costs (in euros)" | `amount`: the same, a number from 0.01 |
| "a question" | `question`: required by the `sentBack` rule of `ReviewRequest`, shown in `AnswerQuestion` |
| "the order number" | `orderNumber`: required in the form of `PlaceOrder`, an output of the root |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the manager's question | `ReviewRequest` `sentBack` to `AnswerQuestion`, `resubmitted` back to `ReviewRequest` (loop, unbounded in the source: the manager ends it by approving or rejecting, the requester by declining) |
| a resubmission with nothing changed | accepted; the manager judges it |
| an answer of spaces only, a send-back without a question | the same form is asked again with a note (loop, unbounded: the person may decline) |
| an amount edited across the threshold | `CheckAmount` reads the latest `amount`, after the manager's approval |
| exactly 1000 euros | "above" is strict: `withinLimit`, no finance |
| step 5 "Once approved" and step 4 "must also approve" | above the threshold both decide one case: step 4 is the more specific, so finance's approval is needed before `PlaceOrder` |
| the manager or finance rejects | `rejected` end, `status` `rejectedByManager` or `rejectedByFinance` |
| the manager or finance declines the form | the same as their reject (assumed) |
| the requester declines either form | `rejected` end, `status` `withdrawn` (owner's answer q1: no separate withdrawn end) |
| the orderer declines | `rejected` end, `status` `cancelled`, no `orderNumber` (owner's answer q2: it does not go back) |
| success | `ordered` end, `status` `ordered` |
| a rejection's reason, telling the requester, deadlines | the source asks for none; none added |
| (engine) `status` | tells apart the causes that share the `rejected` end |

Outside resources: none. Agent states: none, so no prompts, stand-ins or fixtures.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `FillRequest`, `AnswerQuestion` | `submitted`, `resubmitted`, `rejected` |
| manager | `ReviewRequest` | `approved`, `sentBack`, `rejected` |
| finance | `ApproveFinance` | `approved`, `rejected` |
| orderer (assumed) | `PlaceOrder` | `ordered`, `rejected` |
| (decision) | `CheckAmount` | `financeNeeded`, `withinLimit` |

## Goals

- "orderNumber holds the order's number" (`ordered`): `PlaceOrder`.
- "the manager approved the request as last edited" (`ordered`): `ReviewRequest`, the only way on to `CheckAmount`, entered again after every edit in `AnswerQuestion`; the request itself comes from `FillRequest`.
- "finance approved it too when its amount is above financeThreshold" (`ordered`): `CheckAmount` and `ApproveFinance`.
- "status names who ended it" (`rejected`): `FillRequest`, `AnswerQuestion`, `ReviewRequest`, `ApproveFinance`, `PlaceOrder`, each on its own `rejected`.
- "there is no orderNumber" (`rejected`): `PlaceOrder` alone writes it, on `ordered` only.
- Action "records the order number": `PlaceOrder`, the orderer.
