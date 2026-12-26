# RESULT: purchase requests as an FSM process

One process, `processes/PurchaseRequest`: four people's forms (`Request`, `ManagerReview`, `FinanceReview`, `Order`) and one decision (`CheckAmount`), each an events table; no code. It validates strictly, builds, and all 12 generated paths pass. The smoke run ended `ordered`.

Validate runs: 1 of `cli validate --strict` (`logs/01-validate.txt`), clean. Check runs: 2 of `check.sh` (one `--mapping`, one full, which validates again), both clean.

Real agent (5b): none: no agent states. So there is no `paths/real-*.json` and no `summary-claude-*.txt`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `ordered`, amount within the threshold | `smoke` |
| `ordered`, amount above the threshold, both approvals given | `gen-ordered-1` |
| `rejected` by the manager | `gen-rejected-4` (answer), `gen-rejected-3` (declined form) |
| `rejected` by the finance team | `gen-rejected-5` (answer), `gen-rejected-1` (declined form) |
| `rejected`: the requester withdraws | `gen-rejected-2` (first visit; from an edit after a send-back, the same rule, not run) |
| `rejected`: the orderer declines | `gen-rejected-6` |
| loop: sent back with a question, edited, reviewed again | `smoke`, `gen-ordered-2`; `smoke.txt` shows the question on the reopened form, its fields pre-filled |
| loop: an unusable answer asked again | `gen-ordered-3` (`Request`), `gen-ordered-4` (`ManagerReview`, no question), `gen-ordered-5` (`Order`) |

The generated paths check end and route, not `vars`; the values of `status` are set by the rules and seen in the runs' output (`logs/check/<path>.txt`, `vars:`).

`processes/cases.json` pins: exactly 1000 euros needs no finance approval, 1000.5 does, a send-back without a question is asked again.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "above 1000 euros" | strictly above; 1000 itself goes straight to ordering; the threshold is the parameter `financeThreshold` | the plain reading |
| "how much it costs (in euros)" | a number, cents allowed, 0 or more | prices have cents; the source sets no lower bound |
| "Anyone on the team can ask" | not checked by the process | the run holds no list of the team |
| "Their manager", "the finance team" | whoever answers the form acts for the role; one answer speaks for finance | the source does not say how either is found |
| "whoever orders" | a role named `orderer`, any person | the source names only the act |
| nothing on how often a request may be sent back | no limit | no bound in the source |
| an edit after a send-back | taken as given, changed or not; the manager sees their question with it | the manager judges the answer |
| "sends it back … with a question" | a send-back without a question is asked again | the question is what the requester must answer |
| nothing on a reason for rejecting | the form has no field for one | the source does not ask for it |
| nothing on a declined form | a declining reviewer rejects; the requester withdraws; the orderer leaves it not ordered; all end `rejected`, `status` naming the cause (`managerRejected`, `financeRejected`, `withdrawn`, `notOrdered`) | the skill's rule: the source's non-success end |

## Outside resources, owner answers, departures, contested findings

- Outside resources: none; the order is placed by a person outside the run, who records its number. No fakes.
- Owner: no question asked. Departures: none. Paths taken over: none.
- Contested: `unproved … FinanceReview:reask` and `not generated loop FinanceReview:reask`. The engine adds `reask` to every form whose rules test an answer; here the schema allows only `approve` and `reject`, both taken by a rule, as is the decline. No input can cause it, so there is nothing to prove.

## logs/check/summary.txt

```
routes: ok (PurchaseRequest 15 pairs, 7 covering routes; 3 ms)
cases: ok (5 table leaves, 253 cases, 3 from cases.json; 33 ms)
  shared static: ok, 0 warning(s) (1 processes, 6/6 states reached, 2 ends witnessed; 5 table leaves, 261 cases; 15 reads checked)
  shared   PASS paths/gen-rejected-1.json  end rejected (rejected, 4 steps, 3 answers)
  shared   PASS paths/gen-ordered-1.json  end ordered (ordered, 5 steps, 4 answers)
  shared   PASS paths/gen-ordered-2.json  loop ManagerReview:sentBack Request:submitted (ordered, 6 steps, 5 answers)
  shared   PASS paths/gen-ordered-3.json  loop Request:reask (ordered, 5 steps, 4 answers)
  shared   PASS paths/gen-ordered-4.json  loop ManagerReview:reask (ordered, 5 steps, 4 answers)
  shared   PASS paths/gen-ordered-5.json  loop Order:reask (ordered, 5 steps, 4 answers)
  shared   PASS paths/gen-rejected-2.json  branch Request:rejected (rejected, 1 steps, 1 answers)
  shared   PASS paths/gen-rejected-3.json  branch ManagerReview:rejected (declined) (rejected, 2 steps, 2 answers)
  shared   PASS paths/gen-rejected-4.json  branch ManagerReview:rejected (answered) (rejected, 2 steps, 2 answers)
  shared   PASS paths/gen-rejected-5.json  branch FinanceReview:rejected (answered) (rejected, 4 steps, 3 answers)
  shared   PASS paths/gen-rejected-6.json  branch Order:rejected (rejected, 4 steps, 3 answers)
  shared   not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)
dataflow: ok (every required read written on every route into its reader)
proof: PurchaseRequest 2/2 ends reached by events the rules send (logs/check/proof.md)
smoke: paths/smoke.json generated: PurchaseRequest to `ordered` through 6 steps, 5 answers
PASS       gen-ordered-1 (ordered)
PASS       gen-ordered-2 (ordered)
PASS       gen-ordered-3 (ordered)
PASS       gen-ordered-4 (ordered)
PASS       gen-ordered-5 (ordered)
PASS       gen-rejected-1 (rejected)
PASS       gen-rejected-2 (rejected)
PASS       gen-rejected-3 (rejected)
PASS       gen-rejected-4 (rejected)
PASS       gen-rejected-5 (rejected)
PASS       gen-rejected-6 (rejected)
PASS       smoke (ordered)
  unproved  PurchaseRequest: 1 of 15 pair(s) no path's trace takes, each on a covering route: FinanceReview:reask
```

## logs/check/sequence.md

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance_team as finance team
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: Request: asks request
  role_requester-->>PurchaseRequest: answers request
  PurchaseRequest->>role_manager: ManagerReview: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_finance_team: FinanceReview: asks finance
  role_finance_team-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ManagerReview —sentBack→ Request
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```
