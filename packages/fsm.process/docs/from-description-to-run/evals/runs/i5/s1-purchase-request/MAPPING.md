# MAPPING — Purchase requests

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, `Purchase`, no children, no agent states.

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | `Purchase` (root) | process; the requester is the starter (form addressee role `requester`) |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | a person's step: form `request` (`item`, `reason`, `amountEur`), output `request` |
| 1a | — item / why / cost: one field each of `request` | `Request` → var `request.item`, `request.reason`, `request.amountEur` | content of the request |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Approval/Manager` | a person's decision with text: form `review` (`decision`: approve / reject / sendBack, `question`) |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Approval` exits `sendBack` → `Request` (form pre-filled, question as message) → `Approval/Manager` | loop (person-driven, unbounded) |
| 4 | "When the amount is above 1000 euros, …" | `Approval/Threshold` | a decision from data: `amountEur > 1000` → `large`, else `small` |
| 4a | "… the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back." | `Approval/Finance` | a person's step: form `finance` (`approval`) |
| 4b | (engine) one exit for every approval ("Once approved") | `Approval/Approved` | pass-through, sends `approved` |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step: form `order` (`orderNumber`), addressee role `purchasing` |
| 6 | "A request ends when it is ordered or when anyone rejects it." | root ends `ordered`, `reject` | ends |

## Ends

- `ordered` — `Order` recorded an order number (var `orderNumber`).
- `reject` — the manager (`Manager:reject`) or finance (`Finance:reject`) rejected; var `rejectedBy` = `manager` / `finance`.
- Declined forms (the source is silent):
  - `Request` declined → `withdrawn` (the requester drops their own request; new end, no approver ever acts).
  - `Manager` / `Finance` declined → `reject` (an approver who will not act does not approve; the source's own end for a non-approval). `managerDecision` / `financeDecision` = `declined` tells it apart.
  - `Order` declined → `cancelled` (the approved request is not ordered; new end).

## Loops

- Send-back: `Approval/Manager:sendBack` → `Request` → `Approval/Manager`. Unbounded (person-driven). Tested with an edit (`sendback-ordered`) and with an unchanged resubmission sent back twice (`sendback-unchanged`).

## Outside resources

None. The ordering system ("whoever orders") is a person's form; the order number is recorded as a variable. No fixtures.

## Goals

`Purchase` outcome: "The request is ordered with an order number, or rejected (by the manager or finance), or withdrawn / not ordered."
- The request names item, reason, amount → `Request`.
- The manager decided → `Approval/Manager`.
- Above 1000 €, finance also decided → `Approval/Threshold` + `Approval/Finance`.
- An approved request leaves through one event → `Approval/Approved`.
- The order number is recorded → `Order`.

`Approval` outcome: "The request is approved by every approver its amount needs, rejected, or sent back with a question."
- approved by the manager → `Manager`; by finance when above 1000 → `Threshold`, `Finance`; single exit → `Approved`; sent back → `Manager`.
