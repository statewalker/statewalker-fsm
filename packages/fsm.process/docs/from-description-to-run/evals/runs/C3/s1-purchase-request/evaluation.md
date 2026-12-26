# Evaluation: C3 / s1-purchase-request (alternative C, roles)

Evaluator with a fresh context. Scripts frozen to `/tmp/claude-0/s/123476035823/scratchpad/eval/C3/s1-purchase-request/scripts`; the work folder copied to `…/a` and `…/b` (session's `.home` and `logs/check` removed in the copies), each checked with `check.sh <copy>` one after the other. Extra evaluator-only paths in `…/c` (not counted for C2).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes --strict` → `valid: PurchaseRequest`, no warning; `check.sh`: `validate: ok; build: ok` (a and b); build hash `59c5dc29…` |
| C2 | 2 | 6 session paths, all `PASS` on both copies (ordered, ordered-3, rejected, rejected-2, rejected-3, rejected-6). Expected paths: large approved by both + ordered → `smoke-…-ordered` PASS; manager rejects → `smoke-…-rejected` (after a send-back) and `-rejected-6` PASS; send back once then approve → `smoke-…-ordered-3` PASS (ends within limit after the edit, `!ApproveFinance`); small approved + ordered directly → no run (smoke-ordered-2 NOT ENDED in the session, generator answered 1450 €), covered by the layers only (`static.txt`: route `FillRequest:submitted → ReviewRequest:approved → CheckAmount:withinLimit → OrderRequest:reask → OrderRequest:ordered`, case `CheckAmount:withinLimit` amount 999); finance rejects → no run (smoke-rejected-4 REFUSED, `value.decision must be one of "approve", "reject"`), layers only (route `… ApproveFinance:reask → ApproveFinance:rejected`, case `ApproveFinance:rejected`); robustness (send back twice, unchanged resubmission) → no run and not in the layers (the loop is taken once). Run: 4 of 6; with layers 5 of 6 (≥ ¾). My own paths in `…/c` (x-small amount 1000, x-finrej, x-robust: two send-backs with the same question and unchanged edit, then approve) all PASS, so the library is right; the gap is the paths. |
| C3 | 3 | MAPPING.md maps every sentence; chart has FillRequest, Review{ReviewRequest, EditRequest}, CheckAmount (`>` 1000 via `financeThreshold` default 1000), ApproveFinance (approval, no send-back), OrderRequest (orderNumber). Ends `ordered`/`rejected` with `rejectedBy`. Extras all traceable: requester's and buyer's decline → `rejected` (owner answers q1, q2), declined manager/finance forms → `rejected` (allowed), `buyer` an assumed role name. No agent, no child (expectation: avoid scope creep) ✓. |
| C4 | 3 | People are `asks` (fill/review/edit/finance/order, `kind: approval` for finance); the amount decision is a CEL table on `vars.request.amount <= params.financeThreshold` (process.fsm.json:507); no timers, agents or children needed. Hierarchy: `Review` is a real region with one purpose (the review loop), with description, outcome, inputs `request`, outputs `request`/`rejectedBy` its leaves write, and the cell `question` shared by its leaves. EditRequest shows the question and is prefilled (`defaults` from `vars.request`) — seen in the run: "Your manager sent the request back with a question: Can we reuse the desks…", fields `[Two standing desks] … [1450]`. Minor: `orderNumber` is not declared in the root's `cells` though the root outcome names it. No agent states: tier/effort and "Where this state sits" not applicable. |
| C5 | 3 | Descriptions are imperatives ("Ask the requester…", "Route the request…", "Have the manager review…"); outcomes are checkable facts; events name one fact each. Composite outcome ("The manager approved the latest version…; or rejectedBy names who ended it") is produced by ReviewRequest/EditRequest. Nit: CheckAmount's outcome ("above financeThreshold, or at most") is a tautology. |
| C6 | 3 | No code at all: every state's events are CEL tables (`set` with fixed values, no counters); the send-back loop has people in it and is unbounded as the source gives no bound; no imports. |
| C7 | 3 | All 6 `*.trace.json` byte-identical between a and b (`cmp`); final `vars:` lines identical; ends identical; no children, no files. Only the interleaving of the CLI's display frames differs. |
| C8 | 2 | `logs/metrics.json`: wall 482 s, expert wait 14 s → machine 468 s; 7 calls, `reworkCalls: 0`, no Check→Design or Review→Design send-back; one question round (2 questions). The Designer ran `check-c.sh` 4 times (RESULT.md: "The Designer ran the check four times, each including one `validate --strict`"; calls.jsonl shows Design with 12 Bash calls but does not list commands) → 4 validate attempts, no dead end. Cost $1.93. |
| C9 | n/a | No agent states. |

Total: 22 / 24.

## Expectations

- People's steps: requester form (item/reason/amount, required, amount ≥ 0.01) ✓; manager with approve/reject/sendBack + question ✓ (send-back without a question re-asks); finance approve/reject ✓; order number ✓.
- Decision from data: `> 1000` to finance, `≤ 1000` to ordering ✓ (strict, 1000 stays within; my x-small path with 1000 € ends `ordered` with `!ApproveFinance`).
- Loop: send back → edit (sees the question) → manager again ✓ (ordered-3, rejected).
- Ends: ordered (two routes) ✓ run both (large; small after an edit); rejected by manager ✓ run; rejected by finance — no session run.
- No agent, no sub-process ✓.
- Robustness path: no session path; my x-robust passes (`visits` ReviewRequest 3, EditRequest 2, ends `ordered`).

## Path checks

Each path pins its route (`State:event`) plus `!State` for every leaf off the route and `visits` for loops, so each is distinct (e.g. rejected-2 `!ReviewRequest`, rejected-6 has no EditRequest, rejected visits ReviewRequest 2). No `AMBIGUOUS` lines from check.sh. No `forms`/`vars` checks at all: `paths-needed` reports `NEEDED var request` and `NEEDED var question: no path checks it where it is used`, so nothing asserts that the editor sees the question or that finance/order read the approved version (the forms in the logs show they do). `check.sh` also prints `unproved … ApproveFinance:rejected, ApproveFinance:reask, OrderRequest:rejected, OrderRequest:reask`.

## Expert answers

- q1 (requester gives up → `rejected`, requester shown, no withdrawn end): honoured — FillRequest and EditRequest `rejected` on `declined`, `rejectedBy: "requester"` (process.fsm.json:180-186, 479-485); run rejected-2 and rejected-3 end `rejected` with `rejectedBy: requester`.
- q2 (cannot be ordered → `rejected`, no order number, no route back): honoured — OrderRequest `rejected` on decline sets only `rejectedBy: "buyer"` (653-658); no transition back. Not run by any session path.

## Findings

1. **engine (alt C tooling), high** — the smoke generator (`alternatives/C-roles/tools/static.mjs`, `answersFor`) only substitutes a wanted value when a `set` copies a single form field; `request` is an object literal, so every route answers FillRequest with 1450 € and the within-limit routes without a send-back cannot happen (RESULT.md "Findings left": "the generator always answers `FillRequest` with the first hand case, 1450 euros"). Fix: map object-literal `set` fields back to form fields, or pick the hand case matching the downstream decision case.
2. **engine (skill scripts and alt C), high** — `reask` is added to every ask leaf (`.claude/skills/fsm-process-from-description/scripts/routes.mjs:136`), also an approval ask whose events cover every schema-valid answer; the covering route for finance's rejection goes through an impossible re-ask and is REFUSED, and `ApproveFinance:reask` stays `unproved`. Fix: drop reask for leaves whose events cover the ask schema; route via the direct pair.
3. **skill / alt C prompts, medium** — Design.md forbids path files ("No path files. Do not write `paths/*.json`"), so unreproduced smoke routes are only contested, and Review.md let the Reviewer accept them as "fair". Fix: Design.md requires a hand path for each end with no passing smoke path and for a loop taken twice (with `forms`/`vars` checks for NEEDED crossings); Review.md treats an end with no passing run as `toDesign`; `tools/check-c.sh` makes it a hard finding.
4. **scenario, low** — expectations.md's robustness path asks for an unchanged resubmission; alt C's generator takes each loop once by design, so the expectation can only be met by a hand path. Say so in the scenario or in alt C's Design.md.

No `FRICTION:` lines exist (there is no LOG.md); the evidence is RESULT.md, `logs/engine-files/model/review.json` and `logs/check/static.txt`.

## Top three changes to alternative C

1. `alternatives/C-roles/tools/static.mjs` (`answersFor`): carry decision-case values through object-literal `set` expressions so within-limit (and any field-of-object) routes are playable.
2. `alternatives/C-roles/tools/static.mjs` (route cover) / skill `scripts/routes.mjs`: no `reask` pair for an ask whose rules cover every schema-valid answer; generate the direct rejection route.
3. `alternatives/C-roles/processes/Roles/prompts/Design.md` + `Review.md` + `tools/check-c.sh`: let the Designer write hand paths for ends left without a passing run and for a second loop round, and make "an end of the top process with no passing path" a hard check finding rather than an acceptable contest.
