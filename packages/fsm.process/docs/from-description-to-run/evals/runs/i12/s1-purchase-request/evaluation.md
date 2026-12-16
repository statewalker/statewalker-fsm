# Evaluation: i12 / s1-purchase-request

Evaluator reran everything on copies (`scratchpad/eval-i12/s1-purchase-request/{a,b,c}`) with a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `cli validate processes` → `valid: PurchaseRequest`, no warnings; check.sh on copy a: `validate: ok; build: ok`. |
| C2 Every path runs | 3 | check.sh on copy a and b: 12/12 PASS, exit 0, no `AMBIGUOUS`. Every expected path has a file: small ordered (`small-ordered`), large ordered (`large-ordered`), manager rejects (`manager-reject`), finance rejects (`finance-reject`), send back once then approve (`sendback-answered`), robustness (`sendback-unchanged`: requester resubmits unchanged twice). The session's robustness path uses two *different* questions (`paths/sendback-unchanged.json`: "What is it for?", "Still: what is it for?"), not "the same question" the expectation names; the evaluator added `ev-samequestion` (same question twice, unchanged resubmission, then approve) on copy c: `PASS ev-samequestion (ordered)`, so the process is robust; the gap is in the path set only. |
| C3 Fidelity | 3 | MAPPING.md rows 1-5 quote every source sentence; chart matches (`process.fsm.json`: Request, Approval{Manager, Amount, Finance, Approved}, Order). Manager has 3 outcomes (l.93 enum approve/reject/sendBack), Finance has no send-back (l.116-119), amount > 1000 strictly (triggers l.36; `boundary-1000` pins 1000 → no Finance). Ends `ordered`/`rejected` as in the source. Declines all go to the named non-success end `rejected` with `status` telling them apart (allowed). The `unclear` re-ask (MAPPING row 3a) follows from "with a question". No agent, no child: no scope creep. |
| C4 Right primitives | 3 | All four people are `asks` with roles; amount routing is a trigger on `var:request` (triggers l.33-37); no per-item/parallel work, no waits, no agents; the question travels to the reopened form (`handlers/main/purchase-request.ts` l.9-14, form check `request#2` in `sendback-answered`). |
| C5 Goals and events | 2 | Goals section present (MAPPING.md l.62-75) and composite `Approval`'s outcome is produced by its children. Gaps: `Finance` description is not an imperative ("Finance approves or rejects the request the manager approved.", process.fsm.json l.114); `Amount`'s outcome "request.amount is a number, above 1000 or not" (l.104) is near-vacuous; `Manager`/`Finance`/`Order` `rejected` events merge two facts ("rejected it or declined the form", l.71, 118), though the decline pattern makes this tolerable since variables tell them apart. |
| C6 Code | 3 | Only `@statewalker/fsm.process/triggers` imported (triggers l.1); each trigger reads only its watched key and returns one event; no spawns, no counters; the only loops have a person in them (send-back, asked-until-given). Handlers only open forms (idempotent). |
| C7 Reproducible | 3 | check.sh on copies a and b: identical summaries (`diff a.out b.out` → same); all 12 `*.trace.json` identical once timestamps are stripped; no children, no files. |
| C8 Effort | 3 | LOG.md: 2 direct validate runs (l.11-12), 3 check.sh runs (l.14-18), one AMBIGUOUS fixed in one edit, no dead end, ~5 minutes wall time (l.30). |
| C9 Real agent | n/a | No agent states (MAPPING.md l.3, RESULT.md l.35-37); correct per expectations. |

**Total: 23 / 24.**

## Path checks

- No `AMBIGUOUS` on rerun. Each path pins its difference: `manager-reject` pins `visits.Manager: 1` and `!Manager:sendBack` (against `sendback-unchanged`); `withdrawn-at-start` pins `!Manager` (against `sendback-no-question`, also `Request:rejected`); `finance-reject`/`finance-declines` differ by `financeDecision`; `boundary-1000` pins `!Finance` and `request.amount: 1000`.
- Weak but not vacuous: `boundary-1000` and `small-ordered` share the same route and differ only by `request.amount` and `orderNumber` (the input echoed back); that is acceptable because the distinct thing is the boundary amount.
- `sendback-answered` checks the question is shown on `request#2` and the edited reason reached `vars.request.reason`: it shows the edit really replaced the request.

## Findings

1. **skill (medium)** `reference/testing.md`, "Paths to write", bullet "Loops a person drives": the session gave the requester the same answer twice but the manager two different questions (`paths/sendback-unchanged.json`), so the exact repeat (identical send-back too) that catches dedup bugs was not run. Fix: say "every answer of one round repeated exactly in the next, including the one that sends it back (same question, same edit)".
2. **skill (medium)** `SKILL.md` steps 2-3: the Goals check comes after drawing the chart but needs the composite structure first. FRICTION (LOG.md l.9): "SKILL.md step 3 ("Check the goals") comes after step 2 (draw the chart), but the Goals need the composite's structure; I wrote the Goals together with the mapping, from the planned chart, before drawing it." Fix: make the Goals part of step 1 (from the planned states) and step 3 a re-check after the chart.
3. **skill (low)** `reference/testing.md`, "Tell paths apart": FRICTION (LOG.md l.22): "a shorter path whose route is a sub-sequence of a loop path is always ambiguous without `visits`". Fix: add that sentence with the remedy (`visits` plus a negative route entry such as `!Manager:sendBack`).
4. **skill (low)** `SKILL.md` step 2 / a self-check: one non-imperative description (`Finance`) and a near-vacuous decision outcome slipped through. Fix: add to step 2's "done when" a one-line self-check: every `description` starts with a verb in the imperative; a decision's outcome names the value it reads and the threshold.
5. **skill (low)** `reference/chart.md` vs `reference/patterns.md`: FRICTION (LOG.md l.23): nothing says whether a plain approve/reject should be an `approval` ask or a `questions` enum. Fix: state the default (`approval` for two outcomes, `questions` with an enum for three or more or with text).
6. **skill (low)** `SKILL.md` step 6: FRICTION (LOG.md l.21): unclear whether validate runs inside check.sh count as attempts. Fix: say "count direct `validate` runs and `check.sh` runs separately".
7. **scenario (low)** `expectations.md` robustness line asks for "the same question" twice, but `testing.md` only asks for "the same answer twice": either align the scenario's wording or the skill (finding 1).
