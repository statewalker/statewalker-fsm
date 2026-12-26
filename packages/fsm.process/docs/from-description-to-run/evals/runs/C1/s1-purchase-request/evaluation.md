# Evaluation: C1 / s1-purchase-request (alternative C, roles HFSM)

Evaluator with a fresh context. Everything below was rerun on copies with a frozen copy of the skill's scripts
(`/tmp/claude-0/s/123476035823/scratchpad/eval/C1/s1-purchase-request/scripts`), `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.
Copies: `…/eval/C1/s1-purchase-request/a` and `…/b` (the work folder as exported), `…/c` (the evaluator's own probe paths, run only to judge fidelity; they do not count for C2).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` → `valid: PurchaseRequest` (no warnings); `cli validate --strict` → `valid: PurchaseRequest`; build → `PurchaseRequest dcb2139b…` (`a/logs/check/build.txt`). check.sh on a and b: `validate: ok; build: ok`. |
| C2 | 0 | The work folder has two paths, both PASS on a and b: `smoke-PurchaseRequest-ordered (ordered)` and `smoke-PurchaseRequest-rejected (rejected)`. Against the five minimum paths of `expectations.md`: large approved by both + ordered ✔ (route `FillRequest -submitted-> ReviewRequest -approved-> CheckAmount -financeNeeded-> ReviewFinance -approved-> OrderRequest -ordered->`); small approved + ordered ✘; manager rejects ✘; finance rejects ✘; send back once then approve ✘; robustness (send back twice unchanged) ✘. The `rejected` smoke path is the requester **withdrawing** after a re-ask (`route: ["FillRequest:rejected"]`), not one of the expected rejections. check.sh itself says so: `unproved  PurchaseRequest: 8 of 15 pair(s) no path's trace takes …: ReviewRequest:sentBack, ReviewRequest:rejected, …, CheckAmount:financeNotNeeded, ReviewFinance:rejected, …`. The layers do not rescue them: `logs/check/static.txt` prints only counts (`routes: ok (PurchaseRequest 15 pairs, 7 covering routes)`, `cases: ok (5 table leaves, 429 cases, 11 from cases.json)`), not the routes or rule cases, so by the prompt's rule none of the missing ends/loop counts as covered by the layers. 1 of 5 (1 of 6 with robustness) < ½ → 0. Note: the library itself is right on all of them (see C3 probes); the score is for what the folder proves. |
| C3 | 3 | Every sentence of the source is in `MAPPING.md:9-16` and in the chart: requester form (`FillRequest`, item/reason/amount), manager 3-way (`ReviewRequest` approve/reject/sendBack with question), loop (`ReviewRequest sentBack → FillRequest`, form reopens with the question and last values), amount > 1000 decision (`CheckAmount`, `>` so 1000 goes straight to ordering, `cases.json` "exactly 1000 euros" → `financeNotNeeded`), finance approve/reject only, order number entry (`OrderRequest`), ends `ordered`/`rejected`. Nothing invented: requester withdraw and buyer decline go to the source's `rejected` end (owner answers q1, q2); `status` and the role name `buyer` are listed as readings (`MAPPING.md:69,73`). Evaluator probes on copy c, all PASS: `ev-small` (1000 € → no finance → ordered), `ev-mgr-reject`, `ev-fin-reject` (1500 €), `ev-sendback-once` (form #2: "Your manager sent the request back with a question: Which model?", defaults `[Chair] [Broken] [200]`; review #2 shows "You asked: Which model?"; edited values ordered), `ev-sendback-twice` (resubmitted unchanged twice, manager reached a third time, then rejected). |
| C4 | 3 | People are `asks` with roles (requester, manager, finance, buyer); the amount decision is a CEL table on `vars.amount` against `constants.financeThreshold` (`process.fsm.json:337-361`); no agents, children or timers — none needed (expectations: inventing them is scope creep). One flat process with no composites: right for this source. No agent states, so there is no `agent.tier`/`agent.effort` to judge and no agent prompt ("Where this state sits") to quote. |
| C5 | 3 | Descriptions are imperatives ("Ask the manager to approve the request, reject it, or send it back…", "Decide from the amount whether finance must approve too…"); outcomes are checkable ("item, reason and amount hold the request as the requester last submitted it…"); each event names one fact ("The manager sent the request back with a question.", "The amount read above 1000 euros."). The root outcome is produced by the leaves (`MAPPING.md:61-65`); final vars on the ordered run: `{"item":"x","reason":"x","amount":1000.01,"orderNumber":"x","status":"ordered"}`. |
| C6 | 3 | No process code: every state is a CEL table reading only `forms.<own ask>` or `vars.amount`, one event per rule, `set` values derived from the form (idempotent); the only loop has a person in it (manager) and is unbounded by the owner's answer q3; no imports. `cases: ok (5 table leaves, 429 cases …)`: no gap, no nondeterminism. |
| C7 | 3 | Copies a and b: both paths PASS on both; the run logs (`logs/check/smoke-*.txt`) are identical once run ids and timestamps are removed (`diff` → same); children `{}` on both; final vars identical. |
| C8 | 3 | `logs/metrics.json`: wall 348 s, expert wait 15 s → machine 333 s; 8 agent calls, cost 2.64 USD. Validate attempts: the Designer's three `check-c.sh` runs (RESULT.md:67 "ran the check three times … The first run's two smoke paths failed because the request form's defaults read values absent on the first visit; that was fixed"), ≤ 3. Send-backs: none (history: `designed → checked → accepted → reported`, no Check→Design or Review→Design/Analyse). The one `reworkCalls` is Publish → Publish (`step 8 "event":"revise" … "Run the script exactly as the instructions say"`): a pipeline hiccup in the last mechanical step, not a design dead end. |
| C9 | n/a | No agent states in the library. |

**Total C1–C8: 21 / 24.**

## Expectations, one by one

| expectation | verdict |
| --- | --- |
| requester form (item, reason, amount) | ✔ `FillRequest` ask `request`, all three required, amount ≥ 0.01 |
| manager decision, 3 outcomes, question on send back | ✔ `ReviewRequest`; a send-back without a (non-blank) question is re-asked (`cases.json` 2 rows) |
| finance approve / reject, no send back | ✔ `ReviewFinance` enum `approve`, `reject` |
| order number entry | ✔ `OrderRequest`, blank re-asked |
| amount > 1000 → finance; ≤ 1000 → ordering | ✔ in chart and cases; run only for > 1000 by the folder's paths; ≤ 1000 only by evaluator probe |
| loop send back → requester edits (sees question) → manager | ✔ in chart; **no path in the folder** runs it (Reviewer ran it once by hand, not kept: RESULT.md:56) |
| ends: ordered ×2 routes, manager reject, finance reject | 1 of 4 run by the folder's paths |
| minimum paths (5) | 1 of 5 run by the folder |
| no agents / sub-processes | ✔ none |
| robustness: send back twice, unchanged resubmit | ✔ by evaluator probe `ev-sendback-twice` (MAPPING.md:39 "the requester resubmits unchanged: accepted"); no path in the folder |

## Expert answers honoured

| id | answer | in the library |
| --- | --- | --- |
| q1 | giving up ends as rejected, no separate withdrawn end | ✔ `FillRequest` `rejected` on `forms.request.status == "declined"` → end `rejected`, `status: "withdrawn"`; run by `smoke-PurchaseRequest-rejected` (vars `status` withdrawn) |
| q2 | order impossible → the orderer declines, ends rejected | ✔ `OrderRequest` `rejected` on decline → end `rejected`, `status: "cancelled"` (proved by the cases layer, no path runs it) |
| q3 | no limit on send-backs | ✔ no counter, no bound; `ev-sendback-twice` loops three times |

No answer was overridden.

## Path checks

- The two smoke paths pin a `route` and `expect`; their ends differ, so check.sh prints no `AMBIGUOUS` line for the folder. They pin no `vars` or `forms`, hence the four `NEEDED` lines (item, reason, amount, question "no path checks it where it is used"), left open as "minor/optional" by the Reviewer (RESULT.md:55-56).
- The answers are machine-filled placeholders (`"item": "x"`, `"reason": "x"`, `amount: 1000.01`; manager approve with `"question": ""`): fine for a smoke run, but nothing in them would catch a form showing the wrong value.
- The `rejected` smoke path was chosen as the *shortest* covering route to `rejected` (`FillRequest:reask → FillRequest:rejected`, `static.json`), so the end the source actually names ("when anyone rejects it": manager, finance) is never run.
- check.sh's line `paths-needed: 4 crossings, 0 covered, 4 no path checks; keep 1 of 2 paths: smoke-PurchaseRequest-ordered` advises keeping a path that covers no crossing and implicitly dropping the only path to `rejected`: misleading.

## Findings

There is no `LOG.md` and therefore no `FRICTION:` lines; the findings rest on the engine record and the reruns.

1. **alternative C, high — one smoke path per end leaves most of the process unrun.** `alternatives/C-roles/tools/static.mjs` (section "3. Smoke paths from the covering routes", `byEnd[end] = shortest rt`) keeps only the shortest covering route per end: 2 of the 7 covering routes run, and the `rejected` one is a withdrawal, so the manager and finance rejections, the ≤ 1000 route and the send-back loop never run (C2 = 0 although the library passes all of them). **Fix:** write one smoke path per covering route (`smoke-<Process>-<end>-<n>.json`, 7 here; the routes already include the loop up to its bound), or at least one per (end, last deciding state) pair plus each loop taken once; add `vars`/`forms` checks from the case values so the `NEEDED` crossings close.
2. **alternative C, high — untested routes and data crossings are neither hard nor advisory, so nothing sends the work back.** `tools/check-c.sh` reports `hard: 0, advisory: 0` while check.sh prints 8 `unproved` pairs and 4 `NEEDED` crossings; the Reviewer judged them "minor, optional" because `prompts/Design.md:11` forbids path files ("**No path files.** Do not write `paths/*.json`"), and even ran the send-back by hand without keeping it (RESULT.md:56). **Fix:** in `check-c.sh`, turn each `unproved` pair on a loop or on a route to an end, and each `NEEDED` crossing, into an `advisory` item (a loop no run takes: hard); in `prompts/Review.md`, say that an unrun loop or end of the source is a send-back to Design; and either allow the Designer to write `paths/<name>.json` for loops or let static.mjs generate them (finding 1).
3. **alternative C, medium — the layer proof is not auditable.** `logs/check/static.txt` prints only totals (`7 covering routes`, `429 cases`), so neither the Reviewer nor an evaluator can see which routes and rule cases were proved. **Fix:** in `tools/static.mjs` (the `lines.push("routes: …")` block), also print each covering route and, per table leaf and event, the case that produced it (`examples`), into `static.txt`.
4. **alternative C, low — Publish needed a rework call.** History step 8: `"event":"revise"`, reason "Run the script exactly as the instructions say: it writes model/finish…". A haiku agent ran a mechanical script wrongly. **Fix:** make `Publish` in `alternatives/C-roles/processes/Roles/process.fsm.json` a code/CEL step that runs the script, or tighten `prompts/Publish.md` to a single exact command.
5. **skill (engine scripts), low — misleading "keep" advice.** `.claude/skills/fsm-process-from-description/scripts/layers.mjs:65` / `paths-needed.mjs:214` print `0 covered … keep 1 of 2 paths: smoke-PurchaseRequest-ordered`, recommending a path that covers nothing and implying the only `rejected` path can go. **Fix:** print the keep list only when `covered > 0`, and never propose dropping the only path to an end.
6. **scenario, low.** `expectations.md` counts rejected ends by who rejects (manager, finance) but the source also admits a requester withdrawal and an orderer decline once the owner answers; say whether a path to `rejected` via withdrawal counts towards "rejected" (here it was judged not to).
