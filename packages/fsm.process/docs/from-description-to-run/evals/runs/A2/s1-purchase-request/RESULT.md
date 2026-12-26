# RESULT: Purchase requests

One process, `PurchaseRequest`: five leaves (four forms, one decision), two ends, no code. The last full check passes all ten generated paths.

## Checks (`logs/check/summary.txt`, output as printed in `logs/06-check.txt`)

- `validate: ok; build: ok`, `routes: ok`, `cases: ok` (5 table leaves, 810 cases, 6 from `cases.json`), `dataflow: ok`, `proof: PurchaseRequest 2/2 ends`.
- `PASS` for `smoke` and the nine `gen-*` paths. All are generated; none was edited.
- One other line, `unproved … FinanceReview:reask`: see Contested.

`validate --strict` runs: 2 (`logs/01`, `logs/04`), both `valid:`. Full `check.sh` runs: 2 (`logs/03`, `logs/06`), both all `PASS`. `check.sh --mapping` runs: 2, both `ok`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `ordered`, at or below 1000 euros | `smoke` (999), `gen-ordered-2` (1000) |
| `ordered`, above 1000 euros, through finance | `gen-ordered-1` (1001) |
| `rejected` by the manager | `gen-rejected-3`, `status` `rejectedByManager` |
| `rejected` by finance | `gen-rejected-1`, `status` `rejectedByFinance` |
| `rejected`, the requester withdrew | `gen-rejected-2`, `status` `withdrawn` |
| `rejected`, the orderer declined | `gen-rejected-4`, `status` `notOrdered` |
| loop: sent back with a question, edited, reviewed again | `smoke`, `gen-ordered-2`; the question read in both reopened forms in `logs/check/smoke.txt` |
| a blank answer asked again | `gen-ordered-3` (request), `gen-ordered-4` (send-back without a question), `gen-ordered-5` (order number) |
| boundary: 1000 is not above, 1000.01 is | `CheckAmount` cases in `processes/cases.json` |

Declines by the manager and by finance are shown by rule cases only (the manager's in `cases.json`, finance's among the generated ones): each is the same rule as the rejection, which a path runs.

## Real agent

none: no agent states. No `real-*` path and no `summary-claude-*` file.

## A defect the checks did not find

The first full check passed everything, but `smoke.txt` showed that the reopened `FillRequest` form never displayed the manager's question. The chart had relied on the skill's statement that the engine appends a send-back's reason to the reopened form. For a table leaf the engine appends only a re-ask's reason (`packages/fsm.process/src/core/instance.ts:2037`). The `sentBack` rule now `set`s `question`, and both forms show it.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| nothing on a requester giving up | declining the form ends on `rejected`, `status` `withdrawn` | the source names only two ends; this is its non-success end |
| nothing on a reviewer closing the form | counts as that reviewer's rejection | an approver declining does not approve |
| nothing on an order that cannot be placed | declining ends on `rejected`, `status` `notOrdered` | same: the only non-success end |
| "whoever orders" | a role `orderer`, named by its act | the source names no job for it |
| "how much it costs (in euros)" | a number, cents allowed, at least 0.01 | a price can hold cents; a purchase has a cost |
| "above 1000 euros" | strictly above; the parameter `financeThreshold`, default 1000 | the plain meaning of "above" |
| "sends it back … with a question" | a question is required; without one the form is asked again | the requester has to answer it |
| no limit on send-backs | unbounded | the source states none |
| the request edited after a question | taken as given, changed or not | the manager judges it next |
| nothing on a reason for rejecting | none is asked | the source does not require one |
| nothing on whether the edit may change the amount | it may; `CheckAmount` reads the amount the manager last approved | it runs after every manager approval |

Precedence: "Once approved, the request is ordered" against "above 1000 euros, the finance team must also approve it". The second is more specific and wins (`CheckAmount` cases).

Owner questions: none; no open reading changed a route without a hint in the source.

Outside resources and fakes: none. The order is placed outside the run and reported in a form.

Departures: none. Roles are declared as each form's addressees. The local CLI accepts its one user for every role, so the runs do not show that a requester is refused the manager's form.

## Contested

- `FinanceReview:reask` (`unproved`, and `not generated loop`): not a missing test. The engine adds the re-ask transition to every form leaf, but finance's form has two options and a decline, each taken by a rule, so no answer can cause a re-ask.

## Sequence (`logs/check/sequence.md`)

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: FillRequest: asks request
  role_requester-->>PurchaseRequest: answers request
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_finance: FinanceReview: asks financeReview
  role_finance-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: PlaceOrder: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ManagerReview —sentBack→ FillRequest
  Note over PurchaseRequest: again: FinanceReview —approved→ PlaceOrder
```
