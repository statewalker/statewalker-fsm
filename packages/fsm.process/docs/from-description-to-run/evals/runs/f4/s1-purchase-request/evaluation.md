# Evaluation: s1-purchase-request, f4 (Formalize3 compiler)

Everything was rerun on fresh copies `a` and `b` with a frozen copy of the skill's scripts. Total: **24 / 24**. C9: **not applicable** (no agent states). The process is right; the findings are about what its generated checks do not prove.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | Both copies: `validate: ok; build: ok`, `routes: ok (18 pairs, 8 covering routes)`, `cases: ok`. `logs/check/validate.txt`: `valid: PurchaseRequest`, no warning. |
| C2 | 3 | 12 of 12 paths PASS on both copies, and all 6 expected paths are covered (table below). |
| C3 | 3 | All five numbered steps, the four roles, the three-way review, the `> 1000` rule and the two ends are in the chart; no agent or child process is invented. Declines go to the source's `rejected` end. `orderer` is marked assumed. The one departure (a manager role, not this requester's own manager) is stated. |
| C4 | 3 | People are `asks` on 5 leaves; the amount is a data decision (`process.fsm.json:512-523`); the edit form shows the question (`:439`) and is pre-filled (`:465-469`). The chart is flat, which fits six steps: the root is the only composite and has a description, an outcome and the declared output `orderNumber`, which `Order` writes. No agent states, so there is no tier, effort or agent prompt to judge or quote. |
| C5 | 3 | Descriptions are imperatives, outcomes are facts in cells, and both ends are in MAPPING's Goals. Nit: "The decision read the amount above financeThreshold." (`:515`) is awkward. |
| C6 | 3 | No hand-written code: CEL event tables only, one event per rule, no increments, no spawns. The only loop (`ManagerReview` / `EditRequest`) has a person in it. |
| C7 | 3 | All 12 `*.trace.json` are byte-identical between `a` and `b`; each run has one instance and no children. The `.txt` files' leading differences are run ids. |
| C8 | 3 | `logs/metrics.json`: 2 `Compile` (the second after the expert's answers, with no problem reported), 1 `Check`, no `Fix`, no dead end. 83 s machine time, 2 agent calls, $0.539. |
| C9 | n/a | No agent states. |

### Expected paths

| Expected | Path |
| --- | --- |
| small, approved, ordered | `ordered` (1000, exactly at the threshold), `as-given` (450) |
| large, approved by both, ordered | `amount-check-above-threshold` (1500) |
| manager rejects | `manager-review-refused` |
| finance rejects | `finance-review-refused` |
| sent back, then approved | `edit-request-edited` (it goes round twice) |
| sent back twice with the same question, second resubmission unchanged | `edit-request-edited` |

## Do the path checks tell anything?

No `AMBIGUOUS` line; routes, visits, form texts and vars separate the paths. I changed one thing at a time in a copy and reran `check.sh`:

| Change | Caught? |
| --- | --- |
| `>` made `>=` in `AmountCheck` | yes: `CASE FAILS ... expected withinThreshold, got aboveThreshold` |
| the edit form no longer shows the question | yes: 3 paths FAIL |
| `financeThreshold` default 1000 made 1400 | **no: 12 of 12 PASS** |
| the first question is kept, later ones are dropped | **no: 12 of 12 PASS** |
| the edit form loses its `defaults` | **no: 12 of 12 PASS** |

The delivered process handles these cases. My own paths all PASS: 1000.01 euros goes to finance; an edit from 500 to 1500 goes to finance; a second, different question is shown to the requester and the manager; `financeThreshold: 100` is honoured. An amount of 0 is also accepted (the source gives no minimum).

## Findings

1. **skill (compiler), medium**: the threshold's value is not pinned from above. The examples are 1000 and 1500 (`model.json:379-389`), so any default from 1000 up to just under 1500 passes. Fix: `formalize3/writer/GUIDE.md`, "decision": ask for the other example just above the threshold (1001). Better, derive it in `formalize3/compiler/compile.ts` where the hand cases are made.
2. **skill (compiler), medium**: both rounds of the loop ask "Question 1", so a stale question passes. Fix: `formalize3/compiler/artifacts.ts` (the `require` fill and `again()`) and `routes.ts`: keep the same-answers path, and give the second round of `…-asked-again` a different text.
3. **skill (compiler), low**: nothing checks pre-filled fields. The paths check only a form's text. Fix: `formalize3/compiler/artifacts.ts`: emit a check of the shown defaults; `check.sh` needs a way to state it.
4. **skill, low**: `check.sh` runs `cases.json` with one path's `params`. Adding a path with `financeThreshold: 100` failed a correct process: `CASE FAILS ... expected withinThreshold, got aboveThreshold (amount=1000; financeThreshold=100)`, and no path ran. Without that path it passes. Fix: `scripts/smoke.mjs` / `scripts/cases.mjs`: run hand cases on the parameters' defaults unless the case gives `params`.
5. **engine, low**: `cli sequence` reports a loop that does not exist: `again: FinanceReview —approved→ Order` (`logs/sequence.txt`, copied into RESULT.md). Fix: `packages/fsm.process/src/definitions/scopes.ts`, `reachOrder`: call an edge a loop only when its target can reach its source.
6. **skill (compiler), low**: MAPPING's Assumptions lists two items; the three `assume` answers (who orders, requester gives up, order not placed) are only in RESULT.md, and their MAPPING rows are not marked `(assumed)`. Fix: `formalize3/compiler/docs.ts`.

There are no `FRICTION:` lines to quote: the driver writes `LOG.md`, and its "What the writer said" entries are empty.

## What the model could not express

- One departure: the review goes to the manager role, not to this requester's own manager.
- Nothing else the source asks is missing from the library.

## Top three changes to raise the result

The score is already full; these strengthen what the checks prove.

1. An example just above each threshold: `formalize3/writer/GUIDE.md` (or `compiler/compile.ts`).
2. A different question in the second round of one loop path: `formalize3/compiler/artifacts.ts`, `routes.ts`.
3. Checks on pre-filled fields: `formalize3/compiler/artifacts.ts`, with support in `check.sh`.
