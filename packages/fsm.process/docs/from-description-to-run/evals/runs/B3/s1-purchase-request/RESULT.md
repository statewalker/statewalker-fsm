# RESULT: purchase requests

`processes/PurchaseRequest` takes one request from the person asking, through the manager's review and (above the threshold) finance's approval, to its order. It has five leaves, all events tables, with no code and no agents.

| end | when | what it leaves |
| --- | --- | --- |
| `ordered` | the orderer recorded the order number | `orderNumber`, with `item`, `reason`, `amount` |
| `rejected` | the manager or finance rejected, the requester withdrew, or the orderer cancelled | `status`: `declined`, `withdrawn` or `cancelled` |

## Decisions where the source is open

No question was put to the owner: the source, or the skill's rule for declined forms, settles each point.

| point | decision |
| --- | --- |
| exactly 1000 euros | no finance approval: the source says "above". The limit is the parameter `financeThreshold` (default 1000) |
| cents | `amount` is a number of at least 0.01, so 1000.01 goes to finance |
| the amount changes in an edit | `AmountCheck` runs after the manager's approval, on the amount approved last |
| how often a request can go back | no limit, as the source gives none; the manager can reject and the requester can withdraw |
| sent back without a question | the manager is asked again: the source sends back "with a question" |
| a returned request with nothing changed | it goes to the manager, who sees it with the question they asked and judges it |
| blank text for the item, the reason or the order number | asked again, saying what is missing |
| a person declines their form (the source does not mention it) | end `rejected`, the source's only end without an order. The manager and finance: `declined`; the requester: `withdrawn`; the orderer: `cancelled`. So a request already approved can still end `rejected` when it cannot be ordered |
| who orders | role `orderer` (assumed name), from "whoever orders" |
| who is "their manager", who is on the team | left to the host, which gives people their roles. The process does not check that the manager is this requester's, or that the same requester answers the question |

## Limits

- A rejection records who caused it only as `status`; the manager's form has no reason field, and finance's optional comment stays in the run's history. The source asks for no reason.
- When a first request is asked again because a text was blank, the form opens empty, so the requester types it again. The table keeps no refused answer.

Departures (what a table could not express): none. Narrowings: none. Outside resources and fakes: none; the order is placed by the orderer outside the run.

## Checks

- `check.sh --mapping`: `MAPPING.md: ok`.
- `check.sh --static`: `static: ok, 0 warning(s)` (6/6 states reached, 2 ends witnessed, 306 cases). `processes/cases.json` pins 1000, 1000.01 and 1001 euros, blank texts, and a send-back without a question.
- In a copy of this folder, `--static --paths` generated 11 paths and all pass. One is reported `not generated`: `FinanceReview:reask`. That is expected, not a gap: finance's form allows only approve, reject or a decline, and each has a rule.
- The two trial paths pass in the same copy. They are kept in `.scratch/paths/`:
  - `edited-above-threshold`: the same question asked twice, the request back unchanged, then edited from 1000 to 1000.5 euros, through finance to the order.
  - `reasked-then-cancelled`: a blank item, a send-back without a question, exactly 1000 euros skipping finance, and the order cancelled.
- Step 5b, the real agent: none, as there are no agent states. For the same reason there are no stand-ins and no model tiers.
- Runs: `validate` by hand 1, `check.sh` 9 (4 on this folder, two of them the mapping check; 5 on copies). `LOG.md` lists them.

## Sequence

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
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ManagerReview —sentBack→ FillRequest
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

The diagram does not show that `AmountCheck` skips finance at or below the threshold; the note "again: FinanceReview —approved→ Order" is that second way into `Order`, not a loop.

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 0 warning(s) (1 processes, 6/6 states reached, 2 ends witnessed; 5 table leaves, 306 cases; 15 reads checked)
  time: validate 18 ms, reach 2 ms, triggers 47 ms, dataflow 5 ms; total 105 ms (engine load 32 ms)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## the design session's trial paths (.scratch/paths)
kept 2 of 2
PASS       edited-above-threshold (ordered)
PASS       reasked-then-cancelled (rejected)

## generated paths (check.sh --static --paths)
time: validate 19 ms, reach 2 ms, triggers 82 ms, dataflow 5 ms, paths 12666 ms; total 12806 ms (engine load 31 ms)
paths: 11 generated for PurchaseRequest (11 pass, 0 fail), 1 not generated; ends 2/2, decision branches 13/13
  PASS paths/gen-rejected-1.json  end rejected (rejected, 4 steps, 3 answers)
  PASS paths/gen-ordered-1.json  end ordered (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-2.json  loop ManagerReview:sentBack FillRequest:submitted (ordered, 6 steps, 5 answers)
  PASS paths/gen-ordered-3.json  loop FillRequest:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-4.json  loop ManagerReview:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-5.json  loop Order:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-rejected-2.json  branch FillRequest:rejected (rejected, 1 steps, 1 answers)
  PASS paths/gen-rejected-3.json  branch ManagerReview:rejected (declined) (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-4.json  branch ManagerReview:rejected (answered) (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-5.json  branch FinanceReview:rejected (answered) (rejected, 4 steps, 3 answers)
  PASS paths/gen-rejected-6.json  branch Order:rejected (rejected, 4 steps, 3 answers)
  not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)

## full check (check.sh <work>, every path, scripted)
13 PASS
```

### Review

Verdict: pass.

### Contested

none

### Trial (one path with the real agent)

```
No trial: the library has no agent state.
```

Verified: yes
