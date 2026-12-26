# RESULT: purchase requests

`processes/PurchaseRequest/`: one process, five leaves, all events tables, no code, no agents. It validates strictly with no warnings, builds, and all 12 generated scripted paths pass.

- Validate runs: 3 (1 direct, 2 inside the full checks).
- `check.sh` runs: 3 (1 `--mapping`, 2 full). The first full check already passed; the second followed a wording fix in the manager's form.

## Checks (`logs/check/summary.txt`)

```
routes: ok (PurchaseRequest 15 pairs, 7 covering routes; 3 ms)
cases: ok (5 table leaves, 811 cases, 7 from cases.json; 100 ms)
  shared static: ok, 0 warning(s) (1 processes, 6/6 states reached, 2 ends witnessed; 5 table leaves, 937 cases; 15 reads checked)
  shared   PASS for each of the 11 gen- paths
  shared   not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)
dataflow: ok (every required read written on every route into its reader)
proof: PurchaseRequest 2/2 ends reached by events the rules send (logs/check/proof.md)
smoke: paths/smoke.json generated: PurchaseRequest to `ordered` through 6 steps, 5 answers
PASS gen-ordered-1 … gen-ordered-5 (ordered), gen-rejected-1 … gen-rejected-6 (rejected), smoke (ordered)
  unproved  PurchaseRequest: 1 of 15 pair(s) no path's trace takes, each on a covering route: FinanceReview:reask
```

(The `PASS` lines are condensed here; the file has one per path.)

## Ends and loops

| end, loop or branch | shown by |
| --- | --- |
| `ordered`, amount within the threshold | `smoke` |
| `ordered`, amount above it, finance approving | `gen-ordered-1` (1001 EUR) |
| `rejected` by the manager | `gen-rejected-4`; form declined: `gen-rejected-3` |
| `rejected` by finance | `gen-rejected-5`; form declined: `gen-rejected-1` |
| `rejected`: withdrawn by the requester | `gen-rejected-2` |
| `rejected`: not ordered | `gen-rejected-6` |
| loop: sent back with a question, edited, reviewed again | `smoke`, `gen-ordered-2` |
| loop: a blank or missing text asked again | `gen-ordered-3` (`Request`), `gen-ordered-4` (`ManagerReview`), `gen-ordered-5` (`Order`) |
| exactly 1000 EUR does not go to finance; 1000.01 does | rule cases in `processes/cases.json` |

`smoke.txt` was read: the reopened request shows the manager's question and the earlier answers; each approver sees what, why and the cost.

## Sequence (`logs/check/sequence.md`)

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
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_finance_team: FinanceReview: asks financeReview
  role_finance_team-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ManagerReview —sentBack→ Request
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

## Real agent

none: no agent states. There is no real run, and no `summary-claude-*.txt`.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| nothing on a requester abandoning the form | end `rejected`, `status` "withdrawn by the requester" | every form can be declined; the skill sends it to the source's non-success end |
| nothing on an approver declining the form | the same as rejecting | an approver declining does not approve |
| nothing on an approved request that cannot be ordered | end `rejected`, `status` "not ordered" | the source has two ends only, and this is not `ordered` |
| "with a question" | a send-back without a question is asked again | the requester must have something to answer |
| no limit on send-backs | unbounded | the source gives none |
| "how much it costs (in euros)" | a number, cents allowed, zero accepted, negative refused | the source does not ask for whole euros |
| "above 1000 euros" | strictly above; 1000 is the default of the parameter `financeThreshold` | the literal reading |
| the amount may change on a send-back | the check reads the amount the manager last approved | finance follows the manager's approval |
| "whoever orders" | role `orderer` | no role is named |
| "their manager", "the finance team" | forms addressed to the roles `manager`, `finance team` | who holds a role for a given requester is for the host to say; the engine owns no roles |

## Owner answers

None asked: no open point changed a route without a hint in the source or a rule in the skill.

## Outside resources

None, so no fakes. The order is placed by a person, who records its number.

## Departures

None.

## Contested

- `FinanceReview:reask` (`not generated`, `unproved`): the engine adds `reask` to every form leaf, but this form's schema allows only approve or reject and a decline is taken too, so no answer can reach it. Nothing to fix.
