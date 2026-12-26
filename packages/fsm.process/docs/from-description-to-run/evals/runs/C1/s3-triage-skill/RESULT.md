# RESULT: triage

## Processes

One process, `Triage`; it spawns no child. One run handles one request of the maintainer: a list, the triage of one issue or PR, or a move straight to a state. An issue and a PR share the chart; `item.kind` tells them apart.

- **Start and lists**: `CheckConfig`, `TellSetup`, `InterpretRequest`, `ClarifyRequest`, `ListAttention`, `PickItem`, `ShowNothing`, `ListReady`, `ShowReady`.
- **The item**: `ReadItem`, `ResolveConflict`, `RouteItem`, `ConfirmOverride` (the quick override).
- **`Evaluate`**: `ExploreCodebase`, `Recommend`, `GiveDirection`, `VerifyClaim`, `Grill`, `AnswerRound`, `ChooseOutcome`, `CheckTransition`, `ConfirmUnusual`.
- **`Apply`**: `RouteOutcome`, `WriteAgentBrief`, `WriteHumanBrief`, `WriteTriageNotes`, `WriteClosingComment`, `WriteProgressNote`, `ApplyOutcome` (the only state that changes the tracker), `Finish`.

Ends: `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage`, `listed`, `setupNeeded`, `stopped`; the engine's `checkFailed` and `failed`.

The Designer ran the check five times: four while designing, one after the review. Each run includes one `validate --strict`.

## Owner answers

| question | answer | honoured by |
| --- | --- | --- |
| q1 | The run ends at needs-info, with no wait and no timeout; a later run picks up the reply | `Finish` `needsInfo`; no wait state; the third bucket of `ListAttention`; the prior notes parsed by `ReadItem` |
| q2 | One final choice of category and state, before any comment, label or close, the updated recommendation as default | `ChooseOutcome`; every change to the tracker is in `ApplyOutcome`, after it. The reason alone is not prefilled (see Findings left) |
| q3 | A failed or insufficient verification skips grilling; the maintainer chooses | `VerifyClaim` `claimFailed` and `insufficientDetail` to `ChooseOutcome`; the rule requires needs-info recommended for insufficient detail |
| q4 | No limit on grilling rounds; what was settled is kept | the `Grill`, `AnswerRound` loop, unbounded; `grillingStopped` goes to `ChooseOutcome` with `grilling.md` kept |
| q5 | An override waits for one yes on one form, the brief question on it; refusing only the brief still applies the role | `ConfirmOverride`; `RouteOutcome` `agentReadyNoBrief` to `ApplyOutcome` |
| q6 | The agreed list of unusual changes; a flag never blocks; an override shows it on its own form | `CheckTransition` and `ConfirmUnusual`; `RouteItem` sets `overrideFlag`, shown by `ConfirmOverride` |
| q7 | One run triages one item, no return to the list | `PickItem` `picked` to `ReadItem`; every outcome leads to an end |

## Ambiguities and decisions

- **Already implemented: "step 5", or "Wait for direction"?** It must be recommended as wontfix; the maintainer still directs, and may settle at once, skipping verification and grilling.
- **"The maintainer can override at any time."** At any form of the evaluation, not while an agent is working.
- **Verifying an enhancement issue.** The source describes bugs and PRs only: `notApplicable`.
- **An override and the full context.** The item is read and its roles checked; exploring, recommending, verifying and grilling are skipped.
- **The brief question** is asked on an override only. Left empty, it counts as no.
- **What an override's comment needs** (a reason, questions for the reporter) is asked on the same form, since there was no evaluation to take it from.
- **"Before doing anything else"** (conflicting roles): right after the item is read; the extra label is removed only when the outcome is applied.
- **A category conflict**: the source flags only state conflicts; the outcome forms set exactly one category.
- **"Close the issue"** closes a PR too.
- **A closed item moved to another state**: the source does not say whether to reopen it; it is left as it is.
- **A PR named in a repository that does not triage PRs** is still triaged (assumed).
- **Telling the maintainer** (setup, empty buckets, the ready list) is a form to acknowledge; declining it leads to the same end.
- **Skills "grilling" and "domain-modeling"**: named in the prompt of `Grill`, which also says how to work without them.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| Issue tracker | `tracker` | `fixtures/tracker/items/*.md`: ten items (unlabeled, answered and unanswered needs-info, conflicting roles, already implemented, resembling a rejection, an external and a collaborator's PR) |
| Tracker config and label mapping | `trackerConfig` | in `processes/cases.json`, under `_params` |
| Codebase, `GLOSSARY.md`, ADRs, `.out-of-scope/` | `repo` | `fixtures/repo/`, made a git repository with a PR branch by `fixtures/setup.sh` |
| AGENT-BRIEF.md | `agentBriefGuide` | `fixtures/docs/AGENT-BRIEF.md`; the source did not supply it, so the text is invented: pass the real one |
| OUT-OF-SCOPE.md | `outOfScopeGuide` | `fixtures/docs/OUT-OF-SCOPE.md`; the same |

## Departures

- **Comments are written, checked, then posted by one shared state**, where the source posts each directly: a comment sent back is not posted twice.
- **What no rule can judge**, left to the prompts: that every resolved point reached "established so far"; that questions are specific and actionable (the rule refuses only "please provide more info" and an empty list); that listed PRs are external; that resolved questions are not asked again.
- **`ApplyOutcome` is checked by the agent's own record** (`applied`), since a rule cannot read the tracker.

## Findings left

The Reviewer accepted the library with six minor findings to fix and one for this report. The six were addressed after the acceptance, **so the Reviewer has not seen these changes**:

- `wontfix` stand-in, and rows tied to smoke path names: the stand-ins now try each closing case in turn. The `wontfix` smoke path reaches its end. The row for a refused brief is still not reached by any run.
- Empty attention list: `ShowNothing` now shows the three empty buckets.
- Prefilled reason: it is no longer prefilled. Left empty, the recommendation's reason stands only when its state is kept.
- Override category: no default any more; the form names the category label being replaced.
- What the writers receive: `recommendation.md` through `findings.md`, the maintainer's direction as `outcome.note`.

The Designer's rerun after these changes: no hard fault, `validate --strict` clean, seven smoke paths not passing:

- `needsTriage`, `readyForHuman`, `wontfix`: each reached its end; only the generated route fails, as it pairs `agentReadyNoBrief` with another state's end, which no data can take.
- `readyForAgent`: reached its end with a brief; the generated route expects the brief refused, but its answer asks for one.
- `needsInfo`: the generated answer gives no questions for the reporter, which the form rightly asks again.
- `setupNeeded`: smoke paths always start with a complete label mapping. The rule is proved by a hand case.
- `listed`: it passed before `ShowNothing` was added. The generated route then moved to the ready list, which the stand-ins did not play. Stand-in rows and two hand cases (`ShowNothing`, `ShowReady`) were added **after the rerun and not checked by the Designer**; the appended check shows whether they hold.

Also open: 27 data-flow crossings no path checks, since no hand paths are written.

## Untested

- **Real agents**: no `real-*` path was run, so no prompt has been tried with a real agent. All runs used stand-ins.
- **Real outside systems**: no real tracker, repository or test run; `VerifyClaim` and the edits to `GLOSSARY.md` and ADRs were only played.
- **By the Reviewer's own paths, before the changes above**: the full triage route with verification and one grilling round, `needsInfo`, `setupNeeded`, `needsTriage` from the attention list, the ready list, and `wontfix` for a rejected enhancement. They were not rerun since.
- **By no run**: `ConfirmUnusual`, `ResolveConflict`, `claimFailed`, `ShowNothing` through to its end, `readyForAgent` without a brief, and the `failed` end. The layers prove only their routes and rules.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (Triage 113 pairs, 56 covering routes)
cases: ok (30 table leaves, 31689 cases, 27 from cases.json)
paths-needed: 27 crossings, 27 no path checks
dataflow: ok (89 required reads checked on every route)
smoke: 9 path(s) generated: smoke-Triage-readyForAgent, smoke-Triage-listed, smoke-Triage-stopped, smoke-Triage-setupNeeded, smoke-Triage-checkFailed, smoke-Triage-readyForHuman, smoke-Triage-needsInfo, smoke-Triage-wontfix, smoke-Triage-needsTriage
  NEEDED      Triage: var intent (InterpretRequest, PickItem → RouteItem): no path checks it where it is used
  NEEDED      Triage: var unclear (InterpretRequest, ReadItem → ClarifyRequest): no path checks it where it is used
  NEEDED      Triage: var itemRef (InterpretRequest, PickItem → ReadItem): no path checks it where it is used
  NEEDED      Triage: var targetState (InterpretRequest → RouteItem, ConfirmOverride): no path checks it where it is used
  NEEDED      Triage: var request (ClarifyRequest → InterpretRequest): no path checks it where it is used
  NEEDED      Triage: var attention (ListAttention → PickItem): no path checks it where it is used
  NEEDED      Triage: var readyItems (ListReady → ShowReady): no path checks it where it is used
  NEEDED      Triage: var fromState (ReadItem, ResolveConflict → RouteItem, Recommend, CheckTransition, ConfirmOverride): no path checks it where it is used
  NEEDED      Triage: var item (ReadItem → ResolveConflict, RouteItem, ExploreCodebase, Recommend, GiveDirection, VerifyClaim, Grill, AnswerRound, ChooseOutcome, CheckTransition, ConfirmUnusual, ConfirmOverride, WriteAgentBrief, WriteHumanBrief, WriteTriageNotes, WriteClosingComment, WriteProgressNote, ApplyOutcome): no path checks it where it is used
  NEEDED      Triage: var overrideFlag (RouteItem → ConfirmOverride): no path checks it where it is used
  NEEDED      Triage: var redundancy (ExploreCodebase → Recommend): no path checks it where it is used
  NEEDED      Triage: var recommendation (Recommend, VerifyClaim, Grill → GiveDirection, VerifyClaim, Grill, ChooseOutcome): no path checks it where it is used
PASS       smoke-Triage-checkFailed (checkFailed)
REFUSED    smoke-Triage-listed (refused: invalid: value.decision is required: an answer breaks the form's schema)
NOT ENDED  smoke-Triage-needsInfo (expected needsInfo; it waits on a form: form override (root/ConfirmOverride/override) is open and the path has no answer left for it)
FAIL       smoke-Triage-needsTriage (route RouteOutcome:agentReadyNoBrief: not found after ConfirmOverride)
FAIL       smoke-Triage-readyForAgent (route RouteOutcome:agentReadyNoBrief: not found after ConfirmOverride)
FAIL       smoke-Triage-readyForHuman (route RouteOutcome:agentReadyNoBrief: not found after ConfirmOverride)
NOT ENDED  smoke-Triage-setupNeeded (expected setupNeeded; waits on nothing: Triage/Evaluate/GiveDirection)
PASS       smoke-Triage-stopped (stopped)
FAIL       smoke-Triage-wontfix (route RouteOutcome:agentReadyNoBrief: not found after ConfirmOverride)
mapping: ok
hard: 0
advisory: 7
  smoke: REFUSED    smoke-Triage-listed (refused: invalid: value.decision is required: an answer breaks the form's schema) (logs/check/smoke-Triage-listed.txt)
  smoke: NOT ENDED  smoke-Triage-needsInfo (expected needsInfo; it waits on a form: form override (root/ConfirmOverride/override) is open and the path has no answer left for it) (logs/check/smoke-Triage-needsInfo.txt)
  smoke: FAIL       smoke-Triage-needsTriage (route RouteOutcome:agentReadyNoBrief: not found after ConfirmOverride) (logs/check/smoke-Triage-needsTriage.txt)
  smoke: FAIL       smoke-Triage-readyForAgent (route RouteOutcome:agentReadyNoBrief: not found after ConfirmOverride) (logs/check/smoke-Triage-readyForAgent.txt)
  smoke: FAIL       smoke-Triage-readyForHuman (route RouteOutcome:agentReadyNoBrief: not found after ConfirmOverride) (logs/check/smoke-Triage-readyForHuman.txt)
  smoke: NOT ENDED  smoke-Triage-setupNeeded (expected setupNeeded; waits on nothing: Triage/Evaluate/GiveDirection) (logs/check/smoke-Triage-setupNeeded.txt)
  smoke: FAIL       smoke-Triage-wontfix (route RouteOutcome:agentReadyNoBrief: not found after ConfirmOverride) (logs/check/smoke-Triage-wontfix.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: InterpretRequest (request)
  Triage_agent-->>Triage: InterpretRequest_rounds, intent, itemRef, question, targetState, unclear
  Triage->>Person: TellSetup: asks setup
  Person-->>Triage: answers setup
  Triage->>Triage_agent: ListAttention (tracker, trackerConfig)
  Triage_agent-->>Triage: ListAttention_rounds, attention
  Triage->>Triage_agent: ListReady (tracker, trackerConfig)
  Triage_agent-->>Triage: ListReady_rounds, readyItems
  Triage->>Triage_agent: ReadItem (item.md, itemRef, tracker, trackerConfig)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, fromState, item, unclear
  Triage->>Person: ClarifyRequest: asks clarify
  Person-->>Triage: answers clarify
  Triage->>Person: PickItem: asks pick
  Person-->>Triage: answers pick
  Triage->>Person: ShowNothing: asks nothing
  Person-->>Triage: answers nothing
  Triage->>Person: ShowReady: asks ready
  Person-->>Triage: answers ready
  Triage->>Person: ResolveConflict: asks conflict
  Person-->>Triage: answers conflict
  Triage->>Person: ConfirmOverride: asks override
  Person-->>Triage: answers override
  Note over Triage: Evaluate
  Triage->>Triage_agent: ExploreCodebase (context.md, item.md, item, repo)
  Triage_agent-->>Triage: context.md, ExploreCodebase_rounds, redundancy
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, fromState, item, redundancy)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendation
  Triage->>Person: GiveDirection: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: VerifyClaim (context.md, item.md, verification.md, category, direction, item, recommendation, repo)
  Triage_agent-->>Triage: verification.md, VerifyClaim_rounds, codePath, recommendation
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, answers, direction, item, recommendation, repo)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, questions, recommendation
  Triage->>Person: ChooseOutcome: asks outcome
  Person-->>Triage: answers outcome
  Triage->>Person: ConfirmUnusual: asks unusual
  Person-->>Triage: answers unusual
  Triage->>Person: AnswerRound: asks round
  Person-->>Triage: answers round
  Note over Triage: again: VerifyClaim —notApplicable→ Grill
  Note over Triage: again: VerifyClaim —insufficientDetail→ ChooseOutcome
  Note over Triage: again: Grill —shaped→ ChooseOutcome
  Note over Triage: again: ChooseOutcome —outcomeChosen→ CheckTransition
  Note over Triage: again: ConfirmUnusual —flagDeclined→ ChooseOutcome
  Note over Triage: again: AnswerRound —answered→ Grill
  Note over Triage: again: AnswerRound —grillingStopped→ ChooseOutcome
  Note over Triage: Apply
  Triage->>Triage_agent: WriteAgentBrief (comment.md, findings.md, item.md, agentBriefGuide, item, outcome, repo)
  Triage_agent-->>Triage: comment.md, WriteAgentBrief_rounds
  Triage->>Triage_agent: ApplyOutcome (comment.md, item, outOfScopeEntry, outOfScopePath, outcome, repo, tracker, trackerConfig)
  Triage_agent-->>Triage: ApplyOutcome_rounds, applied
  Triage->>Triage_agent: WriteHumanBrief (comment.md, findings.md, item.md, agentBriefGuide, item, outcome, repo)
  Triage_agent-->>Triage: comment.md, WriteHumanBrief_rounds
  Triage->>Triage_agent: WriteTriageNotes (comment.md, findings.md, item.md, item, outcome)
  Triage_agent-->>Triage: comment.md, WriteTriageNotes_rounds
  Triage->>Triage_agent: WriteClosingComment (comment.md, findings.md, item.md, item, outOfScopeGuide, outcome, repo)
  Triage_agent-->>Triage: comment.md, WriteClosingComment_rounds, location, outOfScopeEntry, outOfScopePath
  Triage->>Triage_agent: WriteProgressNote (comment.md, findings.md, item.md, item, outcome)
  Triage_agent-->>Triage: comment.md, WriteProgressNote_rounds
  Note over Triage: again: WriteAgentBrief —agentBriefWritten→ ApplyOutcome
  Note over Triage: again: WriteHumanBrief —humanBriefWritten→ ApplyOutcome
  Note over Triage: again: WriteTriageNotes —notesWritten→ ApplyOutcome
  Note over Triage: again: WriteClosingComment —closingWritten→ ApplyOutcome
  Note over Triage: again: WriteProgressNote —progressWritten→ ApplyOutcome
  Note over Triage: again: WriteProgressNote —noProgress→ ApplyOutcome
  Note over Triage: again: InterpretRequest —itemNamed→ ReadItem
  Note over Triage: again: ReadItem —notFound→ ClarifyRequest
  Note over Triage: again: ClarifyRequest —clarified→ InterpretRequest
  Note over Triage: again: PickItem —picked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ RouteItem
  Note over Triage: again: Evaluate —outcomeSettled→ Apply
```

## Review

Verdict: `accepted`.

- **design** smoke-Triage-wontfix still ends checkFailed on a fresh check of a copy of the library. The contested note expects only a route failure after the added row, which is not so. The row keyed on path smoke-Triage-wontfix in processes/Triage/scripted/standins.json (WriteClosingComment) always returns an .out-of-scope/ entry, while the regenerated path picks category bug, which the rule rightly refuses. It is a stand-in fault, not a library fault: the reviewer's own paths reached wontfix for a rejected enhancement on the override route. Fix: Add attempt: 1 to that path-keyed row, so that a refused entry falls through to the plain row on the second visit and the path ends for either category. (minor)
- **design** scripted/standins.json covers two cases only under smoke path names. A rejected enhancement under any other path gets the plain WriteClosingComment row and ends checkFailed. ready-for-agent with the brief refused (RouteOutcome agentReadyNoBrief) gets the ApplyOutcome no-comment row, which returns the needs-triage label, and ends checkFailed. The library's rules are right in both cases, and the end readyForAgent without a brief has not been reached by any run. Fix: Add stand-in rows for both cases that do not depend on a smoke path name. (minor)
- **analysis** ListAttention nothingWaiting goes straight to the end listed, so the maintainer is never shown the three buckets with their zero counts. ListReady, by contrast, shows an empty list at ShowReady. The source says 'Show counts and a one-line summary per item'. Fix: Route nothingWaiting to a told step that says all three buckets are empty, then end listed. (minor)
- **design** GiveDirection and ChooseOutcome prefill reason with recommendation.reason. A maintainer who changes the state to ready-for-human or wontfix can submit the unrelated sentence: it satisfies the required 'why it can't be delegated' and reaches the writers as the maintainer's own words. Fix: Do not default reason, or default it only when the chosen state equals the recommended one and check that in the event rule. (minor)
- **design** ConfirmOverride defaults the category to bug when the item has none or two, so a yes can set a category nobody chose. Its message also lists the state labels to remove but not a category label that will be removed. Fix: Default the category only when the item has exactly one, and name the category label change in the message. (minor)
- **design** The brief writers get findings.md (context, verification, grilling) and outcome. They get neither recommendation.md nor the comment typed at GiveDirection, and on a settle that comment is dropped. Fix: Add recommendation.md and the direction text to findings.md. (minor)
- **design** Advisory findings judged: the four route failures or not-ended paths caused by the pairing agentReadyNoBrief with another Finish (needsTriage, readyForHuman, needsInfo) or by a brief answer of true (readyForAgent) are generator artefacts. setupNeeded NOT ENDED is one too, since the reviewer's path with an incomplete mapping ended setupNeeded. The contested reasons for these are fair. The reviewer's extra paths on a scratch copy passed for the full triage route with verification and one grilling round (readyForAgent), needsInfo, setupNeeded, needsTriage from the attention list, and the ready list. No run has gone through ConfirmUnusual, ResolveConflict or claimFailed. Fix: For the report only. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 7 advisory finding(s).
