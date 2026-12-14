# Purchase requests → `Purchase`

Source: `evals/scenarios/s1-purchase-request/source.md`.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | `Purchase` (root) | process scope; the requester is whoever starts it |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | a person's step (form `details`: item, reason, amount in EUR) |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Approval/Manager` | a person's decision with text (form `decide`: decision approve / reject / sendBack + question) |
| 2a | (engine) "sends it back … with a question": a send-back without a question cannot be answered | `Manager` → `Manager` on `unusable` | asked until given (loop) |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Request` (re-entered on `sendBack`, form pre-filled, question in the message) → `Approval/Manager` | loop (send-back) |
| 4 | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Approval/Route` | a decision from data (`amount > 1000` → `large`, else `small`) |
| 4a | "Finance can approve or reject; they do not send requests back." | `Approval/Finance` | a person's decision (form `finance`, kind `approval`) |
| 4b | (engine) "Once approved" — manager-only and manager+finance approvals both lead to the order | `Approval/Approved` | pass-through leaf sending `approved` |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step (form `order`: order number) |
| 6 | "A request ends when it is ordered or when anyone rejects it." | ends `ordered`, `reject` | — |

## Ends

- `ordered` — `Order` records the order number.
- `reject` — the manager (`Manager:reject`) or finance (`Finance:reject`) rejects.
- `cancelled` — any form declined (`Request`, `Manager`, `Finance`, `Order`). The source does not name it; patterns.md: every form can be declined → a `cancelled` end.

## Loops

- Send-back: `Manager:sendBack` → `Request` → `Approval/Manager` (unbounded: a person drives it; the source sets no limit).
- Asked until given: `Manager` with `sendBack` and an empty question → `unusable` → `Manager` again, reason in the form message.

## Outside resources

None. The order itself ("is ordered") happens outside the process; the process records only the order number the orderer enters. No fixtures.

## Goals

`Purchase` outcome: "The request is ordered with an order number, or rejected, or cancelled."
- A described request (item, reason, amount) → `Request`.
- The approvals the amount needs, or a rejection → `Approval`.
- An order number for an approved request → `Order`.

`Approval` outcome: "The request is approved by the manager (and by finance above 1000 EUR), rejected, sent back with a question, or cancelled."
- Manager's decision / question → `Manager`.
- Whether finance must approve → `Route`.
- Finance's decision above 1000 EUR → `Finance`.
- One `approved` exit for both approval chains → `Approved`.

## Decisions on ambiguity

- "above 1000 euros": strictly greater; exactly 1000 needs only the manager (path `boundary-1000`).
- Who orders and who is in finance: roles `orderer` and `finance` as form addressees; the requester and manager are roles `requester`, `manager`.
- Declines: each form's decline ends the request `cancelled`.
- A send-back with an empty question is returned to the manager (`unusable`) instead of reaching the requester without a question.
