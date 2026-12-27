# Evaluation: s3-triage-skill, f4 (Formalize3 compiler)

Total: **23 / 24**. C9: **pass**. Rerun on fresh copies `a` and `b`, one after the other, with a frozen copy of the skill's scripts. The process covers the source closely and the real agents did the work correctly. Its weak spot is a send-back that skips verification, on the one loop whose generated path the compiler dropped.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate`: `valid: Triage`, no warning; build succeeds (`validate: ok; build: ok` on both copies). |
| C2 | 3 | 78 of 78 scripted paths PASS on both copies. Expected ends: `ready-for-agent` (with brief), `ready-for-human`, `needs-info`, `wontfix` for all three reasons (`wontfix`, `draft-bug-rejection-revised`, `draft-rejection-revised`), `needs-triage`; the grilling loop in `answer-round-round-answered`. One loop outside the expectations has no path (finding 1). |
| C3 | 2 | Every stage, mode and decision is present, including resuming, role conflict, the missing label mapping and the disclaimer check. The tracker is reached by agents with `gh`, and failures have their own ends. The override 'at any time' is a stated departure. One point off: a refused transition can lead to grilling and ready-for-agent with no verification (finding 2). |
| C4 | 3 | People are `asks`, routing is data, agents hold the tools they need, drafting is separate from posting. No spawn is needed. Tiers fit (table below). |
| C5 | 3 | Imperative descriptions; outcomes name cells that can be checked; one fact per event; each composite's outcome comes from its children. Small flaw: `MarkForAgent`'s outcome promises the brief posted although the brief may be declined. |
| C6 | 3 | CEL event tables only, one event per rule. Agent steps are limited to 3 calls (`rounds.max`); the unbounded loops all pass through a person. The only TypeScript is the stand-in player. |
| C7 | 3 | All 78 traces (end, route, visits, final files, variables, forms) are identical between `a` and `b` once the copy's folder name is normalised; no path spawns children. |
| C8 | 3 | From `logs/metrics.json`: 3 `Compile`, 2 `Check`, 1 `Fix`, no dead end; 844 s machine time, 3 agent calls, $3.242, 1 question round (9 answers). The writer's own `check.mjs` calls inside a model call are not logged, so they are not counted. |
| C9 | pass | See below. |

## Hierarchy and context

`Attention`, `Opening`, `Assess`, `Settling`, `Override` and `Apply` are real phases, each with a description, an outcome and declared `outputs` its leaves write. The compiler dissolved the model's `Stopping` phase (`logs/phases.txt`), so `SurveyStop`, `ReportStop` and `ByCause` stand at the root; this costs nothing. From `agent.Grill.2.json` of `answer-round-round-answered`:

> - Process Triage — Act on the maintainer's triage request: list what waits, or move one issue or pull request to its next triage state. […]
> - Inside Triage › Settling — Settle the item's outcome with the maintainer, grilling the request into shape where it needs it. Expected outcome: category and finalState hold the outcome, and grilling.md what grilling resolved.
>   - variable `finalState` = "ready-for-agent" — The state role the maintainer directs the item to; needs-triage until they direct one.
>   - variable `verification` = "confirmed" — The result of the verification.

The agent gets its context from its ancestors and inputs, not from hand-written text.

## Agent tiers

| States | Tier / effort | Judgement |
| --- | --- | --- |
| Interpret, ListReady | small / low | classification, a simple list: fits |
| MarkForAgent, MarkForHuman, AskReporter, CloseItem, RejectEnhancement, KeepInTriage | small / low | mechanical posting and labelling with a clear check: fits |
| SurveyStop | small / low | look-up only: fits |
| ListAttention, ReadItem | normal / medium | mostly extraction, with judgement on reporter activity and prior notes: acceptable, a little high |
| Gather, Recommend, RecommendClosing, Verify | normal / medium | search and judging: fits |
| Grill | normal / medium | questions plus glossary and ADR edits: acceptable, the one candidate for a higher tier |
| DraftAgentBrief, DraftHumanBrief, DraftNotes, DraftImplemented, DraftBugRejection, DraftRejection, DraftProgress | normal / medium | writing: fits |

No state names a vendor's model.

## Real agent (C9)

`check.sh <copy> claude real-settle-settled`: `PASS real-settle-settled (readyForAgent)`. Seven agent states ran once each, none sent back. The files match their outcomes: `verification.md` says `confirmed` after running the reporter's command (190, expected 180) and gives the code path; `comment.md` starts with the disclaimer and follows AGENT-BRIEF.md. The fake's log shows one comment and one label change (`--remove-label needs-triage --add-label ready-for-agent`), then a read-back. The fixture repository was left unchanged. `Grill` and 15 other agent states were not run by a real agent.

## Path checks

- `check.sh` prints no `AMBIGUOUS` line. Scripted paths pin route, visits, forms and variables, so most are distinct.
- `files` checks are mostly headings and the disclaimer, which every path with the same end passes: they tell little. The route and variables carry the proof.
- Four groups of paths share the same route and visits and differ only in values such as `note` or `currentState` (for example `settle-grill-asked-sets` and `-sets-2`).
- `vars` pins failure defaults (`stopCause: stepFailed`) on successful runs, which is noise.
- The real-agent path checks only its end.
- 53 of 179 pairs are `unproved` by any trace, and 48 paths were dropped (finding 1).

### Evaluator's extra paths

Both written on a separate copy, with the session's own stand-in rows: `unusualRefused` then settle as ready-for-human (PASS), and `unusualRefused` then grill then ready-for-agent (PASS, with no `verification.md`). The chart allows both; the second should not be possible.

## What the model could not express

- Stated departure: the maintainer's override 'at any time' works only at forms and as a new request, not while an agent works.
- `needs-info` ends the run; the reporter's reply is handled by a later run that reads the prior notes. This is the expert's answer, not a limit of the model.
- Code cannot call the tracker, so every tracker action is an agent step whose result is checked only against what that agent returns.
- The reason an agent step failed does not reach `failure.md` (finding 5).

## Top three compiler changes

1. `formalize3/compiler/routes.ts` (`toEnd`) and `compiler/simulate.ts:448`: complete routes along the branch the data select, and make an uncovered pair a finding. This would have run the loop that hides the C3 fault.
2. `formalize3/compiler/completeness.ts`, with a rule in `writer/GUIDE.md`: report a form that shows a cell no step has written on some route into it. This would have caught the C3 fault, the only point lost.
3. `formalize3/writer/GUIDE.md` (fakes) and `compiler/routes.ts`: one fake item and one path per kind of item, so that the pull request branch runs. This would make the C2 and C3 evidence stronger, not change a score.

## Findings

The driver's `LOG.md` has no `FRICTION:` lines to quote, and the skill itself was not used, so there is no `skill` finding.

1. **engine, high**: 48 generated paths were dropped (logs/compile.json notes; RESULT.md:204 ff.) while RESULT.md says 'Findings: None is open'. Nearly all are failure paths: 'path gather-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)'. The route search completes a failure with the shortest end (trackerDown), but the data give stepFailed. So retry exhaustion and agent failure are proved only on Interpret and SurveyStop, and the loop ConfirmUnusual -unusualRefused-> Settling has no path at all. An evaluator-written path for that loop passes, so it was realizable.
   Fix: formalize3/compiler/routes.ts, toEnd (line 735): when completing a route, follow the decision branch that the values set so far select (stopCause, currentState, finalState), and choose form answers that satisfy the next decision. formalize3/compiler/simulate.ts:448: on a stray decision, retry with the branch actually taken; if a pair still has no path, raise a finding instead of a note.
2. **engine, high**: An item can become ready-for-agent without its claim being verified. Direct 'wontfix, alreadyImplemented' skips Verify; if the item already had an outcome, Transition asks, and 'Settle another outcome' goes to Settling, past Verify. Reproduced: directedImplemented > unusual > unusualRefused > grillAsked > grilled > settled > unusualConfirmed > DraftAgentBrief > readyForAgent, with no verification.md in the instance's data. The Settle form then shows 'Verification of #42:' with nothing under it. The source says 'Before any grilling, check that the claim holds up'.
   Fix: Model: route unusualRefused to Verify when vars.verification is absent, else to Settling. formalize3/compiler/completeness.ts: report a form whose message shows a cell marked optional on a route where nothing has written it. formalize3/writer/GUIDE.md: a send-back into a later phase must not bypass a step that an earlier shortcut skipped.
3. **engine, medium**: The pull request half of the source is only prose in the briefs and never runs. All 58 path checks of itemKind expect 'issue', and the fake gh answers every 'pr view|diff 42' with 'Could not resolve to a PullRequest'. Checking out a diff, external PR discovery and [PR]/[issue] tags have no test.
   Fix: formalize3/writer/GUIDE.md (Outside systems): when briefs differ by the kind of item, the fake holds one item of each kind. formalize3/compiler/routes.ts: add one path per enum value of a cell that a brief branches on (here itemKind=pull request).
4. **engine, medium**: paths/real-settle-settled.json checks only the end: it has no route, visits, files or vars. A real run that skipped a stage but ended readyForAgent would pass. It also leaves 16 of 23 agent states unrun, Grill (the agent loop) among them.
   Fix: formalize3/compiler/artifacts.ts: give the real path a route check on the decisions and files checks on headings, and prefer a route through an agent loop with a person.
5. **engine, medium**: When a step fails or exhausts its calls, failure.md says only 'The step gave no valid result.' (the stopError default set at HasMapping). The adapter's error or the last refused check is lost, so a usage limit and a bad answer read the same.
   Fix: formalize3/compiler/chart.ts: on failed and checkFailed, set the cell the failure report reads from the engine's reason, or have the report quote it.
6. **engine, low**: RESULT.md:271 says of the reference docs 'No fake: the agents' outputs record what would be sent', but fixtures/docs/AGENT-BRIEF.md and OUT-OF-SCOPE.md exist and the real agent read them.
   Fix: formalize3/compiler/compile.ts:643: print the fake's files when the role has fake.files.
7. **engine, low**: Two rules for an unusual transition: ConfirmOverride warns from constants.usualMoves (unlabeled or needs-info to an outcome is unusual), Transition from vars.decided (it is not). The expert's answer covers the full triage only, and the difference is not recorded as an assumption.
   Fix: Model: record the difference in assumptions, or use one table for both.
8. **scenario, low**: The expectations name ends but not the loops to cover (grilling rounds, refused transition, role conflict), so C2 gives full marks although one loop has no path.
   Fix: scenarios/s3-triage-skill/expectations.md: list the loops and one pull request path.
