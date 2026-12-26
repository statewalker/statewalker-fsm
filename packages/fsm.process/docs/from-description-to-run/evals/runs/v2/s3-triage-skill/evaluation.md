# Evaluation: s3-triage-skill, Formalize v2

**Total: 19 / 24.** C9 was not run.

The exported library is sound: it validates cleanly and all 22 paths pass on two fresh copies. The points went to a run that ended `checkFailed`, a flattened hierarchy, a mapping without goals, and a few gaps in fidelity.

## What was judged

- **Work folder:** `evals/runs/v2/s3-triage-skill/`. Line numbers for "chart" refer to `library/Triage/process.fsm.json`.
- **Layout differences:** the library is in `library/` (not `processes/`), the mapping in `mapping.md` (not `MAPPING.md`), the report in `report.md` (not `RESULT.md`). There is no `LOG.md`; `logs/metrics.json` and the history stand in for it. `logs/shared/` is named in the brief but is not in the folder.
- **Reruns:** made for me on copies `a` and `b` (`check-a.txt`, `check-b.txt`). I did not rerun anything myself.
- **Extra evidence:** for C8 and the copy failure I also read the run's job records under `fzi/v2/s3-triage-skill/home/runs/ad5fc7bb…/instances/root/jobs/`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | Both copies: `validate: ok; build: ok`. `a/logs/check/validate.txt` is `valid: Triage` with no warning. |
| C2 Every path runs | 3 | 22 of 22 PASS on both copies. All expected ends are covered: ready-for-agent with and without a brief, ready-for-human, the three wontfix kinds, needs-info. The PR branch, the grilling loop and a resumed needs-info item are covered too. Gaps in other branches are listed below. |
| C3 Fidelity | 2 | Nearly every rule of the source is in the chart. Three gaps, see below. |
| C4 Right primitives | 2 | Primitives and tiers are right. Five of the seven designed phases were flattened into the root, and the two composites declare no `outputs`. |
| C5 Goals and events | 2 | State descriptions are imperatives, and events mostly name one fact and its sender. The mapping has no goals, and the root outcome is not checkable. |
| C6 Code | 3 | All decisions are CEL tables. The only code is the fixed stand-in player, which imports only its own data. Every agent step has `rounds.max: 3`; the unbounded loops all contain a person. |
| C7 Reproducible | 3 | Same end for every path on both copies, and one instance per run. The final `triage-report.md`, `verification-report.md` and `ready-items.md` read the same in both. I did not compare `item.md` and `comment.md`. |
| C8 Effort | 1 | The run ended `checkFailed` after three copy attempts. See below. |
| C9 Real agent | not run | Prompts judged by reading only. |

### C3: the three gaps

1. **A confirmed verification is never shown to the maintainer.** The source says "Report what happened: confirmed (with code path)". `ReportResult` writes `verification-report.md` (chart:3132-3175), but `claimConfirmed` goes straight to `GrillRequest` (chart:530-532). Only `DecideNext` displays that file (chart:3283), and it is reached only on a failed or insufficient result. The final report does not mention verification either (chart:7211).
   - The same happens to "no grilling needed". `report.md:233` assumes the agent "says so", but `grillingProposal` appears only in the `DecideGrilling` form, which that branch skips.
2. **An existing behaviour can be filed as a rejected request.** The source forbids writing to `.out-of-scope/` for something already implemented.
   - If the maintainer picks `continueTriage` on an "already implemented" recommendation and leaves the other fields empty, `directedState` becomes the recommended `wontfix` and `wontfixReason` becomes empty (chart:2511-2512).
   - `CheckSettledOutcome` then turns the empty reason into `rejected` (chart:5099), and an enhancement goes on to `WriteRejectionRecord`.
   - The form does say a missing reason "counts as rejected", so this is a poor default rather than a hidden one. I found it by reading the rules; no path shows it.
3. **`notHandled` narrows the request.** The source gives its four requests as examples and says "Interpret the request and act". The chart refuses anything else, such as "show me all needs-info items". This is recorded as an assumption (`report.md:203`) but was never asked.

### C4: hierarchy

- `design/top-level.json` has seven phases, each with a purpose. The chart keeps only `ShowItems` (chart:1251) and `GrillRequest` (chart:3522). The other five sit as loose states in the root.
- `report.md:264` gives the reason: "only their states share enough data". This follows the engine's D5 rule and the formalizer's own prompt, so the library obeyed its instructions. The rubric still asks for phases with a purpose.
- Both composites have a description, an outcome and `cells`. Neither declares `outputs`, so what they hand up (`itemRef`, `settledState`, `openQuestions`) is not stated.

The effect shows in the prompts. In the happy path, `WriteBrief` gets only the root as context:

> ## Where this state sits
>
> - Process Triage — Handle one triage request of the maintainer: show a list, or take one issue or PR from its current roles to an outcome the maintainer settled, carried out in the issue tracker. […]

Nothing says it belongs to carrying out a settled outcome. `AskRound`, inside a composite, does get its phase:

> - Inside Triage › GrillRequest — When the agent proposes grilling and the maintainer agrees, call the grilling and domain-modeling skills and grill the request into shape, a round of questions answered by the maintainer at a time […]

Inputs are declared well, so each agent has the data it needs. Tracker actions are agent steps with `Bash`, comments carry the disclaimer, and rules check that they do.

### C4: tiers and efforts

All 30 agent states name both, on the state itself. None names a vendor model.

| Tier / effort | States | Fit |
| --- | --- | --- |
| small / low | CheckSetup, ResolveItem, EnterTriage, StartGrilling, PostComment, ApplyRoles, CloseItem | Good. StartGrilling must hand on two skills' full instructions, which is the riskiest here. |
| small / medium | InterpretRequest, ChooseCheck, CheckMove, AnnounceMove, ClassifyOutcome | Good |
| normal / low | QueryItems, ReadItem, ReadItemToMove, WriteProgressNote, ReviseEarlierRecord | Good |
| normal / medium | PresentUpdatedPicture, Recommend, ProposeGrilling, CheckPicture, WriteBrief, WriteTriageNotes, WriteRejectionRecord, WriteWontfixComment | Good |
| normal / high | CheckCodebase, ReproduceBug, CheckPullRequest, AskRound, RecordDecisions | Acceptable. These work across a codebase, so `big` would also be defensible. |

### C5

- `mapping.md` is one table of steps, states and paths. It has no goals and no link from outcomes to the states that produce them. The check reports `MAPPING.md: missing or empty` and lists 17 ends that Goals does not name.
- The root outcome says "The request ended at one of its ends" (chart:4), which is true of any run.
- The end events of `ReportOutcome` name a condition without a sender, for example "The item is needs-info." (chart:7241).

### C8

- **Outcome:** `CopyToTarget` was sent back twice and then ended the run. The files were in the target each time.
- **Cause:** the rule needs `mapping.md` and `report.md` in `copiedFiles` (formalizer chart:2941). The small model had to type out about 2,234 paths, most of them caches, and stopped partway. Its own words on the third try: "I transcribed `copiedFiles` by hand from a 255 KB list and stopped".
- **Counts:** 26 agent calls, 2 repeated, 2,980 s of machine time, $16.92. I count about 6 direct `validate` runs, 5 inside `WriteLibrary` and 1 in `ValidateLibrary`. That alone would score 2; the dead end takes it to 1.

## Path checks

- `check.sh` printed no `AMBIGUOUS` line, and paths with the same end differ in their `route`.
- Five paths pin only their end: `attention-empty`, `mapping-missing`, `not-handled`, `nothing-picked`, `pr-not-covered`. Each end is unique, so that is enough, but none checks what the maintainer is told.
- `happy-grilled-two-rounds` pins about 28 variables. Several only echo stand-in text (`grillingGuide`, `grillingProposal`, `decisionSummary`) and say nothing about the process.
- 114 of 205 state-and-event pairs are taken by no path. Some are decisions the source or the expert names:
  - settling conflicting state roles, which the source puts before anything else (`SettleRoleConflict`, `SettleMoveRoleConflict`);
  - stopping the grilling in any round (`AnswerRound:grillingStopped`, answer q2);
  - declining the grilling;
  - going on after a failed verification;
  - a direct move given as the answer to a recommendation.
- The route and rule layers do cover these, and `report.md` lists them openly.

## Expectations

| Expectation | Met |
| --- | --- |
| Roles are ends or decisions, not a copy of the label list | Yes |
| Agent and people work separated, needs-info loop | Yes. The reporter's reply arrives in a new session. |
| Tracker modelled, disclaimer carried, gap recorded | Yes. `report.md:290` says the stand-ins do not show a real tracker. |
| PR branch present | Yes: `itemType`, `CheckPullRequest`, `prNotCovered` |
| At least the four main ends | Yes |

## Expert answers

**All 26 answers are honoured; none was overridden.**

| Answers | Where |
| --- | --- |
| q1, q3, q10, q11 (no limits) | No timer or counter on any person step; each session is its own run |
| q2, q14 (grilling) | `AskRound`, `AnswerRound`, `RecordDecisions`, `ConfirmShape` |
| q4, q5, q6 (verification) | `DecideNext`; `RouteItem` skips enhancements without code |
| q7, q8, q9 (who decides) | `CheckPicture` and `ChooseOutcome`; `implementedAgreed`; `ReviseEarlierRecord` |
| q12, q13, q15 (roles, resuming) | `EnterTriage`, then `PresentUpdatedPicture` |
| q16, q22, q23, q24, q25 (stops and lists) | `mappingMissing`, `prNotCovered`, `readyShown`, `attentionEmpty` and `nothingPicked`, `actionFailed` |
| q17, q18 (unusual moves) | Three confirm states; a direct move asks once, in `ConfirmMove` |
| q19, q20, q21, q26 (briefs, category) | `ChooseBrief`, the category forms, `WriteBrief`, `WriteRejectionRecord` |

Two are honoured in the rules but not shown by a path: stopping a grilling (q2) and declining one (q14).

## Findings

There are no `FRICTION:` lines to quote, because this run has no `LOG.md`.

| # | Target | Severity | Finding | Fix |
| --- | --- | --- | --- | --- |
| 1 | skill (Formalize v2) | high | `CopyToTarget` failed a proven run because a small model could not list 2,234 files. | In `Formalize/process.fsm.json` and `prompts/CopyToTarget.md`, leave out `.home`, `.fsm-process` and `logs`, and check a file count plus the two named files instead of a full list. Better, make the copy a mechanical step. |
| 2 | skill | high | Flattening drops the phase purpose, so most agents see only the root description. | In `reference/chart.md` ("Group by shared data"), say what an ungrouped phase must keep: its purpose in each state's description, or a composite with declared `outputs`. In v2, put the same rule in `prompts/WriteLibrary.md`. |
| 3 | skill (Formalize v2) | medium | The mapping has no goals and is not checked. | In `prompts/WriteReport.md`, write `MAPPING.md` in the skill's format, with Goals naming every end. |
| 4 | skill | medium | Results the source says to report are written to a file nobody is shown. | In `reference/people.md`, add: a result to be reported must appear in a form's message or in the final message. |
| 5 | skill (Formalize v2) | medium | Decisions named by the source or the expert have no path. | In `prompts/WritePaths.md`, add one path for each person's decision that changes the route. |
| 6 | skill (Formalize v2) | medium | An omitted wontfix reason defaults to `rejected` even when the behaviour exists. | In `DesignPhaseInside/prompts/DrawPhaseInside.md`, require that a default for an omitted answer never contradicts a recorded finding. |
| 7 | engine | medium | D5 warns on phase groups, while the rubric rewards them. | In `src/definitions/rules.ts`, let a composite with a purpose and declared `outputs` pass D5, or change C4 to match D5. |
| 8 | scenario | low | The expectations do not name the role-conflict rule, although the source puts it before everything else. | Add it to `expectations.md` as a required path. |

## Top three changes to Formalize v2

1. **Stop asking an agent to list every copied file.** File: `v2/processes/Formalize/process.fsm.json` (`CopyToTarget`), with `prompts/CopyToTarget.md`. This would have ended the run `verified` and raised C8.
2. **Keep the phase context when a phase is flattened, and declare `outputs` on every composite.** File: `v2/processes/Formalize/prompts/WriteLibrary.md`, with the grouping sentence in `prompts/DrawTopLevel.md`. This would raise C4.
3. **Write the mapping in the skill's format, with Goals.** File: `v2/processes/Formalize/prompts/WriteReport.md`. This would raise C5.
