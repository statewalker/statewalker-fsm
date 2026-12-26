# RESULT: purchase requests

One process, `PurchaseRequest`: five table leaves, no agent, no child process, no code. Both ends the source names are reached: `ordered` and `rejected`.

## Checks

- `check.sh --static --paths`: `static: ok`, 0 warnings; 10 paths generated, 10 pass, 0 not generated; ends 2/2, decision branches 11/11.
- `$K diff`: `STUBS none`, `contracts: unchanged`. `check.sh --mapping`: `MAPPING.md: ok`. `validate --strict`: valid.
- `check.sh` over all 12 paths (`logs/check/summary.txt`): 12 PASS, and one `AMBIGUOUS` line, so its exit status is not 0. The line is about `gen-ordered-1`, whose generated checks also hold on two other `ordered` paths with a loop. It concerns how sharply that path's checks discriminate, not how the process behaves. The file is generated and would be replaced, so it is left as it is.
- Two hand paths, for what the static check cannot see: `question-raises-amount` (the question and the earlier answers are shown again, the edited amount of 1000.50 goes to finance) and `exactly-1000` (no finance review at exactly 1000, then an order that cannot be placed).
- Real agent: none: no agent states.
- Runs: `validate` 1 on its own (each static check validates too); `check.sh` 9 (7 `--static`, 1 `--mapping`, 1 full).

## Loop

- Levels reached: 1. Every part is one act.
- Restarts: 0.

## Ambiguities and decisions

| question | decision | from |
| --- | --- | --- |
| the requester gives the request up | `rejected`, `status` `withdrawn` | owner |
| the approved request cannot be ordered | `rejected`, `status` `cancelled`, with the reason | owner |
| how many times may the manager ask | no limit | owner |
| must a rejection give a reason | yes: a blank one is asked again; it is kept in `rejectionReason` | owner (common practice, not in the source) |
| who orders | a separate role, `orderer` | owner, an assumption |
| a manager or finance team that declines its form | counts as its rejection; a fixed text stands in when no reason is given | the skill's rule (people.md) |
| the amount | a number of euros, cents allowed, 0 or more; "above 1000" is strict | assumed |

**Limit.** The owner wants the rejection reason shown to the requester. The run returns it as an output (`rejectionReason`); no state shows it as a notice, since that needs handler code and this skill allows tables only.

## Outside resources

None. The order is placed outside the run and its number is reported in a form.

## Sequence

```mermaid
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance_team as finance team
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: FillIn: asks request
  role_requester-->>PurchaseRequest: answers request
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_finance_team: FinanceReview: asks financeReview
  role_finance_team-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ManagerReview —sentBack→ FillIn
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```
