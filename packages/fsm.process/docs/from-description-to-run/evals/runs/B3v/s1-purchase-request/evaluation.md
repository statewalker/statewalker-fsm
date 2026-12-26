# Evaluation: B3v / s1-purchase-request (hybrid B)

Evaluator: fresh context. Everything below was rerun on copies with a frozen copy of the skill's scripts
(`/tmp/claude-0/s/447329204693/scratchpad/eval/B3v/s1-purchase-request/{scripts,a,b}`, `FSM_CLI=…/wt3/packages/fsm.process/scripts/cli.mjs`).

**Scores: C1 3, C2 3, C3 3, C4 3, C5 3, C6 3, C7 3, C8 3: total 24/24. C9: n/a (no agent states).**

Caveat that weighs on every score: the design session read `.claude/skills/fsm-process-from-description/scripts/test/purchase/`, a solved version of this scenario, before designing (LOG.md FRICTION line 1; RESULT.md "Provenance"). The session's chart has the fixture's six states and fourteen transitions, renamed (`AnswerQuestion`→`EditRequest`, `sendBack`→`sentBack`, `aboveThreshold`→`aboveLimit`; checked by diffing the two `process.fsm.json` transition lists). The work is correct, but this run does not measure the skill on an unseen source.

## C1 Valid and built: 3

- `node cli.mjs validate --strict a/processes` → `valid: PurchaseRequest` (rc 0, no warning).
- `node cli.mjs build a/processes --home …/buildhome` → `PurchaseRequest 8ba3b153…` (rc 0).
- `check.sh --static a` → `static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 1079 cases; 7 reads checked)`; `check.sh --mapping a` → `MAPPING.md: ok`.

## C2 Every path runs: 3

`check.sh a` (and `check.sh b`): `validate: ok; build: ok`, `routes: ok`, `cases: ok (6 table leaves, 365 cases, 8 from cases.json)`, 14 × PASS, exit 0, no AMBIGUOUS line. One note: `unproved PurchaseRequest: 1 of 18 pair(s) … FinanceReview:reask` (an engine-added reask no schema-valid answer can take; see findings).

| expected path | path file | result |
| --- | --- | --- |
| small approved + ordered | `gen-ordered-3/-4/-6` (≤1000 → `withinLimit` → `Order:ordered`, each with one reask) | PASS |
| large approved by both + ordered | `gen-ordered-1` (1001, `aboveLimit`, `FinanceReview:approved`) | PASS |
| manager rejects | `gen-rejected-4` (answer reject), `gen-rejected-3` (decline) | PASS |
| finance rejects | `gen-rejected-6` (reject), `gen-rejected-1` (decline) | PASS |
| send back once then approve | `gen-ordered-2` (`visits ManagerReview: 2, EditRequest: 1`) | PASS |
| robustness: send back twice, same question, an unchanged resubmit | `sendback-raises-amount` (two send-backs with "Does the price include the dock?", first resubmit unchanged at 900, second raises to 1200 → finance) | PASS |

No plain small path without any loop exists (the generator chose loop variants), but the route is covered by three.

### The path checks themselves

- `sendback-raises-amount` pins what makes it distinct: `visits EditRequest: 2`, `forms` (`managerReview#2` shows "Write the question you send the request back with.", `editRequest#1` shows the question, `managerReview#3` shows "The requester edited the request to answer your question: …", `financeReview` shows "1200"), `vars request.amount 1200, orderNumber PO-17`. Strong.
- The generated paths pin route, visits and `vars request.amount` (the input `CheckAmount` decides on: 1000 vs 1001, so the boundary is pinned). They never pin the end's outputs: no path checks `status`, so `gen-rejected-2`/`-5` (withdrawn) and `-7` (cancelled) would pass with the wrong status; no `gen-ordered-*` pins `orderNumber`. `gen-rejected-1`/`-6` and `-3`/`-4` have identical checks (decline vs reject); `trace.mjs ambiguous` skips pairs with the same route, so no AMBIGUOUS line is printed (`node scripts/trace.mjs ambiguous a/logs/check` → rc 0, no output). The checks are not vacuous, but weaker than they could be.

## C3 Fidelity: 3

MAPPING.md against the source: every sentence has a row (stages table, lines 7-16). Chart against MAPPING.md: `FillIn` (form what/why/amount), `ManagerReview` (approve/reject/sendBack + question), `EditRequest` (question shown, form pre-filled via `defaults`), `CheckAmount` (`vars.request.amount > params.financeLimitEur`, default 1000, after the manager: `process.fsm.json:86-89,111-120`), `FinanceReview` (approval kind, approve/reject only, no send-back), `Order` (records `orderNumber`). Ends `ordered`, `rejected`. Nothing invented: the decline routes go to `rejected` with a `status` (allowed by the rubric); the reasks for blank text are validation, not new steps; `financeLimitEur` is the source's 1000 made a parameter with that default. No agent, no child process (expectations: none needed).

## C4 Right primitives: 3

- People are `asks` (`questions` for FillIn/ManagerReview/EditRequest/Order, `approval` for FinanceReview); the amount decision is a table leaf (`CheckAmount`, two rules, `true` as otherwise); the loop is a transition (`EditRequest resubmitted → ManagerReview`), unbounded because each round has two people in it.
- No agent states, so no tiers/efforts to judge and no agent prompt's "Where this state sits" section to quote (the run's only agent prompts are the hybrid shell's own Design/Verify calls).
- Hierarchy: flat, one process with six leaves, no composites. For six leaves with one purpose this is fine; an "Approve" composite (ManagerReview, EditRequest, CheckAmount, FinanceReview) with outcome "approved or rejected" would be the only plausible grouping, and its absence costs nothing here. Data flows through declared `inputs`/`outputs` per leaf (`request`, `question`, `status`, `orderNumber`), and the root declares `orderNumber` and `status` as outputs.

## C5 Goals and events: 3

Descriptions are imperatives ("Review the request: approve it, reject it, or send it back…", `process.fsm.json:259`); outcomes are checkable ("request holds what to buy, why, and the amount in euros", `:149`); each event description names one fact ("The amount read above financeLimitEur", `:481`). The root outcome (`:4`) is produced by `Order` (`orderNumber`) and by the five `rejected` events (`status`), as MAPPING.md "Goals" states. Minor naming: the requester's give-up is an event called `rejected` with description "The requester gave the request up" (`:246`); it is documented and `status` distinguishes it.

## C6 Code: 3

No code: six table leaves, no trigger file, no imports. Rules are pure CEL over `forms`/`vars`/`params`; `set` writes fixed values (no increments). The only loops contain people. `cases: ok … 365 cases` (no nondeterminism, no gap).

## C7 Reproducible: 3

`check.sh` on copies `a` and `b`, one after the other: identical output (`diff` after removing timings: same). For all 14 traces, `end`, `vars`, child count (0), `files`, `visits` and the event sequence are identical between `a` and `b` (script comparison: 14 × `same`).

## C8 Effort: 3

LOG.md: validate by hand 1, check runs 6, no dead end, wall 22:09:32–22:11:45. `logs/shell/metrics.json`: `wallSec 195`, `agentCalls 2`, `reworkCalls 0`, `designTurns 1`, `questionRounds 0`, `reviews 1` (verdict pass), `costUsd 1.06`. No send-back. (The effort is low partly because the session had read the solved fixture.)

## C9 Real agent: n/a

The library has no agent state (`logs/shell` Trial: "No trial: the library has no agent state."), as the expectations require.

## Expert answers

No question round was opened (`questionRounds: 0`, no `r<n>-form.md`/`r<n>-answers.json`), so there is no expert answer to honour. RESULT.md "Decisions where the source is open" lists ten assumptions (strictly above 1000, declines → `rejected` with a status, orderer as a role), each a reasonable reading.

## Findings

1. **skill, high**: the skill folder contains a solved copy of this scenario (`.claude/skills/fsm-process-from-description/scripts/test/purchase/`), and the session read it. FRICTION: "the skill's folder holds `scripts/test/purchase/`, a solved version of this very source; the session read it before designing." Fix: move `scripts/test/` (purchase, join, layers.test.sh) out of the skill folder (e.g. `packages/fsm.process/test/skill-fixtures/`) and repoint the self-tests; at minimum SKILL.md says not to read `scripts/test/`. Rerun s1 afterwards.
2. **skill, medium**: generated paths never pin the end's outputs (`status`, `orderNumber`), and decline/reject pairs have identical checks without an AMBIGUOUS warning. Fix in the `--paths` generator (`scripts/static.mjs`/`smoke.mjs`): add the root outputs the trace holds at the end to `vars`; in `scripts/trace.mjs` `ambiguous`, also report identical-check pairs with different answers.
3. **skill, low**: an engine-added reask on an approval-kind ask that no schema-valid answer reaches is reported as `not generated` and `unproved`. FRICTION: "`--paths` prints `not generated` for a `reask` the engine adds to an approval form whose schema allows no unusable answer." Fix in `scripts/static.mjs`/`routes.mjs`: classify it as impossible by schema (the cases layer already shows no case yields it).
4. **skill, low**: SKILL.md puts MAPPING.md before the chart though its lint needs state/event names. FRICTION: "SKILL.md writes MAPPING.md before the chart, but its rows and lint need the chart's state and event names." Fix: SKILL.md splits it: source rows and open points in step 1, state/event columns after the chart, then `--mapping`.
5. **scenario, low**: the robustness expectation fixes "unchanged the second time"; the session's path resubmits unchanged the first time. Fix: `expectations.md` says whether the order matters.

## Changes to the hybrid that would have raised the score's meaning

The score is already full; these would make it trustworthy and the checks sharper:

1. **Shell / Intake** (`alternatives/B-hybrid/bin/run.sh` with `processes/Hybrid/prompts/Intake.md`): give the design session a skill copy without `scripts/test/` (and without any fixture that matches a scenario), so `skillDir` cannot leak a solution; and add to `prompts/Design.md` "do not read `<skillDir>/scripts/test/`".
2. **Code check** (`alternatives/B-hybrid/processes/Hybrid/prompts/Check.md`): add an advice line when a generated or kept path pins no root output (`status`, `orderNumber` here) and when two kept paths share identical checks, so Design adds them to `.scratch/paths`.
3. **Verify prompt** (`alternatives/B-hybrid/processes/Hybrid/prompts/Verify.md`): ask the reviewer to compare the chart with anything under `skillDir` the design session opened (from LOG.md) and flag a copied solution, and to check that each end's distinguishing output is asserted by some path.
