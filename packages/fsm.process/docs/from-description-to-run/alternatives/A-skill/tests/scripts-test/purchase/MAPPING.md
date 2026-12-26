# MAPPING

The source is mapped to one process, `PurchaseRequest/PurchaseRequest`. All quotes below are the source's words.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." / "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step, re-asked while what or why is blank |
| "Their manager reviews the request." / "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's decision: approve, reject, or send back with a question |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/AnswerQuestion` | a person's step (loop back to `ManagerReview`) |
| "When the amount is above 1000 euros, the finance team must also approve it" | `PurchaseRequest/CheckAmount` | a decision from data (parameter `financeThresholdEur`, default 1000) |
| "the finance team must also approve it after the manager does" / "Finance can approve or reject" / "they do not send requests back" | `PurchaseRequest/FinanceReview` | a person's decision, after the manager's, with no send-back |
| "Once approved, the request is ordered" / "whoever orders records the order number" | `PurchaseRequest/Order` | a person's step: the requester orders and records the number |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "what they want to buy, why" left blank | `FillIn` or `AnswerQuestion` asks again (unbounded: the requester may decline) |
| a send-back with a blank question, or no valid decision | `ManagerReview` asks again (unbounded: the manager may decline) |
| no valid finance decision | `FinanceReview` asks again (unbounded: finance may decline) |
| a blank order number | `Order` asks again (unbounded: the requester may decline) |
| the requester declines to fill in the request | `FillIn` `rejected` to the `rejected` end |
| the manager rejects or declines | `ManagerReview` `rejected` to the `rejected` end |
| the manager sends the request back | `ManagerReview` `sendBack` to `AnswerQuestion`, keeping the question |
| the requester resubmits, changed or not | `AnswerQuestion` `submitted` back to `ManagerReview` (the manager judges it) |
| the requester declines to answer | `AnswerQuestion` `rejected` to the `rejected` end |
| "When the amount is above 1000 euros" | `CheckAmount` `aboveThreshold` to `FinanceReview` |
| otherwise (1000 euros or less) | `CheckAmount` `withinThreshold` to `Order` |
| finance rejects or declines | `FinanceReview` `rejected` to the `rejected` end |
| whoever orders declines to order an approved request | `Order` `rejected` to the `rejected` end |
| loop: manager and requester over a question | `ManagerReview` `sendBack`, `AnswerQuestion` `submitted`, `ManagerReview` again; unbounded (the source sets no bound; the manager can approve or reject, the requester can decline) |
| end `ordered`: "A request ends when it is ordered" | every route in passes `ManagerReview` `approved`, above the threshold also `FinanceReview` `approved`, then `Order` `ordered` with `orderNumber` recorded |
| end `rejected`: "or when anyone rejects it" | every route in is a `rejected` event (a refusal or a declined form); no order number is recorded |

No sentence of the source is left out of scope apart from its title. The source states no "done when" beyond the two ends, names no outside resource (so there are no fakes), and has no conflict to order.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`); also "whoever orders" | `FillIn`, `AnswerQuestion`, `Order` | `submitted`, `rejected` (`FillIn`), `rejected` (`AnswerQuestion`), `ordered`, `rejected` (`Order`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sendBack`, `rejected` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| (check, decision, clock) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s outcome "the request has reached an end": the ends are `ordered` (from `Order`) and `rejected` (from `FillIn`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` or `Order`).
- "with orderNumber recorded when it is ordered": `Order` produces `orderNumber`, true on the `ordered` end; none is recorded on `rejected`.
