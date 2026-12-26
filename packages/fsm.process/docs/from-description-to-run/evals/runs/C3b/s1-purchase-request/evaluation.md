# Evaluation: C3b / s1-purchase-request (alternative C export)

Rerun with a frozen copy of the skill's scripts (`/tmp/claude-0/s/123476035823/scratchpad/eval/C3b/s1-purchase-request/scripts`) on fresh copies `…/a` and `…/b`, plus a copy `…/x` holding 4 paths the evaluator wrote. Nothing else in the repository was changed.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`. `routes: ok (PurchaseRequest 18 pairs, 8 covering routes)`, `cases: ok (6 table leaves, 1949 cases…)`. No warnings. |
| C2 | 2 | All 9 kept paths PASS on a and b. Minimum paths: small approved+ordered (`ordered-2`) ✓, large both+ordered (`ordered`, but with `financeThreshold: 200`, amount 240) ✓, manager rejects (`rejected-6`) ✓, finance rejects (`rejected-4`, threshold 200) ✓, send back once then approve (`ordered-3`) ✓. The **robustness path** (two send-backs, the second resubmission unchanged) has no path: 5 of 6, so 2. The evaluator's `e-robust` (ManagerReview visits 3, Revise 2, same value twice) PASSES, so the library handles it. |
| C3 | 3 | MAPPING.md maps each sentence to a state. Nothing is invented: declines (requester, manager, finance, orderer) go to the source's `rejected` end with `stopped.cause` (owner's q2, allowed by the rubric). "Anyone on the team" is marked out of scope with a reason. |
| C4 | 3 | Four forms (request, managerReview with approve/reject/sendBack + question, financeReview approve/reject, order). `CheckAmount` is a table decision `vars.request.amount > params.financeThreshold` (default 1000). No agent, no child. That is right: the expectations call either one scope creep. The composite `ManagerApproval` holds the send-back loop and has a description, an outcome, `outputs` (request, stopped) and a `question` cell. The manager's form shows the question on re-review. No agent state, so there is no tier or effort to judge. |
| C5 | 2 | Leaf descriptions are imperatives, outcomes are checkable ("orderNumber holds the number…"), and each event description names one fact. One miss: the composite `ManagerApproval`'s description, "The manager reviews the request; each question goes to the requester…", is a statement, not an imperative. |
| C6 | 3 | No code files. Rules read only forms/vars/params. The unbounded loop has people in it (q3: no limit; manager or requester ends it). |
| C7 | 3 | a and b give identical output apart from the cases timing (`199 ms` vs `183 ms`). Each path's trace (end, steps, visits, children, files, vars) is identical once UUIDs and timestamps are stripped. |
| C8 | 2 | `logs/metrics.json`: 10 calls, 3 rework calls (one Review→Design send-back: Design, Check and Review again), wall 630 s less 13 s expert = 617 s machine, $2.05. The Designer's transcript shows 5 `check-c.sh` runs (Bash calls 9, 11, 13, 15 in Design 1; 16 in the rework): ≤ 6. |
| C9 | n/a | No agent states. |

## Path checks

No AMBIGUOUS line for the kept paths. But the checks are thin:
- Generated re-asks are mixed into the main paths. `rejected-6` (manager rejects) first sends back with no question; `ordered-2` first gives a blank order number.
- No `vars` check of `stopped` or `orderNumber`.
- `NEEDED … var question (ManagerReview → Revise): no path checks it where it is used`.
- `unproved … FinanceReview:reask`.

The finance branch runs only at a lowered threshold. The evaluator's `e-large-default` (1500) and `e-exact1000` (`!FinanceReview`) pass at the default.

## Expert answers

- q1 (separate `orderer` role) is honoured: the `Order` addressee role is `orderer`.
- q2 (every decline goes to `rejected` with who and why) is honoured: `stopped` is `{by, cause}` on each decline rule.
- q3 (no limit on send-backs) is honoured: there is no `rounds` on ManagerReview/Revise.

## Top changes to alternative C

1. `alternatives/C-roles/tools/static.mjs`: generate the branch paths at the parameters' defaults, using the rule cases' amounts (1000.01), not at a lowered threshold. Generate each loop twice with an unchanged answer (the robustness path).
2. `alternatives/C-roles/processes/Roles/prompts/Design.md` (and `tools/check-c.sh`): let the Designer add hand-written paths that the check runs beside the generated ones. The Reviewer named this exact gap and could only accept it (`review.json`: "the Designer may not write path files by hand").
3. `alternatives/C-roles/tools/static.mjs`: keep re-asks out of the main covering-route paths, and add `vars` checks of the end's outputs and a `forms` check of the question shown in `Revise`.

## Findings

See `evaluation.json`. There is no LOG.md, so there are no FRICTION lines to quote.
