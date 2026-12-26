# Evaluation: s1-purchase-request, v13 (Formalize export)

**Solved copy:** no agent tool call opened a file under `scripts/test/purchase`. `grep -rI "scripts/test" ` over the run folder (`/tmp/claude-0/s/095379950585/scratchpad/fzi/v13/s1-purchase-request/`, engine homes, `out/`, `expert/`) and this work folder gives no match, and no such path exists in the repository.

Reruns were done on copies under `/tmp/claude-0/s/095379950585/scratchpad/fzi/v13/s1-purchase-request/eval/s1-purchase-request/` (`a`, `b`; `c` for the evaluator's extra paths), with a frozen copy of the skill's scripts (`…/eval/s1-purchase-request/scripts`) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: PurchaseRequest`; `build.txt`: `PurchaseRequest dd7eaa68…`; summary: `validate: ok; build: ok`, `static: ok, 0 warning(s)`. |
| C2 | 2 | `check.sh a`: exit 0, 13/13 PASS. Expected paths: small ordered (gen-ordered-2..6, amount 1000), large ordered (gen-ordered-1, 1001), manager rejects (gen-rejected-4; declined gen-rejected-3), finance rejects (gen-rejected-6; declined gen-rejected-1), send back once then approve (gen-ordered-2). **Missing:** the robustness path (send back twice with the same question, second resubmission unchanged). The evaluator's version (`c/paths/robust-sendback-twice.json`) passes: `route: … ManagerReview -sentBack-> AnswerQuestion -resubmitted-> ManagerReview -sentBack-> AnswerQuestion -resubmitted-> ManagerReview -approved-> CheckAmount -aboveThreshold-> FinanceReview -approved-> Order -ordered-> (end)`. 5 of 6 expected paths: ≥ ¾. |
| C3 | 3 | MAPPING.md quotes every sentence of the source; each maps to one state (`FillIn`, `ManagerReview`, `AnswerQuestion`, `CheckAmount`, `FinanceReview`, `Order`) and the two ends `ordered`/`rejected`. Finance has no send-back event (`process.fsm.json` FinanceReview events: `approved`, `rejected`). Declined forms go to `rejected`, an end the source names ("when anyone rejects it"). The orderer role and the orderer's decline are expert answers. Re-asks on blank fields are input checks, not invented stages. Nothing invented. |
| C4 | 3 | People are `asks` (`fillIn`, `managerReview`, `answerQuestion`, `financeReview`, `order`); the amount decision is a table leaf (`CheckAmount`, `vars.amountEur > params.financeThresholdEur`); no children, no agents (expectations: none needed; `logs/coverage.json` `"agentStates": []`). The edit form shows the question (`message: "Your manager sent the request back with this question: ${vars.managerQuestion}"`) and is prefilled (`defaults`). Hierarchy: flat, one root with an outcome and `outputs.orderNumber` written by `Order`: right for six steps. Agent tiers/efforts: none to list; no "Where this state sits" prompt exists to quote (no agent job in any run). |
| C5 | 3 | Descriptions are imperatives ("Approve the request, reject it, or send it back…"); outcomes are facts ("The request carries the order number recorded by whoever ordered it."); each event names one fact ("The manager sent the request back with a question."). Root outcome produced by `Order` (ordered) and by the rejections (MAPPING.md "Goals"). Weakest: `CheckAmount`'s outcome "…is compared with financeThresholdEur" states the act rather than the routing. |
| C6 | 3 | Tables only (RESULT.md "Library": 6 table leaves, 13 rules, no code); the static check proves determinism (`cases: ok (6 table leaves, 379 cases…)`); every loop passes through a person who may decline; nothing imported. |
| C7 | 3 | `check.sh a` then `check.sh b`: same summary except timings; every `*.trace.json` byte-identical (`cmp`), `route/visits/vars/ended` lines identical in every path log; `children: {}` everywhere. |
| C8 | 3 | `logs/metrics.json`: 1 question round (3 questions), 13 agent calls, `reworkCalls: 0`, one Validate and one Verify visit (`rootVisits`), machine time 365 s (wall 383 − expert 18), $1.53. Analyse ran twice by design (before and after the answers), no send-back. |
| C9 | n/a | No agent states. |

**Total: 23 / 24.**

## Expert answers

All three are honoured:
- `cast:who-orders` (assume: a separate orderer role) → role `orderer` on `Order` (`process.fsm.json` `roles`).
- `states:decline-after:Order` (fact: rejected) → `["Order","rejected",""]`; path gen-rejected-7 ends `rejected`.
- `states:condition:AnswerQuestion` (assume: unchanged resubmission goes back) → `resubmitted` needs only non-blank item and reason, no change check; gen-ordered-2 resubmits the same values and reaches the manager again; the evaluator's two-lap path too.

## Expectations

- Requester form (item, reason, amount): ✓ `fillIn` schema. Manager with three outcomes: ✓. Finance approve/reject: ✓. Order number entry: ✓.
- amount > 1000 → finance, ≤ 1000 → order: ✓ (gen-ordered-1 at 1001, gen-ordered-2 at 1000; `>` not `>=`).
- Loop with the question shown: ✓ (gen-ordered-2's log shows the edit form with "this question: x").
- Ends: ordered by two routes, rejected by manager and by finance: ✓.
- No agents, no sub-processes: ✓.
- Robustness path: chart handles it (evaluator path passes), but the session has no such path.

## The path checks

Each path pins its `route` (checked: changing gen-ordered-2's `CheckAmount:withinThreshold` to `aboveThreshold` gives `FAIL x (route CheckAmount:aboveThreshold: not found after ManagerReview)`), so paths are distinct and no `AMBIGUOUS` line appears. But `vars` pins only `amountEur`, the same 1000 on every small path; no path checks `orderNumber` on an ordered end or its absence on a rejected one, nor that the edit form carries the manager's question. Those are weak checks, though not vacuous ones, since the routes differ.

## Findings

1. **skill, high**: the generated paths take each loop once, and the Paths stage writes hand paths only for `NO CASE` rules or unproved ends. So the expectations' two-lap unchanged resubmission is never run, and the answer `states:condition:AnswerQuestion` gets a single lap. *Fix:* `.claude/skills/fsm-process-from-description/scripts/smoke.mjs` `generatePaths`: for each loop through a person's ask, also emit a path that takes it twice with the second answer equal to the first. In Formalize, turn each answered `states:condition:*` into a path requirement (`formalize/processes/Paths/prompts/WriteCases.md`, a new "Answers to prove" section fed from Record).
2. **skill, medium**: generated `vars` pin only the decision input. *Fix:* in `smoke.mjs` `generatePaths`, add the root outputs a route writes (`orderNumber`) to `vars`, and add a `forms` text check where an ask interpolates a variable set earlier on the route. Also use a within-threshold amount off the boundary for one path.
3. **engine, low**: `scripts/paths-needed.mjs:80` counts branches from the declared `route` only, though the comment at line 79 says route and trace. The evaluator's route-less paths took both `CheckAmount` branches yet got "0 taken by a path". Also, `FinanceReview:reask`, which the form's schema makes impossible, shows up as "unproved" and as a "Contested check" left to the owner. *Fix:* add the trace's pairs to `taken`, and drop pairs the schema proves unreachable from `unproved` and from Report's contested list.

No session `FRICTION:` lines exist (the export has no `LOG.md`).

## Top three changes to Formalize

1. **Paths stage** (`formalize/processes/Paths/process.fsm.json` + `prompts/WriteCases.md`): always write hand paths for the loops and the answered conditions (here: send back twice, the second resubmission unchanged), not only for NO CASE rules and unproved ends. This would have closed C2.
2. **Verify/Check** (`formalize/processes/Formalize/prompts/Check.md` or the trigger in `triggers/formalize.ts`): refuse a path set whose ordered paths do not pin the root's declared outputs (`orderNumber`). This makes the outputs checked facts.
3. **Report** (`formalize/processes/Formalize/prompts/Report.md`): do not list schema-impossible reask pairs as contested checks for the owner. Name them as proved unreachable instead, which removes noise the owner cannot act on.
