# Evaluation: s4-code-review-skill, C1 (alternative C, roles)

Total **21 / 24**; C9 **pass**. Reran by the evaluator on fresh copies `…/scratchpad/eval/C1/s4-code-review-skill/{a,b,c}` with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`; `routes: ok (AxisReview 8 pairs, 2 covering routes; CodeReview 29 pairs, 13 covering routes)`; `cases: ok (15 table leaves, 5924 cases, 6 from cases.json)`. |
| C2 | 1 | Both reruns: `PASS smoke-CodeReview-reported`, `PASS smoke-CodeReview-emptyDiff`; `FAIL smoke-CodeReview-badRef` (ends `badRef` by `CheckFixedPointGiven -fixedPointGiven-> PinFixedPoint -badRef->`, but its route expects AskFixedPoint); `FAIL smoke-CodeReview-cancelled (expected cancelled, got reported)`; `FAIL smoke-CodeReview-setupNeeded (expected setupNeeded, got reported)`. Expected: reported ✓, badRef (ends right, check FAIL), emptyDiff ✓, no spec → Spec skipped ✗ (no path), missing-spec ask loop ✗ (no path). `logs/check/static.txt` prints counts only, so the layers are not credited for the unrun ones. |
| C3 | 3 | MAPPING.md covers each step: CheckTracker (setup), CheckFixedPointGiven/AskFixedPoint, PinFixedPoint (rev-parse, three-dot diff, log, non-empty), FindSpec in order + AskSpec, ListStandards (CODING_STANDARDS/CONTRIBUTING checked by rule), Review (parallel), Aggregate + Present (two sections, no rerank). Two-sentence conflict (no spec, step 2 vs 4) resolved and recorded; out-of-scope rows with reasons. No invention beyond q2's EndWithoutReport. |
| C4 | 3 | Parallel axes: `Review` spawns `AxisReview` per axis, `forEach: vars.hasSpec ? ["standards","spec"] : ["standards"]`, key `"review-" + item` — the no-spec skip is a branch. Each axis an agent state with its own prompt; the smell baseline is in `AxisReview/prompts/ReviewStandards.md` (all twelve smells; C9 prompt contains "Refused Bequest"). Git via agent PinFixedPoint with `Bash`; repo is the start param `repo`. Results flow up through shared `reviews/<axis>.md` into `standardsReport`/`specReport`. People are `asks`; decisions tables; `Present` is a composed `write`, so findings cannot be merged. Tiers: PinFixedPoint small/low; FindSpec, ListStandards, Aggregate, ReviewStandards, ReviewSpec normal/medium (inherited). Fit, Aggregate could be small/low. Prompt context (C9, `agent.ReviewStandards.1.json`): "Where this state sits — Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes … Started by its state CodeReview › Review — Review the diff along each axis at the same time, each review by a sub-agent of its own with a fresh context … variable `hasSpec` = true … Process AxisReview — Review the diff along one axis, apart from the other axis." |
| C5 | 2 | Imperative descriptions; composite goals traced in MAPPING "Goals". Disjunctive outcomes: CheckFixedPointGiven "… or it is missing"; Review's `failed` event: "The work failed." (no fact named). |
| C6 | 3 | No trigger code; CEL tables only; fixed spawn keys; `rounds: {max: 3, onExhausted: failed}` on PinFixedPoint, FindSpec, ListStandards, Aggregate; person loops (AskFixedPoint, AskSpec) unbounded with decline. |
| C7 | 3 | a and b identical lines and routes; `children: {"AxisReview":2}` on reported/cancelled/setupNeeded in both; `review.md` md5 `4a6720076e90…` in both. |
| C8 | 3 | `logs/metrics.json`: wall 671 s, expert wait 21 s, machine 650 s, 7 calls, `reworkCalls: 0`, $3.37. RESULT.md: "The Designer ran the check three times" → 3 validate attempts; no dead end. |
| C9 | pass | `check.sh c claude real-reported` (CHECK_LIMIT=900; the session's `smoke-CodeReview-reported` with its `route` removed, since it pins `Aggregate:revise`): `PASS real-reported (reported)`, all six agent states real, `children: {"AxisReview":2}`. `review.md` has `## Standards` (JSDoc hard violation, whole-word names, possible Duplicated Code as a judgement call) and `## Spec` (missing discount line, `> 100` vs "100 euros or more"), then "Summary: Standards: total findings 3, …; Spec: total findings 2, …" — no cross-axis winner. |

## Expectations

- Sequence (pin, ask when absent, fail early on bad ref/empty diff, find spec, standards, parallel reviews, aggregate): in the chart; badRef and emptyDiff end before any child (children `{}`).
- Parallelism as two children, own prompts, baseline in the Standards prompt: met.
- No spec as a branch: met in the chart (forEach), run by no path.
- Aggregation keeps two sections: met (composed `write`).
- Git through an agent with Bash/Read: declared.
- Ends: reported ✓, badRef ✓ (end), emptyDiff ✓; no-spec and ask-spec loop unrun.
- Repo as start input used by prompts and stand-ins: met (`repo` = `$FIXTURES/repos/orders`).

## Path checks

The paths check only `route` and `expect`; paths-needed `17 crossings, 0 covered`: no `files`/`vars` checks, not even review.md's two headings. The reported route pins an incidental `Aggregate:revise`. No AMBIGUOUS lines (not every path passed).

## Expert answers

q1 (stop without a tracker; no issue reference → next source), q2 (one failed review still reports the other, no retry, both failed → failed), q3 (dismissing AskSpec cancels; "no spec" goes on) are honoured by the chart (CheckTracker first; EndWithoutReport, no `rounds` on axis agents, Review `failed`; AskSpec decline → cancelled). The Reviewer's open point — an unreadable tracker document is not noticed — falls short of q1's intent but does not override it.

## Findings

See `evaluation.json`: (1) shared `_params` make setupNeeded/cancelled/badRef infeasible (static.mjs:193); (2) no-spec branch, spec-ask loop and a failed review are run by no delivered path, and static.txt shows no routes; (3) routes pin incidental revises via path-keyed stand-ins (Design.md:11), and paths check no files; (4) disjunctive outcomes, vague `failed` event, Aggregate tier.

## Top three changes to alternative C

1. `alternatives/C-roles/tools/static.mjs`: per-path start params from rule cases (not one `_params` for all).
2. `alternatives/C-roles/tools/static.mjs`: one path per covering route/loop edge (noSpec, specNotFound, EndWithoutReport), routes printed in static.txt, a `files` check from each end's outputs; prefer routes without `revise`.
3. `alternatives/C-roles/processes/Roles/prompts/Design.md` (line 11) and `prompts/Review.md`: stand-ins keyed on inputs, not path names; the Reviewer's passing scratch paths copied into `paths/`.
