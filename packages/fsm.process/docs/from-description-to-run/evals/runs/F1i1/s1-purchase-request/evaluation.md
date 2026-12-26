# Evaluation: s1-purchase-request, F1i1 (F1 fractal HFSM formalizer export)

Evaluator reran everything on copies under
`/tmp/claude-0/s/064936123472/scratchpad/f1/F1i1/s1-purchase-request/eval/s1-purchase-request/` (`a`, `b`: the work folder;
`c`: the work folder with the generated paths replaced by three evaluator paths), with a frozen copy of the skill's
`scripts/`, `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, `CHECK_JOBS=2`.

The work folder was produced by F1, not by a skill session: no `LOG.md` and no `FRICTION:` lines exist, so C8 is scored from
`logs/metrics.json`, `logs/levels.json`, `logs/restarts.json` and `logs/formalize-history.txt`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: PurchaseRequest` (also with `--strict`); `cli build a/processes --home …` → `PurchaseRequest 942cf270…`; no warnings. `check.sh --static --paths a`: `static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 815 cases; 14 reads checked)`. |
| C2 | 2 | Regenerated paths are byte-identical to the session's (`cmp` of all 8). `check.sh a` and `check.sh b`: 8/8 `PASS`, each `logs/check/gen-*.txt` prints `ended (ordered)` / `ended (rejected)` as expected. Expected paths: large approved+ordered = `gen-ordered-1`; manager rejects = `gen-rejected-2`; finance rejects = `gen-rejected-1`; send back once then approve = `gen-ordered-2` (small, amount 1000). Small approved+ordered exists only with a re-ask in the middle (`gen-ordered-3/4/6`); no plain one. The robustness path (send back twice with the same question, unchanged resubmission) has **no** path file; the evaluator's `c/paths/eval-sendback-twice.json` (visits ManagerReview 3, EditRequest 2, then finance and order) PASSes, as do `eval-small-plain.json` and `eval-edit-raises-amount.json` (900 € edited to 1400 € after a send-back → `CheckAmount:financeNeeded` → `FinanceReview:rejected`). So the behaviour is right, but 5 of 6 expected paths are covered by the library's own files (≥ ¾ → 2). Not generated / untested by any path: `SubmitRequest:rejected`, `EditRequest:rejected`, `RecordOrder:rejected`, `FinanceReview:reask` (summary.txt "4 not generated"). |
| C3 | 3 | Every source sentence maps to a state (MAPPING.md table; chart checked against it): `SubmitRequest` (item, justification, amount), `ManagerReview` (approve / reject / sendBack), `EditRequest` (sees `${vars.question}`, edits defaults), `CheckAmount` (`vars.amount > params.financeThreshold`, default 1000), `FinanceReview` (`approval`: approve / reject, no send-back), `RecordOrder` (`orderNumber`). Ends `ordered` and `rejected`. No agent, no child process. `purchaser` role is the expert's answer to q1, not an invention. Declined forms routed to the source's `rejected` end are allowed by the rubric. Additions that stay inside the source: blank-answer re-asks, an optional rejection comment. |
| C4 | 3 | People are `asks` (5 forms, one per person step); the data decision is a table rule (`CheckAmount`); no per-item work, so no spawn (correct); no agent states (correct, expectations forbid them); no waits in the source and the expert answered "waits indefinitely" (q2), so no timers. Hierarchy: the rough plan has one part `HandleRequest` (`logs/f1/rough.json`), merged flat (`logs/merge.json` `"flattened": []`, `stateToPart` all → HandleRequest); a single flat process of six leaves sharing one set of cells is the right shape for this source: no composite would have one purpose of its own. Agent tier/effort: there are **no agent states**; the root carries an inert `"agent": {"tier": "normal", "effort": "medium"}` (process.fsm.json:714-716) copied from the rough plan, harmless but noise. No agent prompt exists, so there is no "Where this state sits" section to quote. |
| C5 | 2 | Descriptions are imperatives ("Ask the manager to approve the request, reject it, or send it back…"), outcomes checkable ("orderNumber holds the order number, or the purchaser's declined form is recorded."). Gaps found by the full `check.sh` (which F1's own final check never ran, it ran only `--static --paths`): `MAPPING.md lacks: PurchaseRequest/submitted PurchaseRequest/financeNeeded PurchaseRequest/financeNotNeeded` (MAPPING names no event of these states), and `CheckAmount.financeNotNeeded "…at or below the finance threshold." joins two facts ("or")` (a false positive of the lint, see findings). The root outcome "or its rejection is recorded" is vaguer than the rough contract's "rejected by the manager or by finance", and the chart's `rejected` end also takes declines by the requester and the purchaser, so the `rejected` exit no longer means what the contract (`rough.json` exit `rejected`: "An approver, the manager or finance, rejected the request.") says; RESULT.md flags this itself under Ambiguities. |
| C6 | 3 | No hand code: every leaf is a table (`6 table leaves, 815 cases`, `cases: ok`, `14 reads checked`); rules read only declared inputs (`logs/scopes.txt`); one event per case (no nondeterminism finding); no increments; the only loops pass through a person. |
| C7 | 3 | `a` and `b` (each `--static --paths` then `check.sh`): the same 8 PASS lines, the same route per path (hash of the route line equal for all 8), 29 run files each, the same end events; regenerated path files identical to the session's. No children in this library. |
| C8 | 3 | `logs/metrics.json`: `agentCalls: 5`, `reworkCalls: 0`, `questionRounds: 1`, `machineSec: 325`, `wallSec: 338`, `personWaitSec: 13`, `costUsd: 0.84`; `levels.json` `depthReached: 1`, `revisions: 0`; `restarts.json` `[]`; one Check run (`rootVisits.Check: 1`). No dead end. |
| C9 | n/a | The library has no agent states (expectations: "No agent states"), so there is no real-agent path to run. |

Total C1–C8: 22 / 24.

## Expectations

- Requester form (item, reason, amount): yes, `SubmitRequest.asks.request` (`item`, `justification`, `amount` ≥ 0, all required).
- Manager decision with 3 outcomes: yes, `decision` enum `approve | reject | sendBack`; sendBack requires a non-blank `question` (else re-asked).
- Finance approval (approve / reject): yes, `kind: approval`; no send-back.
- Order number entry: yes, `RecordOrder` (trimmed, non-blank).
- amount > 1000 → finance, ≤ 1000 → ordering: yes, strict `>`, threshold a parameter (default 1000); `gen-ordered-1` (1001) goes to finance, the 1000 paths do not.
- Loop send back → requester edits (sees the question) → manager again: yes; `form edit#1: Your manager sent your purchase request back with a question: Which model? …` (c/logs/check/eval-sendback-twice.txt), and the manager sees the earlier question on the next review.
- Ends: ordered (small and large), rejected by manager, rejected by finance: yes, as one `rejected` end distinguished by `rejectedBy`. No path checks `rejectedBy` (paths check only the route).
- No agent, no child process: honoured.
- Robustness (send back twice, same question, unchanged resubmission): behaviour correct (evaluator path passes, 3 manager visits), but no path in the library tests it.

## Path checks

All 8 generated paths pin only `route` (+ `expect`); none has `visits`, `vars` or `forms`. Route matching lets other steps
occur between the listed ones, so `AMBIGUOUS  gen-ordered-2: its checks also pass on gen-ordered-5`. `paths-needed`
reports `4 crossings, 0 covered, 4 no path checks` (`item`, `justification`, `amount`, `question`): no path checks that the
question reaches the requester, or that an edited amount is the one the threshold sees. The re-ask paths (`gen-ordered-3/4/5/6`)
are distinct by route (they pin the `reask` step) and are not vacuous.

## Expert answers honoured

- q1 (separate purchasing role places the order and records the number): honoured, role `purchaser` on `RecordOrder`.
- q2 (waits indefinitely, no deadline): honoured, no timer anywhere. But every decline row also accepts `"expired"`, which a host could trigger; RESULT.md notes this goes against q2.

## Hierarchy

One part (`HandleRequest`, depth 1, no sub-parts), flattened into one process of six leaves. That matches the source: one
phase that shares item / justification / amount / question across every step. No composite was needed and none was made.

## Findings

1. **skill (medium)**: `scripts/mapping.mjs` line ~52, the one-fact-per-event lint (`twoFacts`) flags `\bor\b` in a comparison ("at or below the finance threshold"), which is one fact (≤). Fix: exempt comparison phrases (`at or (below|above)`, `(less|more|greater|fewer) than or equal`, `equal to or`) from the `or` test, or match `or` only between two clauses with verbs.
2. **skill (low)**: `scripts/static.mjs` path generation (`--paths`) writes paths with only `route` checks, and one (`gen-ordered-2`) is then reported AMBIGUOUS by `check.sh` itself; it also never writes a path that runs a person loop twice. Fix: have the generator add `visits` for the states on its route (it knows them from the walk) and the end's `vars` the path's set rows write (`rejectedBy`, `orderNumber`), and generate one "loop twice with the same answers" path per person loop.
3. **F1 (high)**: `src/tools/final-check.sh` runs only `check.sh --static --paths`; the full `check.sh` run (MAPPING lint, event lint, AMBIGUOUS, paths-needed NEEDED) never happens, so the `MAPPING.md lacks: …submitted …financeNeeded …financeNotNeeded` gap reached the export unseen. Fix: after `--static --paths`, run `check.sh out` and hand any lint/AMBIGUOUS/NEEDED lines to the Report (or a Revise) stage.
4. **F1 (medium)**: contract drift is not checked. The rough contract's `rejected` exit means "the manager or finance rejected", but the Draft routed requester and purchaser declines (and `expired`) to `rejected` too, with no restart or question; RESULT.md only notices it afterwards. Fix: in `src/lib/merge.ts`, compare each leaf row that reaches a contract exit with the exit's `meaning` (e.g. its sender role against the roles the meaning names) and raise a contract change to the owning level; in `src/prompts/part/Draft.md`, say that a decline routed to an exit whose meaning does not cover it must be sent up as a contract change, not decided locally; in `src/prompts/fractal/Questions.md`, make "what happens when the requester / orderer declines" a question whenever a role has no decline in the text (it asked about non-action, q2, but not declines).
5. **F1 (low)**: `src/prompts/fractal/Report.md`: MAPPING.md must name every event of every state (the lint's `lacks` check); the Report agent wrote the stages but not the events `submitted`, `financeNeeded`, `financeNotNeeded`. Also the root `agent` block is copied into a library with no agent states (`process.fsm.json:714`): `src/lib/merge.ts` should drop it when no leaf is an agent.
6. **engine/F1 metrics (low)**: `logs/metrics.json` has `"questionRounds": 1, "questions": [0]` although the round asked two questions (`logs/r1-form.md`, q1 and q2). Fix the count in the metrics writer (`src/lib/f1.ts` or the harness `src/tools/harness.mjs`).
7. **scenario (low)**: the robustness path in `expectations.md` cannot be produced by a static generator that walks each loop once; state whether a formalizer whose paths are generated must add it by hand, or the evaluator should run it.

## Top three changes to F1 (files under `alternatives/F1-fractal-hfsm/src/`)

1. `tools/final-check.sh`: run the full `check.sh` after `--static --paths` and feed its lint, AMBIGUOUS and NEEDED lines back (would have fixed C5 and tightened C2's path checks).
2. `lib/merge.ts` (+ `prompts/part/Draft.md`): check each exit's leaf rows against the contract meaning and send widenings up as contract changes (the `rejected` drift).
3. `tools/skeleton.mjs` / the path step behind `final-check.sh`: post-process the generated paths with `visits` and end `vars` from their traces, and add one "person loop twice, unchanged answers" path (would have covered the robustness expectation, C2 → 3).
