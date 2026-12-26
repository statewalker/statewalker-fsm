# Evaluation: F2i2, s1-purchase-request

Evaluator reruns on copies in `/tmp/claude-0/s/243640987280/scratchpad/eval/F2i2/eval/s1-purchase-request/` (`a`, `b`, `s`), frozen scripts in `…/scripts`, `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, `CHECK_JOBS=1`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict s/processes` → `valid: PurchaseRequest`; `cli build` → `PurchaseRequest 28515dad…`; `check.sh --static --paths s` → `static: ok, 0 warning(s) (1 processes, 6/6 states reached, 2 ends witnessed; 5 table leaves, 280 cases; 14 reads checked)`. |
| C2 | 3 | `check.sh a` and `check.sh b`: 15/15 `PASS`. `--static --paths` regenerated the 9 `gen-*.json` byte-identical to the session's (`9 pass, 0 fail … ends 2/2, decision branches 11/11`). See below for what is run and what is only proved. |
| C3 | 3 | MAPPING.md quotes each source sentence; the chart has every step: form (item, purpose, amount), manager with 3 choices, send-back loop with the question shown in FillIn's message, `amount > params.financeThreshold` decision, finance approve/reject without send-back, order number. Nothing invented: the declines go to the source's `rejected` end (with owner confirmation, `questions-1.md`), `orderer` is the source's "whoever orders", no agent, no child. |
| C4 | 3 | People are `asks` (FinanceReview uses `kind: approval`), the decision is a table rule (`AmountCheck`, `when: "vars.amount > params.financeThreshold"` then `true`), the threshold a parameter; no agent states, no spawns, none needed. Hierarchy: flat, one level, five leaves under the root, which is right for five acts; the root has description, outcome and declared `outputs` (`status`, `orderNumber`) written by its leaves. Agent tier/effort: n/a (no agent states, so no "Where this state sits" prompt exists to quote). |
| C5 | 2 | Descriptions are imperatives ("Review the request: approve it, reject it, or send it back…"); event descriptions name one fact each. Gap: ManagerReview's and FinanceReview's outcomes "The request is approved, or status is …" (process.fsm.json:96, :168) — approval is recorded by no variable, so that half is not a checkable fact. MAPPING.md Goals ties the root outcomes to the children; `check.sh --mapping` (session log 18) ok. |
| C6 | 3 | Tables only, no trigger/handler code, no imports. Every loop (sendBack, the reasks) goes through a person, so unbounded is allowed; `set`s are assignments, no increments. |
| C7 | 3 | `a` and `b`: same 15 verdicts (`diff` of verdict lines empty); each of the 15 `*.trace.json` (end, steps, visits, vars, children, files) identical after dropping ids/times; no children, no files. |
| C8 | 2 | LOG.md and metrics.json: 1 direct validate, 11 check.sh runs, 6 contract diffs, 0 restarts, 0 sub-agents, 285 s wall, $1.84. One dead end: the `required: false` "wrong fix" (LOG 18:40:25) that silenced the warning but left `--paths` at 0 generated, cured only after reading the engine source. LOG.md was written at the end, not as it went (its own note). |
| C9 | n/a | No agent states. |

Total C1–C8: **22 / 24**.

## C2: run versus only proved

- ordered, small: `gen-ordered-2` (exactly 1000 after one send-back), `gen-ordered-3/4/5`, `repeat-question`. ordered, large: `gen-ordered-1`, `blank-answers` (1500.5).
- rejected by manager: `gen-rejected-3`, `manager-declines`; rejected by finance: `gen-rejected-1`, `finance-declines` (1000.01, boundary). **All four are form declines**; no session path answers `decision: "reject"`. The evaluator added `x-mgr-reject` and `x-fin-reject` on copy `s` only: both `PASS (rejected)` with `status` `rejectedByManager` / `rejectedByFinance`. The static layers do not prove this either: they count one branch per event, and the event's `when` ORs the decline with the reject answer.
- loop send back once then approve: `gen-ordered-2`; robustness (same question twice, unchanged resubmission): `repeat-question` (`visits` FillIn 3, ManagerReview 3; `forms request#2` shows "Which model?" and the pre-filled request).
- Extra: `withdrawn-after-question`, `order-declined`, `gen-rejected-2/4`.
- Only static: `FinanceReview:reask` — `not generated … no answer its form schema allows takes reask`, the one `unproved` pair; it cannot happen.
- `contract.mjs diff a` → `STUBS none`, `contracts: unchanged`.

## Path checks

- Default `check.sh` exits **1** although every path passes: no `LAYERS FAILED`, the cause is `trace.mjs ambiguous` (exit 1; the replay layer exits 0). Three `AMBIGUOUS`: `gen-ordered-1`/`blank-answers`, `gen-ordered-2`/`repeat-question`, `gen-rejected-2`/`withdrawn-after-question`. The `gen-*` files carry only `route`, which matches with other steps allowed between them, so they never rule out an extra loop and pin no `status`. The hand paths pin `vars.status`, `visits` and form texts, so the set as a whole tells the declines apart.
- `manager-declines` and `finance-declines` pin `status` but run the same disjunct as `gen-rejected-3`/`gen-rejected-1`. They add little apart from the 1000.01 boundary in `finance-declines`.

## Findings

1. **skill, high**: the explicit "reject" choice of the manager and of finance is never run. `decision branches 11/11` counts events, and `rejected` ORs a decline with the answer (process.fsm.json:142, :196). Session FRICTION: "the declines of the manager and of finance were not told apart from their rejects (one event)". Fix: in F2 `SKILL.md` step 5 and `reference/testing.md` "Paths to write", require one path per disjunct of such a `when`, the answer first. Better, have the generator in `scripts/static.mjs` witness each top-level `||` disjunct as its own branch.
2. **skill, high**: `reference/tables.md:25` shows the unguarded default `"item": "vars.item"`, which fails on the first visit of a send-back form (`No such key: item`, logs/14). The data-flow layer counts a `required: false` input as a guard (testing.md:10), so the warning went quiet while the read still threw, and `static: ok` printed above `0 generated`. FRICTION: "tables.md shows `"defaults": { "item": "vars.item" }` with no guard … I found it in the engine's source". Fix: show `has(vars.item) ? vars.item : null` in tables.md. In `scripts/dataflow.mjs`, accept only `has()` as a guard on reads in `defaults`/`message`. Make `static.mjs --paths` fail when it generates 0 paths or misses an end.
3. **skill, medium**: gen-vs-hand `AMBIGUOUS` makes `check.sh` exit 1 on an all-PASS run, and the skill's own rule to repeat loops by hand produces these pairs. SKILL step 5 calls only gen-vs-gen advisory. FRICTION: "it is silent on a generated path against a hand path … (3 here)". Fix: have the generator write `visits` (and `vars.status` when the end's rule sets it) into each `gen-*.json`. Or make gen-vs-hand advisory in `trace.mjs` and say so in SKILL step 5.
4. **engine, medium**: `contract.mjs show` lists `financeThreshold` only on the process line and never as AmountCheck's `param:financeThreshold`, contrary to F2 `reference/stub.md:25` and `reference/contracts.md:27`. FRICTION confirms it. Fix `contract.mjs` to list and diff `params.*` reads, or correct the docs.
5. **skill, low**: the approval outcomes are not variable facts (C5). `reference/chart.md` should ask that each outcome half names a variable or the event.
