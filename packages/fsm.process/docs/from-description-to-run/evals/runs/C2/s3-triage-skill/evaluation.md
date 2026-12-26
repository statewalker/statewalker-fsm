# Evaluation: s3-triage-skill, C2 (alternative C, roles)

Scores: **C1 3, C2 2, C3 2, C4 2, C5 2, C6 3, C7 3, C8 2. Total 19 / 24.** C9: **pass**. The run reached the expected end, and the route pin differs: see C9.

The evaluator reran everything with a frozen copy of the skill scripts (`/tmp/claude-0/s/123476035823/scratchpad/eval/C2/s3-triage-skill/scripts`) on the copies `a`, `b` (scripted) and `c` (real agent).

## Scores

### C1 Valid and built: 3
- `cli validate processes` → `valid: Triage`, no warnings.
- `check.sh a` → `validate: ok; build: ok`. The Designer's own `check-c.sh` reported `validate --strict: 0 error(s), 0 warning(s)` (logs/self-check/check.txt:1).
- `MAPPING.md: ok`.

### C2 Every path runs: 2
I reran 21 generated smoke paths (`check.sh a`): 16 PASS, 3 FAIL, 2 NOT ENDED.

| expected end or loop (expectations.md) | path | result on rerun |
| --- | --- | --- |
| ready-for-agent (with brief) | smoke-Triage-readyForAgent | **NOT ENDED**: `waits on nothing: Triage/OfferBrief`, because the generated path gives OfferBrief no answer. No path runs WriteBrief → Apply → Finish:readyForAgent. The layers cover it only pair by pair (WriteBrief:written→Apply, Apply:applied→Finish:readyForAgent): no single covering route contains it. |
| ready-for-human | smoke-Triage-readyForHuman | ends `readyForHuman` (inspect --history: `confirmed → brief → WriteBrief → written → applied → readyForHuman`), yet check.sh FAILs: `route ChooseComment:noComment: not found` |
| wontfix | smoke-Triage-wontfix | ends `wontfix` through WriteClosing; FAILs for the same route-pin reason |
| needs-info | smoke-Triage-needsInfo | ends `needsInfo` through WriteNotes. comment.md starts with the disclaimer and follows the template (`What we still need from you (@ari)`). FAILs on the route pin |
| grilling loop (Grill ↔ Answer) | smoke-Triage-cancelled-13 | PASS (`Grill:ask → Answer:answered → Grill:shaped`) |
| needs-info → needs-triage loop | out of run by design (run ends `needsInfo`; resumed via `priorNotes`/`replied`) | covered only by rule cases (`ReadItem` outputs, `CheckTransition:usual` when `replied`) |
| unconfigured (source: "tell the user to run /setup-matt-pocock-skills") | smoke-Triage-unconfigured | **NOT ENDED** at Direct. Every path shares the complete `labels` in `cases.json` `_params` |

Three of the four named ends reach the expected event, so the score is ≥ ¾ = 2. The main triage flow (evaluate → Verify → apply → a state end) is never run end to end: every path through Gather/Recommend/Direct ends `cancelled`. The prompt names `logs/check/static.txt`, but no such file exists; the routes and cases are in RESULT.md:58-232 and `logs/check/static.json`.

### C3 Fidelity: 2
MAPPING.md maps each stage of the source: buckets (Survey/Show/Pick), the conflicting-roles question (ResolveRoles), the missing mapping (Configured → `unconfigured`), the two pre-checks (Gather: redundancy and prior rejection), Recommend plus "Wait for direction" (Direct), Verify, Grill/Answer, the three wontfix kinds (WriteClosing), the quick override (ConfirmMove, OfferBrief, AskReason, skip grilling), unusual transitions (CheckTransition/ConfirmUnusual), resuming (priorNotes/priorSummary), the disclaimer (a root constant, checked in each writer's `when`), and the PR branch (`kind`). The roles are the ends and the decisions, not a copy of the label list as states, as the expectations ask.

Minus one point:
- `Direct` has `next: apply`, so an item reaches ready-for-agent or ready-for-human **unverified**. The source orders step 3 "Verify the claim. Before any grilling, check that the claim holds up" unconditionally. RESULT.md:10 admits it, and no owner was asked.
- Small inventions: the `unmatched` end ("assumed", MAPPING.md:75) and the `Settle` form. Each is justified in MAPPING.md, so they do not cost a further point.

The outside systems (tracker, posting) are modelled as agent work against a fake `gh` (`fixtures/bin/gh`), and RESULT.md "Untested/Outside effects" records the gap.

### C4 Right primitives: 2
- **Primitives that fit.** People are `asks` (9 forms). Decisions are declarative event rules (`RouteItem`, `ChooseComment`, `CheckTransition`, `Finish`). No children are needed. Each agent state has a prompt and a stand-in. Every file-writing agent has `Write`; Grill has `Edit` and `Skill`. Agent loops are bounded (`rounds.max 3 → checkFailed`).
- **Hierarchy (the fault).** The chart is flat: 26 leaves directly under `Triage`, and `Attention` is the only composite. `Attention` does have a description, an outcome and declared `outputs` (attention.md, item, mode, target) that its leaves write. But the phases RESULT.md:9-16 names (Start, Listings, The item, Evaluation, Quick override, Outcome) are not composites. As a result each agent's context comes only from the root. Quoted from the real Grill job (`.home/smoke-Triage-cancelled-13/runs/*/instances/root/jobs/agent.Grill.1.json`):
  > Where this state sits
  >
  > - Process Triage — Move issues and external PRs of a project's tracker through the triage roles, as the maintainer asks: show what needs attention, evaluate one item, or apply a state directly. Expected outcome: The item named or picked carries exactly one category role and one state role, with the comment that state calls for; …
- **Tiers.** Each agent state has a tier and an effort, its own or inherited from the root's `normal`/`medium`. None uses a vendor `agent.model`:

| state | tier / effort | fit |
| --- | --- | --- |
| Interpret | small / low | ok (classification) |
| Survey | small / low | ok (query + buckets) |
| Lookup | small / low | ok |
| ReadItem | small / low | ok (extraction) |
| Gather | normal / medium (root) | ok (codebase exploration) |
| Recommend | normal / medium (root) | ok (judging) |
| Verify | normal / medium (root) | ok; high effort would be defensible for PR checkout and tests |
| Grill | big / high | acceptable (domain modelling, ADR/glossary edits) |
| WriteBrief, WriteNotes, WriteClosing | normal / medium (root) | ok (writing against rules) |
| Apply | small / low | ok (mechanical tracker calls) |

### C5 Goals and events: 2
- **What holds.** Outcomes are checkable (WriteBrief: "comment.md starts with the AI disclaimer and holds the brief under ## Agent Brief…", enforced in its `when`). Each event description names one fact. The root's outcome is produced by Apply/Finish/ChooseComment/the writers (MAPPING.md "Goals"), and Attention's by Survey/Show/Pick.
- **Minus one.** The nine person states have descriptions that are statements, not imperatives ("The maintainer reads the recommendation and gives direction…", "The maintainer answers the round of questions.").
- **Expert answers.** None exist (see C8), so none was overridden.

### C6 Code: 3
There is no trigger or handler code: every decision is an event table (`when`/`set`). `scripted/index.ts` only exports `play("<State>")`, and `lib/standins.ts` imports only `../scripted/standins.json`. Loops with no person in them are bounded by `rounds`. The Grill↔Answer loop has a person in it, who can stop it.

### C7 Reproducible: 3
Copies `a` and `b` give identical PASS/FAIL/NOT ENDED lines. For every path, the `data/` files hash the same (for example needsInfo `3450dc1a` on both) and so does the world repo (`714d28e5`). Each run has one instance. Only timestamps differ.

### C8 Effort: 2
From `logs/metrics.json` and `logs/calls.jsonl`:
- **Time and cost.** Wall time 1247 s with expertWait 0, so machine time is about 21 min. 9 calls, $5.10.
- **Validate attempts.** The Designer ran `check-c.sh` 6 times (RESULT.md:3: "four on the first visit, two after the review"), each with `validate --strict`. That is 6 validate attempts.
- **Reworks.** One Review→Design send-back (calls 4→5); no Check→Design.
- **Dead end.** The Analyst's call failed with 'the agent left outputs missing: model/analysis.md, mod…' (logs/engine-history.txt:25-27), and Model:failed went on to Design. ≤ 6 attempts plus a dead end gives 2.

### C9 Real agent: pass
`CHECK_LIMIT=900 check.sh c claude smoke-Triage-cancelled-13`, run once. Six states ran with claude: Interpret, ReadItem, Gather, Recommend, Verify and Grill.

The run went `configured → named → read → evaluate → gathered → recommended → verify → verified → grill → shaped → cancelled` and **ended `cancelled`, as expected**. check.sh prints `FAIL … route Grill:ask: not found after Settle; visits Grill: 1, expected 2` because the real Grill found nothing to ask. grilling.md says: "No round of questions was put to the maintainer: the report, the glossary, ADR 1 and the reproduction already answer everything that would change the fix."

The agents' files are good:
- context.md has all five headings and finds `src/cart.js:8-9` applying the factor twice.
- recommendation.md says bug / ready-for-agent with reasoning.
- verification.md reproduced it in `scratch/` (`TEN: 81`, expected 90).
- grilling.md records what was established and decided. GLOSSARY.md is unchanged, and the fixture repo is byte-identical (`diff -r` clean), as the prompts require.

The failure is in the path's route pin, not in the library.

### Path checks themselves
- Every path pins only route, `!State` and visits. Paths-needed reports `34 crossings, 0 covered, 34 no path checks; keep 1 of 21 paths: smoke-Triage-listed-2`: 20 of 21 paths add nothing as data checks.
- Check.sh printed no `AMBIGUOUS` lines.
- Three route pins are infeasible (ChooseComment:noComment where the rules forbid it), so those checks are wrong rather than vacuous.
- 53 of 101 pairs are taken by no path's trace (`unproved` line).

## Expectations
- Triage roles are the ends and decisions, not label states: **yes** (Finish ends needsTriage/needsInfo/readyForAgent/readyForHuman/wontfix).
- Agent work for categorising, verifying and writing a brief, and people for maintainer decisions and reporter answers: **yes**. The reporter is "out of run".
- Outside systems as agent outputs or jobs, and the gap recorded: **yes** (fake gh, comment.md with the disclaimer, RESULT.md "Untested").
- PR branch: **yes**, the `kind` variable used in the prompts of Gather, Verify, Recommend and WriteBrief.
- Ends: **all four are modelled**. ready-for-agent with a brief is never run, and three ends run but fail their pins.

## Findings
See evaluation.json. In short:
1. **Alternative C silently lost its Analyst stage (high).** The Analyst `cd`'d into the repository and wrote `model/analysis.md` there; the engine failed it, and `Model:failed → Design` went on with no model or questions. Fix in `alternatives/C-roles/processes/Roles/process.fsm.json` (retry/revise, no failed→Design) and `tools/role-agent.mjs` (absolute output paths, no cd).
2. **The smoke generator ignores rule feasibility (high).** It produces infeasible routes, unanswered forms and shared params, and the main evaluate→apply flow never runs. Fix in `alternatives/C-roles/tools/static.mjs`.
3. **The hierarchy is flat (medium).** Fix in `prompts/Design.md` and `prompts/Review.md`.
4. **Path checks are vacuous and route pins too rigid for real agents (medium).** Fix in `static.mjs`.
5. **Verify can be skipped without an owner's answer, and person-state descriptions are not imperatives (low).** Fix in `Design.md` and `Review.md`.
6. **Scenario:** say how a needs-info "loop" spanning two runs is satisfied (low).

There are no `FRICTION:` lines: this export has no LOG.md.
