# RESULT: purchase requests

`processes/PurchaseRequest`: six leaves, all events tables, no code. The smoke run ended `ordered`. Both ends (`ordered`, `rejected`) are proved statically; `rejected` was not run.

## Checks

`logs/check/summary.txt`:

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 4 ms)
cases: ok (6 table leaves, 401 cases, 5 from cases.json; 57 ms)
FLOW  UNSET       PurchaseRequest/Review: reads question, which the route Submit:submitted does not write before it (…)
dataflow: 1 finding(s), advisory (every required read written on every route into its reader)
proof: PurchaseRequest 2/2 ends reached by events the rules send (logs/check/proof.md)
smoke: paths/smoke.json generated: PurchaseRequest to `ordered` through 5 steps, 4 answers
PASS       smoke (ordered)
  unproved  PurchaseRequest: 13 of 18 pair(s) no path's trace takes, each on a covering route: …
```

`logs/check/proof.md`:

- `rejected`: Submit:rejected ✓
- `ordered`: Submit:submitted ✓ → Review:approved ✓ → Route:withinThreshold ✓ → Order:ordered ✓

Real agent (step 5b): none: no agent states. So there is no `summary-claude-*.txt`.

Validate runs: 1 (valid at the first). Check runs: 3 (one `--mapping`, two full).

Extra run, outside the skill's steps: the send-back loop, once, with the CLI and `logs/loop-check.json` (kept out of `paths/`, since the skill says to write no path files). It ended `ordered` after a send-back without a question (asked again), an edit that changed nothing (asked again), and an edit from 1200 to 999.5 euros, which skipped finance.

## Sequence (`logs/check/sequence.md`)

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: Submit: asks request
  Person-->>PurchaseRequest: answers request
  PurchaseRequest->>Person: Review: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: Answer: asks edit
  Person-->>PurchaseRequest: answers edit
  PurchaseRequest->>Person: FinanceReview: asks finance
  Person-->>PurchaseRequest: answers finance
  PurchaseRequest->>Person: Order: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Answer —answered→ Review
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

## Outside resources

None. The order is placed by a person outside the run, who records its number in a form; no fake is needed.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "whoever orders records the order number" | a role of its own, `orderer` | the source names the act, not who does it; no route depends on it |
| "Their manager" | the role `manager` | the form is addressed to a role: the process does not check that the person is the requester's own manager |
| nothing on a requester giving up | declining `Submit` or `Answer` ends `rejected`, `status` "withdrawn by the requester" | the source's only non-success end |
| nothing on a reviewer declining the form | counts as their rejection | they did not approve |
| nothing on an order that cannot be placed | declining `Order` ends `rejected`, `status` "not ordered" | the source's only non-success end, though nobody rejected it |
| "answers the question by editing the request" | at least one field must change, else the form is asked again | the source makes the edit the answer |
| "above 1000 euros" | strictly above; 1000 itself needs no finance; compared after the manager's approval, on the last edited amount | the literal reading; pinned in `cases.json` |
| "sends it back … with a question" | the question is required on a send-back | the requester has nothing to answer otherwise |
| no bound on send-backs | unbounded | each round is a person's act, and either person can end it |
| "how much it costs (in euros)" | a number of 0 or more, cents allowed | the source sets no other limit |

Owner: not asked, since no open point met the skill's test (two readings, different routes, no hint). Departures: none.

## Contested

- `FLOW UNSET PurchaseRequest/Review: reads question`: wrong. `question` is absent only on the first review, where it is declared `"required": false` and the form's text guards it with `has(vars.question)`. Both cases were run: the first review opens without the line, the review after a send-back shows it. `static.mjs` (line 82) counts every variable named in a form's text as a required read, whatever the declaration or the guard.
