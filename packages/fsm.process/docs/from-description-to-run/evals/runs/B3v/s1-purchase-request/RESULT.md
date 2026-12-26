# RESULT

The source became one process, `PurchaseRequest`: six leaves, all events tables, no code, no agent. It ends `ordered` (with `orderNumber`) or `rejected` (with `status` saying why).

## Checks

- `check.sh --static`: `static: ok, 0 warning(s)` (7/7 states reached, 2 ends witnessed, 6 table leaves, 365 cases, 8 of them from `processes/cases.json`); `logs/check/static.txt`. No warning to explain.
- `check.sh --mapping`: `MAPPING.md: ok`.
- In a scratch copy, since removed, the trial path `.scratch/paths/sendback-raises-amount.json` passed: a send-back without a question is asked again, the same question comes twice, and the edit raises the amount above the limit, so finance is asked about the edited amount.
- In the same copy, `--paths` generated 13 paths; all passed, covering both ends and 15/15 decision branches. One was `not generated`: `FinanceReview:reask` (no answer its form schema allows takes it). That is right: the form allows only approve, reject or a decline, and each has a rule. The engine adds the `reask` event by itself.
- Runs: validate by hand 1; `check.sh` 6 (`--mapping` twice, `--static` three times, one of them with `--paths` on the copy, and one full run on the copy).
- Real agent: none: no agent states. For the same reason there are no stand-ins, prompts or model tiers.

## Outside resources

None. The order is placed by a person outside the run, who records its number; there is nothing to fake.

## Decisions where the source is open

| point | decision |
| --- | --- |
| who orders ("whoever orders") | a role of its own, `orderer` (assumed name); the host decides who holds it, the requester included |
| "above 1000 euros" | strictly above; exactly 1000 needs no finance approval. The limit is the parameter `financeLimitEur`, default 1000 |
| the amount | a number of euros, cents allowed, not negative |
| the amount changes in an edit | the manager reviews again, then the edited amount is compared with the limit |
| how often a request may be sent back | no bound: the source gives none |
| a send-back without a question, blank what, why or order number | the form is asked again, saying what is missing |
| the manager or finance declines the form | the same as a reject: end `rejected`, `status` `declined` |
| the requester declines the first form or the edit | end `rejected`, `status` `withdrawn`: the source names no other end without an order |
| the orderer declines after the approval | end `rejected`, `status` `cancelled`, for the same reason |
| who is on the team, who is whose manager | not checked by the process: forms are addressed to roles, which the host assigns |

## Departures

None: tables express every rule of the source.

## Questions

None asked: no open point needed the owner to settle a route.

## Provenance

While reading the skill's folder, the session opened `scripts/test/purchase/`, a test fixture that already formalizes this same source, before drawing the chart. The chart was then written from the source and the skill's rules, but it is not a blind result: anyone comparing the skill's output on this source should know it.

## Sequence

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance_team as finance team
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: FillIn: asks fillIn
  role_requester-->>PurchaseRequest: answers fillIn
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_requester: EditRequest: asks editRequest
  role_requester-->>PurchaseRequest: answers editRequest
  PurchaseRequest->>role_finance_team: FinanceReview: asks financeReview
  role_finance_team-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: EditRequest —resubmitted→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 365 cases; 7 reads checked)
  time: validate 19 ms, reach 2 ms, triggers 47 ms, dataflow 5 ms; total 101 ms (engine load 28 ms)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## the design session's trial paths (.scratch/paths)
kept 1 of 1
PASS       sendback-raises-amount (ordered)

## generated paths (check.sh --static --paths)
time: validate 20 ms, reach 2 ms, triggers 49 ms, dataflow 5 ms, paths 13854 ms; total 13957 ms (engine load 28 ms)
paths: 13 generated for PurchaseRequest (13 pass, 0 fail), 1 not generated; ends 2/2, decision branches 15/15
  PASS paths/gen-rejected-1.json  end rejected (rejected, 4 steps, 3 answers)
  PASS paths/gen-ordered-1.json  end ordered (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-2.json  loop EditRequest:resubmitted ManagerReview:sentBack (ordered, 6 steps, 5 answers)
  PASS paths/gen-ordered-3.json  loop FillIn:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-4.json  loop ManagerReview:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-5.json  loop EditRequest:reask (ordered, 7 steps, 6 answers)
  PASS paths/gen-ordered-6.json  loop Order:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-rejected-2.json  branch FillIn:rejected (rejected, 1 steps, 1 answers)
  PASS paths/gen-rejected-3.json  branch ManagerReview:rejected (declined) (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-4.json  branch ManagerReview:rejected (answered) (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-5.json  branch EditRequest:rejected (rejected, 3 steps, 3 answers)
  PASS paths/gen-rejected-6.json  branch FinanceReview:rejected (answered) (rejected, 4 steps, 3 answers)
  PASS paths/gen-rejected-7.json  branch Order:rejected (rejected, 4 steps, 3 answers)
  not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)

## full check (check.sh <work>, every path, scripted)
14 PASS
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
