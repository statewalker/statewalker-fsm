# Result: PurchaseRequest

One process, `processes/PurchaseRequest/`: five states, tables only (no trigger or handler code), ends `ordered` and `rejected`. It converged: the last pass changed no contract and `$K diff` prints `STUBS none`.

## Checks

- `check.sh --static --paths`: `static: ok`, 0 warnings; 9 generated paths, 9 pass; ends 2/2, decision branches 11/11.
- `check.sh`: 15 of 15 paths PASS (9 generated, 6 written by hand); summary in `logs/check/summary.txt`, full output in `logs/16-check-all.txt`.
- `check.sh --mapping`: `MAPPING.md: ok`.
- Validate runs: 1 direct (each `check.sh` run validates again). `check.sh` runs: 11 (6 `--static`, 2 `--static --paths`, 2 `--mapping`, 1 full).
- Not generated: `loop FinanceReview:reask` (no answer its form allows takes it: an approval is approve, reject or a decline, and each has a rule). It is also the one `unproved` pair; the route cannot happen with this form.
- `AMBIGUOUS`, three, reported and not fixed: `gen-ordered-1` / `blank-answers`, `gen-ordered-2` / `repeat-question`, `gen-rejected-2` / `withdrawn-after-question`. In each, the generated path's checks are loose enough to pass on the longer hand path; the hand paths carry the tighter checks.

## Paths written by hand

| path | shows |
| --- | --- |
| `repeat-question` | the same question and the same request twice, then approval; the form reopens pre-filled with the question; exactly 1000 euros skips finance |
| `blank-answers` | blank item (twice), a send-back with no question or a blank one, a blank order number: each asked again |
| `withdrawn-after-question` | the requester gives up when asked: `rejected`, `withdrawn` |
| `manager-declines`, `finance-declines`, `order-declined` | each decline ends `rejected` with its own `status`; 1000.01 euros goes to finance |

## Real agent

none: no agent states. People take every step except the amount decision, so there was no real run; all runs used scripted answers.

## Outside resources

None. The order is placed outside the run; the orderer records its number.

## Ambiguities and decisions

| ambiguity | decision | from |
| --- | --- | --- |
| the requester gives the request up | ends `rejected`, `status` `withdrawn` | the owner (the owner's interpretation of "anyone rejects it") |
| an approved request cannot be ordered | ends `rejected`, `status` `cancelled` | the owner (same) |
| who orders ("whoever orders") | a role `orderer` | assumed |
| "above 1000 euros" | strictly above; the amount may have cents; the limit is the parameter `financeThreshold` | the source's words |
| the lowest amount | 0.01 euros; the form refuses less | assumed |
| how often a request may be sent back | no limit | the source gives none |
| an edited request that finance has not seen | cannot arise: finance never sends back | the source |
| "Their manager" | the role `manager`; the process does not check that it is the requester's own manager, which is for the host | assumed |

## Levels and restarts

Levels reached: 1 (every part is one act, so a leaf). Restarts: 0 (the change log is empty). Sub-agents: none; no part has four or more acts.

## Sequence

```mermaid
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: FillIn: asks request
  role_requester-->>PurchaseRequest: answers request
  PurchaseRequest->>role_manager: ManagerReview: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_finance: FinanceReview: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ManagerReview —sendBack→ FillIn
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```
