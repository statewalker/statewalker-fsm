# Evaluation: s3-triage-skill, F1i2 (F1 fractal HFSM export)

Evaluator reruns: frozen scripts at `/tmp/claude-0/s/064936123472/scratchpad/f1/F1i2/s3-triage-skill/eval/s3-triage-skill/scripts`, run with `FSM_CLI=…/packages/fsm.process/scripts/cli.mjs` and `CHECK_JOBS=2`. The copies are `a`, `b` (the export as it is) and `c` (a diagnostic copy with `prompts/RecommendRoles.md` removed). Copy `c` is only for diagnosis. The scores apply to the library as exported.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 0 | `cli validate a/processes` → `error P3 Triage Triage/prompts/RecommendRoles.md: prompt "RecommendRoles" names no state`. `validate --strict` and `build` stop on the same error. `RecommendRoles.md` is byte-identical to `Recommend.md` (`cmp` reports no difference). The merge wrote it at Merge 2 (`logs/formalize-history.txt:173`), from part root.9's earlier round (`:1015`). In copy `c` (file removed), validate gives `valid: Triage`, strict validate is clean and build succeeds, so this single file is the only blocker. |
| C2 | 0 | The export has no `paths/`. `check.sh --static --paths a` stops at `static: 1 error(s)` (P3), and `check.sh a` and `check.sh b` both print `VALIDATE FAILED`, so no expected end has a passing path. Diagnostic run on `c`: `static: 4 error(s), 20 warning(s) (… 38/38 states reached, 13 ends witnessed …)` and `paths: 7 generated for Triage (6 pass, 1 fail), 86 not generated; ends 3/11`. The expected ends readyForAgent, readyForHuman, wontfix (closedImplemented/closedRejected) and needsInfo are all `not generated … (Triage/CheckSetup: the simulated data takes setupNeeded, not configured …)`. `gen-overrideDeclined` FAILs with `expected overrideDeclined, got failed`. |
| C3 | 3 | MAPPING.md covers every sentence of the source: the setup check, interpreting the request, the three-bucket listing including the external-PR filter (`prompts/Query.md:17`), reading the item with prior notes, sorting unlabeled and needs-info-replied items, the state-role conflict, both codebase checks, recommend-and-wait, verify, grill rounds through the Skill tool, the unusual-transition confirmation, the three kinds of wontfix (with `.out-of-scope/` only for a rejected enhancement), the disclaimer (`ComposeDecisionComment`, `process.fsm.json:3219`) and the quick override with its brief question. The PR delta is a parameter (`tracker.pullRequestsInScope`, `itemRef.kind == "pr"`, `diffSummary`). The added states (Fallback, NameAppliedOutcome, NameOverrideExit, reask) are structural and declared as such. The exclusions are justified. Small gap: "override at any time" exists only as an entry point (RESULT.md notes this). |
| C4 | 2 | Primitives fit: the maintainer's decisions are `asks` (10 forms), data decisions are table triggers, agent work is prompts with tools (`Write` on the file-writing states, `Skill` on GrillRound), loops are bounded by agent rounds, and the comment is a declarative write. Faults: (1) four ask leaves declare required outputs that the decline rule leaves unwritten (`ERROR DATA MISSING OUTPUT …ConfirmConflict conflictAccepted`, `…AskOverrideBrief writeBrief`, `…AskWontfixReason wontfixReason`, `…explanation`), so a decline fails the run instead of ending at overrideDeclined; (2) the agent states that call the tracker have no exit for an unreachable tracker; (3) the composite `Override` declares no `outputs`. The hierarchy is sound: Intake, Assess, Settle and Override are real phases, each with a description and an outcome, and Apply was flattened because it hid no data. Ancestor context reaches the agents (see the quote below). Tiers and efforts (own or inherited): Interpret normal/low, Query normal/medium (a mechanical read: small would do), ReadItem small/low, MoveState small/low, Investigate normal(Assess)/high, Recommend normal/medium(Assess), Verify normal/high, GrillRound big/high (defensible: grilling plus GLOSSARY/ADR edits), RecordRejectedRequest normal/medium(root), DraftDecisionComment normal/medium(root), ApplyDecision small/low, ReadCurrentRoles small/low, DraftOverride normal/medium, ActOnOverride small/medium. No state uses a vendor `agent.model`. |
| C5 | 2 | Descriptions are imperatives ("Check that a label mapping was provided.", "Route the item by the state roles it carries."). Outcomes are checkable, and each event names one fact. Gaps: CheckSetup's outcome "A label mapping is provided" is not what its rule checks, because `params.labels.exists(…)` on `{}` is false, so an empty map counts as `configured`. The six applied ends are named from `commentKind` (NameAppliedOutcome), not from what ApplyDecision reported (`labelsAfter`/`closed`), so an end claims the intended result rather than the applied one. Override has no declared outputs, so its outcome is not produced through outputs that flow up. |
| C6 | 2 | No handler code. Tables plus one declarative write, no imports, revise loops capped at 3 rounds, and every person loop contains a form. Rule faults from the static run on `c`: `RULE SET FAILS Triage/Settle/GrillAnswers: answered … no such overload: dyn<string> + dyn<list<…>>`, `RULE GAP … CheckTransition: 6 of 108 cases match no rule`, `SET FAILS … CheckTransition … No such key: directedState`, and the default layers report `RULE CASE FAILS … CheckSetup: case "no mapping": expected setupNeeded, got configured (labels={})`. In `processes/cases.json` the cases set `vars.labels` while the rule reads `params.labels`. |
| C7 | 0 | `a` and `b` give identical output (`diff` of the two check outputs, with paths normalised, is empty), but both stop at validate. No path ran, so reproducibility of ends, children and files cannot be shown. |
| C8 | 1 | `logs/metrics.json`: wall 1994 s (machine 1980 s, expert 14 s), 23 agent calls, `reworkCalls: 2`, 16 part instances, $12.02. The root history shows 3 Merge→Check→Verify cycles: faults at steps 45 and 71, and a third verdict identical to the second (digest `53dbc822…`, history lines 219 and 274). The run ended `unverified` (step 104) with a library that does not validate, which is a dead end. It is not 0 because the rounds were bounded and the run reported its state honestly (RESULT.md: "It is not ready to run"). |
| C9 | fail | `check.sh a claude gen-listingShown-2` (with the harness shim on PATH) → `VALIDATE FAILED … P3`. Experiment on `c`: the default check stops at `LAYERS FAILED` (the CheckSetup case). With `CHECK_LAYERS=0`, the run gives `FAIL gen-listingShown-2 (expected listingShown, got checkFailed)`. History: `configured → Interpret:unclear → Fallback:listAsked → Query:revise ×2 → checkFailed`. The real Query agent found `tracker` null and said "I couldn't build the listing … I didn't want to guess a repository", then sent an empty `listed` that the rule rejected. The agent behaved honestly. The chart has no exit for a missing tracker, and the generated path supplies none. |

**Total: 10 / 24.**

### Agent prompt context ("Where this state sits", `c/.home/_paths/.home/gen-listingShown-2/…/jobs/agent.Query.1.json`)

> - Process Triage — Move an issue or external pull request through the triage roles: show what needs attention, assess and verify the request, settle its category and state with the maintainer, and apply the outcome on the tracker. Expected outcome: The item carries the category and state roles the maintainer directed, …
> - Inside Triage › Intake — Interpret the maintainer's request: check the label mapping, resolve the named issue or PR, or show what was asked for and let the maintainer pick. Expected outcome: … 
>   - variable `request` = null — What the maintainer wants, in natural language.

The context comes from the ancestors' descriptions and inputs, not from hand-written text. This is good.

### Path checks

None exist in the export. The 7 paths generated on `c` pin `route`, `visits` and `vars`. `gen-checkFailed-1/2/3` all end at the engine's `checkFailed`, through stand-in agents rejected 3 times (e.g. `ReadItem:revise ×2 → checkFailed`). Those paths test the revise cap, not any triage outcome. No path reaches an applied triage role.

## Expectations

- Roles as ends or decisions, not label states: **met.** There are six applied ends plus listingShown, setupNeeded, conflictUnresolved, cancelled and overrideDeclined. Categories and states are enums in schemas and rules.
- Agent work (categorise, verify, brief) and people (maintainer decisions, reporter answers): **met.** The reporter acts outside the run, and needs-info→needs-triage happens through `SortState:replied` on a later run.
- Outside systems as ctx.job or agent outputs with the gap in RESULT.md: **partly met.** `comment.md` carries the disclaimer (engine-composed). The tracker, however, is called directly by agents with Bash/gh, and RESULT.md's Departures do not name that gap.
- PR branch: **met** (parameter plus kind-dependent rules and prompts).
- Ends ready-for-agent, ready-for-human, wontfix, needs-info: **present in the chart, none run.**

## Expert answers

- q1 (failed verification → report and let the maintainer choose): **honoured.** `Verify:disproved/insufficient → Report` (a maintainer form), with `suggestedState`.
- q2 (needs-info has no timeout): **honoured.** The chart has no timer, and needsInfo is an end ("no time limit", MAPPING.md Ends).
- q3 (already-implemented still waits for direction; nothing goes to `.out-of-scope/`): **honoured.** Recommend → PresentRecommendation, and ChooseDecisionComment sends `implemented` away from RecordRejectedRequest.

## Hierarchy

The parts Intake, Assess, Settle, Apply and Override match the source's sections. They share data through declared outputs: `itemRef`/`targetState` from Intake, `assessment` from Assess, `decision` from Settle. Apply was rightly flattened. Override declares no outputs. Both restarts (addExit `conflictUnresolved`, `cancelled`) were justified and were accepted in one revision.

## Findings

See `evaluation.json` for the full list. The three that matter most:

1. **skill, high.** A stale prompt survived the merge, giving P3 (`RecommendRoles.md`), and it alone makes C1, C2, C7 and C9 zero. Fix it in `src/lib/merge.ts`/`src/lib/f1.ts`. A `tidyProcess` that drops prompts naming no agent leaf, and outputs that A2 flags, was added after this run (commit e1d29432, "not yet built", called from `src/fractal/handlers.ts:125`). Build it and add a regression test.
2. **skill, high.** A required ask output is left unwritten on decline (4 DATA MISSING OUTPUT errors). The rule is stated in `src/prompts/part/Draft.md:7` but nothing enforces it. Run the fragment's static data-flow check in the part (`src/part/triggers.ts`) before Publish, or auto-mark such outputs `"required": false`.
3. **skill, high.** Verify ended `unverified` after a third round with an unchanged verdict, and never measured the merged library past validate. In `src/fractal/handlers.ts` (Check/Verify), apply the mechanical tidy, re-run `check.sh --static --paths` in the same visit, and feed that second run's errors to Slice.

There were no `FRICTION:` lines: the export has no LOG.md, and `grep -rn FRICTION` over the work folder finds none.
