# Evaluation: s3-triage-skill, export of Formalize v2 (v2fz8)

**Total 20 / 24. C9 not run.**

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 |
|---|---|---|---|---|---|---|---|
| 3 | 3 | 2 | 2 | 2 | 2 | 3 | 3 |

## What was judged, and how

- I had no shell. The reruns were made for me on two fresh copies with the frozen check script; I read their outputs, snapshots and job files. The findings about rules and prompts come from reading, not from a run that shows the failure.
- `chart` below is `library/Triage/process.fsm.json`.
- Layout: `library/` stands for `processes/`, `mapping.md` for `MAPPING.md`, `report.md` for `RESULT.md`. There is no `LOG.md` (expected) and no `logs/shared/` (the brief announced one; the glob of `logs/` finds none).
- `formalize/V2.md` was not found under `packages/fsm.process`.
- The library in `scratchpad/v2/processes` looks newer than the one that ran: its `WriteReport.md` asks for a `## Sequence` section that this run's `report.md` lacks, and its `WritePaths.md` speaks of check layers the frozen `check.sh` does not have. The proposed changes to Formalize are checked against the current prompts; some causes may already differ.

## Scores

### C1 Valid and built: 3

`check-a.txt:1` and `check-b.txt:1`: `validate: ok; build: ok`.

Two things do not lower the score but matter:

- Both runs report `MAPPING.md: missing or empty`, because the file is called `mapping.md` and holds no Goals section or event table.
- With the repository's **current** scripts the same library fails before any path runs: `VALIDATE FAILED`, 7 `D1` warnings (cells shared but not declared) and 8 `D5` warnings (a composite too wide to hide data), `exit 1`. Those rules are newer than the run.

### C2 Every path runs: 3

58 of 58 paths pass in both copies. Every expected end is covered: `readyForAgent` with a brief, `readyForHuman`, `needsInfo`, `wontfix` in its three forms (`closedImplemented`, `closedRejectedBug`, `closedRejectedEnhancement`), and `leftInTriage`. The loops are covered (`grill-four-rounds`, `analysis-twice`, `analysis-limit`, `move-draft-changed-twice`), as is the return from needs-info (`resume-partial-reply`) and the PR branch (`pr-*`, `move-pr-no-brief`).

The current scripts stopped at validation, so they add nothing on paths.

**Quality of the path checks.** Routes and `visits` do most of the work and are often distinctive (`analysis-limit`: `AnalyseFurther: 3, GiveRecommendation: 4, AwaitFinalDirection: 1`). Weak points:

- 49 of the 58 paths pin `vars.item.number`. That value only echoes the number in the path's own request. It makes each path look unique, so `AMBIGUOUS` has nothing to report, but it says nothing about behaviour. In `move-wontfix-enhancement` the useful check is the form text `.out-of-scope/themes.md`, not the number.
- No path checks the posted `comment`, `appliedOutcome`, `failureMessage` or `updatedPicture`. The disclaimer is enforced by rules, not by a path.
- `report.md` lists 20 events that no path fires. It says so honestly.

### C3 Fidelity: 2

Present: label mapping check, request reading, three buckets with counts and `[PR]`/`[issue]` tags, context and both checks, recommendation, verification by kind, grilling with both skills, all seven outcomes, quick override, unusual moves, conflicting labels, resuming. The PR branch is `item.kind`, not a copy of the process. Roles are ends and decisions, not states, as the expectations ask.

**One invention (-1): a cap of 3 rounds of further analysis**, with its own state, `AwaitFinalDirection` ("no further round of analysis is left in this triage", chart:2969). The source says "Wait for direction". The expert's q8 answer is "ask for more analysis (the agent recommends again)", without a limit. The maintainer drives this loop, so it needs no bound. The report records the cap as an assumption, but it was never put to the expert.

`mapping.md` covers each step of the source with states and paths, but has no goals, events or statement of scope.

### C4 Right primitives: 2

Good: people are `asks`; agents have prompts, stand-ins and fitting tools; the tracker is reached by agents with `Bash`, and the gap is stated (`report.md`, "Outside systems"). There are no timers or child processes, and the source calls for neither. The composites are real phases (TakeRequest, ListItems, GatherContext, Recommend, VerifyClaim, Grill, ApplyOutcome, OverrideState), each with a description, an outcome and outputs.

Faults:

- **Agents make decisions that the data already settles.** `CheckLabelMapping`, `PickCheck`, `CheckMove` and `PickOutcome` ask a model for an event, and the rule then requires both the model's word and the full condition. For example `outputs.event == "readyForAgent" && vars.direction.state == "ready-for-agent"` (chart:5610). The model can only agree or fail, and the report's own assumption says a refused result ends the run on the engine's `failed` event with no report. `RouteDirection` and `RouteOutcome` do the same kind of work with rules alone.
- **The root declares no `outputs`**, so `listMessage`, `failureMessage`, `stopMessage` and `appliedOutcome` stop at their phases. `updatedPicture` is not declared by its own phase either.

**Context the agents get.** It comes from the ancestors and the declared inputs. From `agent.WriteAgentBrief.1.json` (copy a, `list-pick-one`):

> ## Where this state sits
> - Process Triage — Take one /triage request of the maintainer: show a list, triage one issue or PR to an outcome, or move one item straight to the state the maintainer names. […]
> - Inside Triage › ApplyOutcome — Carry out the outcome the maintainer directed: write and post the comment that goes with it, set the item's one category and one state label, and close the item when it will not be actioned. […]
>   - variable `labelMapping` = {…}
>   - variable `tracker` = "team/notes"
>   - variable `repoPath` = "/work/notes"

This is enough for the task. One gap: `TellNotUnderstood` must say the pick was not understood, but is not given what the maintainer typed.

**Tier and effort** (53 agent states; none without them, no vendor's model):

| Tier / effort | States | Fit |
|---|---|---|
| small / low (27) | CheckLabelMapping, InterpretRequest, ResolveItem, ReportStop, TellNothingFound, TellNotUnderstood, CollectReady, ShowReady, ReportListFailure, ReadItem, KeepNamedRole, SetNeedsTriage, PresentUpdatedPicture, ReportGatherFailure, ReportAnalysisFailure, PickCheck, ReportCheckFailure, LoadSkills, ReportGrillingFailure, CheckMove, PickOutcome, PostComment, SetLabels, CloseItem, ReportApplyFailure, ApplyChange, TellOverrideFailure | Fits: lookups, labels, messages |
| normal / medium (14) | CollectAttention, ReadPriorNotes, CheckPriorRejection, CheckCurrentBehaviour, ReportResult, RecordDecisions, ReportGrilling, CheckDetails, WriteTriageNotes, NoteProgress, PointToImplementation, ExplainRejection, RecordRejection, PlanChange | Fits |
| normal / high (8) | ExploreCodebase, CheckRedundancy, AnalyseFurther, DecideGrilling, AssessShape, WriteAgentBrief, WriteHumanBrief, DraftChange | Fits |
| big / medium (2) | GiveRecommendation, AskRound | Acceptable |
| big / high (2) | ReproduceBug, CheckDiff | Fits: running code across files |

### C5 Goals and events: 2

Descriptions are imperatives, outcomes are mostly checkable, and events name one fact each.

**"Shown" is not backed by anything.** `PresentUpdatedPicture` is to "Show the maintainer the updated picture" (chart:2068). It writes `updatedPicture`, and no state, form or output reads it: the name occurs in the chart only inside that state. The `AwaitDirection` form that follows does not contain it. Likewise `verificationMessage` and `grillingMessage` reach the maintainer only on the `choiceDue` branch; on `stands`, the usual branch, they stay in the run's data. The source asks to "present an updated picture before continuing" and to "report what happened".

### C6 Code: 2

There is no code of the library's own, only the fixed stand-in player. Rules read declared data and return one event, and every loop passes through the maintainer. `analysisRounds + 1` is set once per transition.

**A rule lets a wrong outcome through.** `DraftChange.drafted` (chart:7041) accepts a `wontfix` draft whose `outOfScopeText` is empty, whatever the category. `ApplyChange` then derives the outcome from which draft fields are filled (chart:7227):

`… outOfScopeText != "" ? "rejectedEnhancement" : implementationPlace != "" ? "alreadyImplemented" : "rejectedBug"`

So a rejected **enhancement** with no entry drafted passes, posts no `.out-of-scope/` record and ends `closedRejectedBug`, although `plan.category` says `enhancement`. Only the prompt prevents it; no path tries it.

Two smaller gaps of the same kind, both in `PlanChange`:

- Nothing requires a non-empty `flagNote` when `unusual` or `conflicting` is true, so an unusual override could be confirmed without a flag.
- `detailOpen` needs an open brief or an empty category, so an unclear wontfix reason cannot be asked on an override.

### C7 Reproducible: 3

`check-a.txt` and `check-b.txt` give the same verdict and end for all 58 paths. Each run has only the `root` instance, so the child count is 0 in both. The two final snapshots I compared in full (`move-wontfix-enhancement`) differ only in their time stamp.

### C8 Effort: 3

`logs/metrics.json`: 27 agent calls, $18.17, 62 min wall, 53 min machine time. The history shows each check stage (validate, routes, rules, paths, coverage) run once, with no send-back. The 2 "rework" calls are the second question round, which asked two new questions (q33, q34). The driver was down for 387 s, already taken off the machine time.

`WriteLibrary` took 1173 s of it. Any validate runs it made inside that call are not visible in the cut history.

### C9 Real agent: not run

By reading, the prompts are short, name their inputs, list each event with its condition, and forbid the side effects that belong to later steps. The main risk is the four echo steps under C4.

## Expert answers

34 questions were answered (q24, q26 and q30 by "accept"). 31 are honoured, including the ones that went against the suggested default (q1, q2, q3 and q14). Three are honoured only in part; none is reversed.

| Answer | In the library |
|---|---|
| q8: ask for more analysis, the agent recommends again | Capped at 3 rounds by an assumption (C3) |
| q6: show the maintainer an updated picture | Written to data, never shown (C5) |
| q32: stop, and say what failed and what was done | Holds for the failures the chart draws. An agent result its rules refuse ends the run with no report |

## Expectations

| Expectation | Met |
|---|---|
| Roles are ends or decisions, not states | Yes |
| Agent and people work separated, with the needs-info loop | Yes. The reporter's reply arrives through a new `/triage`, as q7 says |
| Tracker and disclaimer modelled, gap recorded | Yes. Disclaimer enforced by rules |
| PR branch | Yes |
| At least the four named ends | Yes, 13 ends in all |

## Findings

1. **high, skill** — A message can be "shown" to a person without reaching them. *Fix:* in the skill's `reference/chart.md`, state that a text for a person must appear in a form or be a root output; have `check.sh` report a variable that is written and never read, unless the root declares it as an output.
2. **high, skill** — Agents are used as routers. *Fix:* in `SKILL.md`, say that a state whose rules can decide from `vars` alone has no agent; lint rules of the form `outputs.event == X && <condition on vars only>`.
3. **medium, skill** — An outcome was inferred from which fields happen to be filled. *Fix:* in `reference/tables.md`, ask for the decided value itself to be carried, and for the draft's rule to require what that value needs.
4. **medium, skill** — Path checks that repeat the path's own parameters hide ambiguity. *Fix:* in `check.sh`, ignore `vars` equal to a value in the path's request when it looks for `AMBIGUOUS`.
5. **medium, skill** — Loop limits are applied to loops a person drives. *Fix:* in `SKILL.md`, limit the default bound to loops with no person in them.
6. **low, engine** — The current validator rejects this library (D1, D5). The `Triage` D1 warning is a single line naming more than 20 variables; one line per variable would be easier to act on.

There is no session log, so there are no `FRICTION:` lines to quote.

## Three changes to Formalize v2

Files are under `scratchpad/v2/processes/`.

1. **`DesignPhaseInside/prompts/DrawPhaseInside.md`** (and the same sentence in `Formalize/prompts/WriteLibrary.md` and `DrawTopLevel.md`): apply `defaultLoopLimit` only to a loop with no person in it. A loop a person drives stays unlimited unless the source or an answer bounds it. Add: whatever a step shows a person is named in the form that shows it, or handed on as an output. *Raises C3 and C5.*
2. **`Formalize/prompts/WriteLibrary.md`**: a step whose event follows from the data is a rule table with no agent; a rule that names an outcome reads the decided value, not which fields are filled. Have the step return the states that break this, as it does for `untabledStates`, so its rule can refuse them. *Raises C4 and C6.*
3. **`Formalize/process.fsm.json`, state `DrawTopLevel`**: declare `design/top-level.json` as a file output and require it in the `drawn` rule. The state declares only variables, and its rule checks only `designPhases`. In this run the file was never there: `report.md` records it missing in several phases and at the join, so the phases chose their own end names and scope and the join had to reconcile them. The s1 export does have the file. *Would not have raised a score here by itself, but removes a cause of the join's extra assumptions.*

Also worth doing: `Formalize/prompts/WriteReport.md` should write `MAPPING.md` with goals and events in the skill's format, since the check script reads that name.
