# RESULT: purchase requests → `PurchaseRequest`

One process, five leaves (four people's forms, one decision), two ends, no code, no agent state.

## Checks

`logs/check/summary.txt` (full output of the last check: `logs/05-check-full.txt`):

- `validate: ok; build: ok`, `routes: ok`, `cases: ok`, `dataflow: ok`, `proof: PurchaseRequest 2/2 ends`
- `PASS` for `smoke` and the 11 generated paths (`gen-ordered-1`…`5`, `gen-rejected-1`…`6`)

Validate runs: 1 on its own (each full check validates again). Check runs: 1 `--mapping`, 3 full; the second full one broke off before its smoke line because `check.sh` was changed while it ran (LOG.md), and the third repeated it whole.

**Real agent (step 5b): none: no agent states.**

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `ordered`, amount within the threshold | `smoke`, `gen-ordered-2`…`5` |
| `ordered`, through finance | `gen-ordered-1` |
| `rejected` by the manager | `gen-rejected-4` (declined form: `gen-rejected-3`) |
| `rejected` by finance | `gen-rejected-1`, `gen-rejected-5` |
| `rejected`, given up by the requester / not ordered | `gen-rejected-2` / `gen-rejected-6` |
| loop: sent back with a question, edited, reviewed again | `smoke`, `gen-ordered-2` |
| forms asked again (blank item, purpose, question, order number) | `gen-ordered-3`, `4`, `5` |

Threshold boundary (1000 is not above, 1000.01 is) and a send-back without a question: cases in `processes/cases.json`.

## Sequence

`logs/check/sequence.md`:

```mermaid
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: FillRequest: asks request
  role_requester-->>PurchaseRequest: answers request
  PurchaseRequest->>role_manager: ManagerReview: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_finance: FinanceReview: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_orderer: PlaceOrder: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ManagerReview —sentBack→ FillRequest
  Note over PurchaseRequest: again: FinanceReview —approved→ PlaceOrder
```

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| nothing on a requester who gives up | declining the form ends on `rejected`, `status` "given up by the requester" | the source names two ends; this is its non-success one |
| nothing on an approver who declines the form | counts as a rejection | the approver did not accept the request |
| nothing on an approved request that cannot be ordered | declining the order form ends on `rejected`, `status` "not ordered" | same; `status` keeps it apart from a real rejection |
| "whoever orders" | a role of its own, `orderer` | the source gives the act no role; the host's access policy may give it to anyone |
| "above 1000 euros" | parameter `financeThreshold` (default 1000), strictly above; the amount as last edited, cents allowed | the literal reading |
| "answers the question by editing the request" | the resubmitted request is taken as given, even unchanged | the manager judges it next and may ask again |
| no limit on send-backs | none | either side can end the loop |
| nothing on a reason for a rejection | none required; finance's form has an optional comment, not kept | the source asks for none |
| "a question", "records the order number" | blank text is asked again | a blank one is no question and no number |

"Their manager": the form is addressed to the role `manager`. Who manages whom is for the host's access policy; the process cannot check it.

## Other lists

- Owner answers: none asked (no two readings led to different routes without a hint).
- Outside resources and fakes: none (a person orders and records the number).
- Departures: none.
- Contested: `unproved … FinanceReview:reask`. The engine adds that transition, but no answer the approval form allows can take it: `approve`, `reject` and a decline each have a rule.
