# Evaluation: s1-purchase-request, run fz2 (Formalize export)

Rerun on two fresh copies (`…/scratchpad/fzi/fz2/s1-purchase-request/eval/s1-purchase-request/a` and `b`) with a frozen copy of the skill's scripts and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate`: `valid: PurchaseRequest`, no warning; check.sh: `validate: ok; build: ok` on both copies. |
| C2 | 3 | 13/13 `PASS` on each copy. Every expected path covered: small ordered `within-limit` (1000, `!FinanceReview`), large ordered `finance-approves` (1001), `manager-rejects`, `finance-rejects`, `sendback-once` (question shown on `edit#1`, edited item on `review#2`), robustness `same-question` (same question twice, second edit unchanged, `visits` ManagerReview 3, ends `rejected` as decided). No `AMBIGUOUS` lines; each path pins its distinct route (`!` states, visits, boundary amounts). |
| C3 | 3 | MAPPING.md matches the source and the chart: requester form (item, reason, amount), manager 3-way, loop with the question shown and the form pre-filled (handlers:30-35), finance approve/reject without sendBack, order number. Additions are engine-labelled: declined forms → `rejected` (an end the source names), `Rejected` check state, `financeThreshold` parameter (moved, path `custom-limit`). `orderer` role is the expert's answer. |
| C4 | 3 | People are `asks` (questions/approval); amount decision is a trigger (`CheckAmount`, triggers:96-102); no agents, children or timers needed and none invented. |
| C5 | 2 | Descriptions are imperatives, outcomes checkable, Goals tie the two ends to children. Loss: `CheckAmount` outcome/events hard-code "1000 euros" (process.fsm.json:134,137,138) though the limit is a parameter, so under `custom-limit` (500) the `aboveLimit` text is false. |
| C6 | 3 | Triggers read only their `watch` keys, return one event; handlers only open forms (no increments, no spawns); one import, `@statewalker/fsm.process/triggers`; the only loop has people in it. |
| C7 | 3 | Copies a and b: same 13 ends; every `logs/check/*.path.json` identical after stripping ids/times. No children, no files beyond variables. |
| C8 | 2 | `logs/metrics.json`: machine 454 s (wall 465, expert 11), 22 agent calls, 4 reworkCalls, $4.35. Reworks: WriteCode `revise` in both Build rounds (history:498, :609), Verify `toChart` once (history:156) with every path already passing, which re-ran Chart, both Code and both Paths calls. Verify ran 2 rounds. The second analysis round (4 calls) is by design but avoidable. ≈5 rework-like attempts, one costly dead-end round → 2. |
| C9 | n/a | No agent states. |

**Total: 22/24.**

## Expert answers

One round, one question (`cast:who-orders`, `logs/r1-answers.json`): "A separate orderer (purchasing) … records the order number". Honoured: role `orderer` in the chart (`roles`, `Order.roles`, ask addressee), MAPPING Cast, RESULT Assumptions. No answer overridden.

## Main point losses

- C5: the parameter's default literal left in event texts.
- C8: a full rebuild for a chart text lint caught only at Verify, and a prompt/check contradiction in Code that costs a revise every Build.

## Findings

See `evaluation.json`. In short:

1. **skill/high** — run `mapping.mjs`'s event-text lint inside Chart's check (`formalize/processes/Formalize/triggers/formalize.ts` `chartProblems`, `prompts/Chart.md`), and let a description-only chart fix skip the Code/Paths rebuild. Verify round 1: "The paths all pass, but t…" → `toChart` for `Rejected.rejected …`.
2. **skill/high** — `Code/prompts/WriteCode.md:44-46` (write `out/logs/validate.txt`; list every file written) vs `Code/triggers/code.ts:38` (refuses it): "Check: written names out/logs/validate.txt, outside out/processes…" in both rounds.
3. **skill/medium** — `Formalize/handlers/main/formalize.ts` Analyse re-runs all four analyses for a `cast:` answer; spawn only the affected kinds.
4. **skill/low** — Chart prompt: name the parameter, not its default, in event texts.
5. **skill/low** — Report quotes a pre-MAPPING summary; questions' text not exported (`r1-questions.md` missing).

No `FRICTION:` lines exist (no LOG.md); the history lines above stand in for them.
