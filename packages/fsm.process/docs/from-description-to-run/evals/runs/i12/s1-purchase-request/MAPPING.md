# MAPPING: Purchase requests → `PurchaseRequest`

One process, `PurchaseRequest`, no children, no agent states (every step is a person's form or a data decision).

## Stages

| # | Source (quoted) | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | `PurchaseRequest` (root) | process | Who may start it is out of run: any team member starts the run; the form is addressed to role `requester`. |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | a person's step (form `request`, `questions`) | Fields `item`, `reason` (strings, `minLength: 1`), `amount` (number, `minimum: 0`, euros). Output variable `request` = `{ item, reason, amount }`. |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Approval/Manager` | a person's step (form `review`, `questions` with a `decision` enum `approve`/`reject`/`sendBack` plus an optional `question`) | One of N plus text (patterns.md). Events `approve`, `rejected`, `sendBack`. |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Approval` exit `sendBack` → `Request` → `Approval/Manager` | loop (a person drives it, unbounded) | The question travels as `facts.reason` and as variable `question`; the `request` form reopens pre-filled with the previous request and shows the question as its message. The source sets no bound: a person drives the loop, so it stays unbounded. |
| 3a | "sends it back … with a question" | `Approval/Manager` → `unclear` → `Approval/Manager` | (engine) asked-until-given loop | A send-back without a question (empty or spaces) is not usable: the trigger re-asks the manager with a note ("Write the question …"). |
| 4 | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Approval/Amount` | a decision from data | `amount > 1000` → `above` → `Finance`; `amount <= 1000` → `within` → `Approved`. Exactly 1000 is not above (path `boundary-1000`). Output `route` (`finance`/`manager`), not required. |
| 4a | "Finance can approve or reject; they do not send requests back." | `Approval/Finance` | a person's step (form `finance`, `approval`) | Events `approve`, `rejected`; no send-back event exists. Role `finance`. |
| 4b | (all approvals reached) | `Approval/Approved` | (engine) pass-through | One exit `approved` for both inner approval routes (chart.md, composites). |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step (form `order`, `questions`) | The source gives ordering to no one: role `purchaser` (patterns.md). A person acting in an outside system and reporting back: a form recording `orderNumber` (`minLength: 1`), no agent, no fake. |

## Ends

| End (root event) | Source | Routes into it | What the source requires of it, and the check |
| --- | --- | --- | --- |
| `ordered` | "A request ends when it is ordered" | `Order` → `ordered` | An order number is recorded: `orderNumber` set (form field `minLength: 1`), `status: "ordered"`. Paths check `vars.orderNumber`. |
| `rejected` | "or when anyone rejects it" | `Approval/Manager` → `rejected` (reject or declined form); `Approval/Finance` → `rejected` (reject or declined form); `Request` → `rejected` (requester declines the form: `status: "withdrawn"`); `Order` → `rejected` (purchaser declines: `status: "notOrdered"`) | Someone rejected it: `status` says how (`rejected` with `rejectedBy: manager \| finance`, `withdrawn`, `notOrdered`). Paths check `vars.status` and `vars.rejectedBy`. |

## "Otherwise" / "if not"

- Manager does not approve → `rejected` (end) or `sendBack` (loop). Both named by the source.
- Amount not above 1000 → no finance step (`within` → `Approved`).
- Finance does not approve → `rejected` (end). No send-back: "they do not send requests back".

## Loops

- Manager send-back ↔ requester edit (row 3): unbounded, a person drives it. Paths: `sendback-answered` (edited, then approved), `sendback-unchanged` (same request resubmitted twice, then rejected).
- Send-back without a question (row 3a, engine): asked until given. Path `sendback-no-question` (the same unusable answer twice, then a usable one).

## Declines (every form can be declined; patterns.md "Declines")

The source has one non-success end, `rejected`; every decline goes there.

| Form | Who | Goes to | Variable |
| --- | --- | --- | --- |
| `request` | requester | `rejected` | `status: "withdrawn"` |
| `review` | manager (an approver who declines rejects) | `rejected` | `status: "rejected"`, `rejectedBy: "manager"`, `managerDecision: "declined"` |
| `finance` | finance (an approver who declines rejects) | `rejected` | `status: "rejected"`, `rejectedBy: "finance"`, `financeDecision: "declined"` |
| `order` | purchaser (could not go on) | `rejected` | `status: "notOrdered"` |

## People

| Person | Asking state | Role (addressee) |
| --- | --- | --- |
| requester ("anyone on the team") | `Request` | `requester` |
| manager ("their manager") | `Approval/Manager` | `manager` |
| finance team | `Approval/Finance` | `finance` |
| "whoever orders" | `Order` | `purchaser` (named after the act) |

## Outside resources

- The supplier / ordering system: outside the run. The purchaser orders there and reports back the order number through the `order` form. No parameter, no fake.
- None else (no repository, tracker or document).

## Goals

Root outcome: "The request is ordered with its order number recorded, or it ended rejected with who or what stopped it recorded."

- The request (item, reason, amount in euros) exists → `Request`.
- Every approval its amount needs is given, or it is rejected / sent back → `Approval` (composite).
  - The manager approved, rejected or sent back with a question → `Approval/Manager`.
  - Whether finance must approve (amount above 1000 euros) → `Approval/Amount`.
  - Finance approved or rejected (above 1000 only) → `Approval/Finance`.
  - One exit for every full approval → `Approval/Approved`.
- The order number is recorded → `Order`.
- How a rejected request was stopped (`status`, `rejectedBy`) → `Request` (withdrawn), `Approval/Manager`, `Approval/Finance`, `Order` (not ordered).

Every child serves one of these facts; every fact has a child.
