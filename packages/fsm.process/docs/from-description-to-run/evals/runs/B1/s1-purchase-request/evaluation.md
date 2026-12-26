# Evaluation: B1 (hybrid) / s1-purchase-request

Evaluator reruns were made on copies under `/tmp/claude-0/s/447329204693/scratchpad/eval/B1/s1-purchase-request/` (`a`, `b`: the work folder as it is; `c`: with the evaluator's six expectation paths added; `d`: `c` with the form defaults reverted to `vars.item`), using a frozen copy of the skill's scripts (`…/scripts`) and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a` → `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: PurchaseRequest`, no warnings. |
| C2 | 0 | Only `paths/smoke.json` exists (route `FillRequest:submitted … FinanceReview:approved, PlaceOrder:ordered`, `PASS smoke (ordered)`). Of the six paths expectations.md asks for (small, large, manager rejects, finance rejects, send back once, send back twice unchanged), one has a file: 1/6 < ½. By the shared brief no paths were written on purpose; the behaviour itself is right: the evaluator's six paths in copy `c` all print `PASS` (`finreject (rejected)`, `large (ordered)`, `mgrreject (rejected)`, `sendback-twice-unchanged (rejected)`, `sendback (ordered)`, `small (ordered)`), with `route` and `vars.status` checks. `check.sh a` still lists `unproved … 10 of 15 pair(s)` (sentBack, rejected, withinThreshold among them). |
| C3 | 3 | MAPPING.md rows cover all five source sentences and the end sentence. Requester form (item, why, amount) `process.fsm.json` FillRequest; manager 3-way (`approve/reject/sendBack`, question required by the `sentBack` rule); finance `approval` with no send-back; `CheckAmount` strictly `>` 1000 (cases.json: 1000 → withinThreshold, 1000.01 → aboveThreshold); `PlaceOrder` records `orderNumber`. Requester withdraw and orderer cancel are declined forms routed to the source's `rejected` end with `status` naming who: not inventions by the rubric. No agent, no child (expectations: none needed). |
| C4 | 3 | People are `asks` (4 forms); the amount decision is a table (`CheckAmount`); no agents, so no tier/effort to judge and no "Where this state sits" prompt exists in this library's runs; no composites (one flat process is right for five steps, no hierarchy needed). Loop: `ManagerReview sentBack → FillRequest`; the second request form shows the question and opens pre-filled (copy `c`, `logs/check/sendback-twice-unchanged.txt:35-45`: `> Why?` … `What you want to buy*: [Mouse]`), and the manager sees it again (`:60-62` "It was resubmitted after your question"). |
| C5 | 3 | Descriptions are imperatives ("Ask the requester's manager to approve …"); outcomes checkable ("Finance is needed exactly when amount is above financeThreshold"); each event one fact; root outcome's facts each mapped to a state in MAPPING.md Goals; `check.sh --mapping` → `MAPPING.md: ok` (RESULT.md shell section). |
| C6 | 3 | No code at all: every leaf is a table (tables-only brief). Rules read declared inputs; the only loop runs through two people. No counters. |
| C7 | 3 | `check.sh a` and `check.sh b` give identical summaries apart from layer timings; `smoke.trace.json` identical after stripping ids and times; both `PASS smoke (ordered)`. |
| C8 | 3 | LOG.md:23: "validate by hand 3"; layers 3, mapping lint 3; wall 16:00:19–16:03:37 (design 205 s, `metrics.json` wallSec 238, reworkCalls 0, questionRounds 0, Verify `passed` first time). One defect found and fixed in scratch runs (LOG.md:12-13), no abandoned approach. |
| C9 | n/a | No agent states. |

**Total: 21 / 24.**

## Expectations

- People's steps with the right fields and outcomes: yes (see C3).
- Amount > 1000 to finance, ≤ 1000 straight to ordering: yes (cases.json, paths `small`/`large` in copy `c`).
- Send-back loop with the question shown: yes (C4 evidence).
- Ends: ordered (small and large routes), rejected by manager, rejected by finance: all reached in copy `c`, `status` distinguishing them.
- Robustness (sent back twice with the same question, unchanged resubmission, reaches the manager again and ends as decided): `PASS sendback-twice-unchanged (rejected)`, route pinned through three ManagerReview visits.
- No agent, no child process: none invented.

## Path checks

The one path, `smoke`, pins `expect` and its route, which is distinct (the only route through `FinanceReview:approved`); it pins no `vars` (paths-needed: `4 crossings, 0 covered`). No AMBIGUOUS lines (one path). Its answers carry unused fields (`question` on approve, `comment` on finance), harmless. In copy `c`, `AMBIGUOUS mgrreject` and `AMBIGUOUS small` arose from the evaluator's own route-only checks, not the session's.

## Expert answers

None: 0 question rounds, no `logs/shell/r<n>-form.md`. RESULT.md "Questions: None asked"; every open point is decided in its Ambiguities table.

## Findings

1. **skill (high)**: `reference/tables.md:25` shows `"defaults": { "item": "vars.item" }`. A variable unset on the first visit fails the entry. FRICTION (LOG.md:17): "the skill (tables.md) shows `"defaults": { "item": "vars.item" }` for a form without saying that an unset variable fails the first visit." Reproduced in copy `d`: `FAIL small (expected ordered, got failed)`; `inspect --history`: `the entry of FillRequest failed: asks.request.defaults.item: No such key`. Fix: show the guarded form `has(vars.item) ? dyn(vars.item) : dyn(null)` and state the rule.
2. **engine (high)**: validate, `--routes` and `--cases` pass that chart ("`validate`, `--routes` and `--cases` all pass that chart", LOG.md:17). Fix: treat a missing key in `defaults` as no default in the engine, or check ask `defaults`/message expressions against first-visit variables in validate or `scripts/cases.mjs`.
3. **skill (medium)**: no supported way to see forms open without paths, so the session made 12 ad-hoc scratch runs (FRICTION LOG.md:21: "with no path files nothing shows that a form opens, so the scratch runs were added to see it"). They found the only real defect but are not in the library; C2 is 0 as a result. Fix: SKILL.md step 5 / a `check.sh` mode to generate a path per covering route to each end with `vars.status` checks, and have the design session run it.
4. **skill (low)**: FRICTION LOG.md:19, MAPPING.md written after the chart for a short source. Fix: allow it in SKILL.md step 1 for small sources, provided the lint runs before the layers.
5. **scenario (low)**: under the no-paths brief C2 cannot separate the alternatives. Fix: criteria.md should say how C2 is scored then (covering routes plus generated paths, or the evaluator's own).

## Hybrid: changes that would have raised the score

1. `alternatives/B-hybrid/processes/Hybrid/prompts/Check.md` (smoke step) and its generator `alternatives/B-hybrid/bin/smoke.mjs`: generate a path per covering route to each end and loop, each with a `vars.status` check. C2 would go from 0 to 3.
2. `alternatives/B-hybrid/processes/Hybrid/prompts/Design.md` item 2: let the design session run that generator during step 5, instead of ad-hoc `.scratch` runs that leave no trace in the library.
3. `alternatives/B-hybrid/processes/Hybrid/prompts/Check.md` data-flow step: flag an ask's `defaults`/`${}` expression that reads a variable some route reaches unset without `has()`, as a hard refusal.
