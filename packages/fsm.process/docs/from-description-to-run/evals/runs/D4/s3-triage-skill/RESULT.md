# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (2295 lines) into 76 files (12757 lines). 36 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 122 pairs, 58 covering routes; 21 ms)
cases: ok (29 table leaves, 18880 cases, 58 from cases.json; 859 ms)
  paths-needed: 19 crossings, 18 covered, 1 no path checks; keep 5 of 37 paths: cancelled, close-revised, grill-grilled, pick-shown, real-settle-directed
  NEEDED      Triage: file out-of-scope.md (DraftRejection → ConfirmOverride): no path checks it where it is used
PASS       apply-revised (readyForAgent)
PASS       ask-brief-cancelled (cancelled)
PASS       ask-reason-cancelled (cancelled)
PASS       by-request-evaluate-needs-info (needsInfo)
PASS       by-request-evaluate-needs-triage (needsTriage)
PASS       by-request-evaluate-ready-for-human (readyForHuman)
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       close-revised (wontfix)
PASS       confirm-override-cancelled (cancelled)
PASS       confirm-transition-cancelled (cancelled)
PASS       confirm-transition-transition-confirmed (readyForAgent)
PASS       confirm-transition-transition-refused (readyForAgent)
PASS       direct-cancelled (cancelled)
PASS       draft-agent-brief-revised (readyForAgent)
PASS       draft-closing-revised (wontfix)
PASS       draft-notes-revised (needsInfo)
PASS       draft-rejection-revised (wontfix)
PASS       failed (failed)
PASS       grill-grilled (readyForAgent)
PASS       grill-revised (readyForAgent)
PASS       interpret-revised (shown)
PASS       list-attention-revised (shown)
PASS       list-state-revised (shown)
PASS       needs-info (needsInfo)
PASS       not-understood (notUnderstood)
PASS       pick-shown (shown)
PASS       ready-for-agent (readyForAgent)
PASS       settle-cancelled (cancelled)
PASS       settle-directed (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       shown (shown)
PASS       verify-claim-failed (readyForAgent)
PASS       verify-insufficient-detail (readyForAgent)
PASS       verify-revised (readyForAgent)
PASS       wontfix (wontfix)
  unproved  Triage: 46 of 122 pair(s) no path's trace takes, each on a covering route: ReadItem:revise, ReadItem:failed, ListAttention:failed, ListState:failed, ResolveConflict:resolved, ResolveConflict:reask, Pick:picked, Pick:reask, Explore:revise, Explore:failed, AskBrief:reask, AskReason:reask …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Triage/Evaluate: dissolved into its parent: it shares 2 cell(s) inside while 15 cross it (a composite groups states that share cells)
EVENT   Triage/ListAttention: nothingWaiting → the end shown: sent as shown
EVENT   Triage/Pick: nonePicked → the end shown: sent as shown
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `needs-info` | `needsInfo` | the shortest route to the end `needsInfo` |
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `shown` | `shown` | the shortest route to the end `shown` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `settle-directed` | `readyForAgent` | `Settle` sends `directed` back to `Transition` once |
| `grill-grilled` | `readyForAgent` | `Grill` sends `grilled` back to `Settle` twice, the second round with the same answers |
| `confirm-transition-transition-confirmed` | `readyForAgent` | `ConfirmTransition` sends `transitionConfirmed` back to `ByOutcome` once |
| `confirm-transition-transition-refused` | `readyForAgent` | `ConfirmTransition` sends `transitionRefused` back to `Settle` once |
| `interpret-revised` | `shown` | `Interpret`'s check sends a malformed answer back once |
| `list-attention-revised` | `shown` | `ListAttention`'s check sends a malformed answer back once |
| `list-state-revised` | `shown` | `ListState`'s check sends a malformed answer back once |
| `verify-revised` | `readyForAgent` | `Verify`'s check sends a malformed answer back once |
| `grill-revised` | `readyForAgent` | `Grill`'s check sends a malformed answer back once |
| `draft-agent-brief-revised` | `readyForAgent` | `DraftAgentBrief`'s check sends a malformed answer back once |
| `draft-notes-revised` | `needsInfo` | `DraftNotes`'s check sends a malformed answer back once |
| `draft-rejection-revised` | `wontfix` | `DraftRejection`'s check sends a malformed answer back once |
| `draft-closing-revised` | `wontfix` | `DraftClosing`'s check sends a malformed answer back once |
| `apply-revised` | `readyForAgent` | `Apply`'s check sends a malformed answer back once |
| `close-revised` | `wontfix` | `Close`'s check sends a malformed answer back once |
| `pick-shown` | `shown` | `Pick` sends `shown` |
| `ask-brief-cancelled` | `cancelled` | `AskBrief` sends `cancelled` |
| `ask-reason-cancelled` | `cancelled` | `AskReason` sends `cancelled` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled` |
| `verify-claim-failed` | `readyForAgent` | `Verify` sends `claimFailed` |
| `verify-insufficient-detail` | `readyForAgent` | `Verify` sends `insufficientDetail` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled` |
| `confirm-transition-cancelled` | `cancelled` | `ConfirmTransition` sends `cancelled` |
| `confirm-override-cancelled` | `cancelled` | `ConfirmOverride` sends `cancelled` |
| `by-request-evaluate-ready-for-human` | `readyForHuman` | `ByRequest` sends `evaluate`, then the end `readyForHuman` |
| `by-request-evaluate-needs-info` | `needsInfo` | `ByRequest` sends `evaluate`, then the end `needsInfo` |
| `by-request-evaluate-needs-triage` | `needsTriage` | `ByRequest` sends `evaluate`, then the end `needsTriage` |

Notes:
- no writer of mode before it is read
- no writer of verificationResult before it is read
- path pick-picked dropped: not realizable by the generated data (Transition sends unchecked, not usual)
- path resolve-conflict-resolved dropped: not realizable by the generated data (Transition sends unchecked, not usual)
- path read-item-revised dropped: not realizable by the generated data (Transition sends unchecked, not usual)
- path explore-revised dropped: not realizable by the generated data (Transition sends unchecked, not usual)
- path recommend-revised dropped: not realizable by the generated data (Transition sends unchecked, not usual)
- path ready-for-human dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path needs-info-2 dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path needs-triage dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path wontfix-2 dropped: not realizable by the generated data (Finish sends readyForAgent, not toClose)
- path pick-picked-2 dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path resolve-conflict-resolved-2 dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path read-item-revised-2 dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path draft-agent-brief-revised-2 dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path draft-human-brief-revised dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path draft-notes-revised-2 dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path draft-progress-revised dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path draft-rejection-revised-2 dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path draft-closing-revised-2 dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path close-revised-2 dropped: not realizable by the generated data (Finish sends readyForAgent, not toClose)
- path by-request-override-to-wontfix dropped: not realizable by the generated data (ByMode sends confirmFirst, not applyNow)
- path draft-progress-no-progress dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path by-request-evaluate-wontfix dropped: not realizable by the generated data (Transition sends unchecked, not usual)
- path transition-unchecked-ready-for-human dropped: not realizable by the generated data (Transition sends unchecked, not unusual)
- path transition-unchecked-needs-info dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path transition-unchecked-needs-triage dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path transition-unchecked-wontfix dropped: not realizable by the generated data (Finish sends readyForAgent, not toClose)
- path transition-unusual-wontfix dropped: not realizable by the generated data (Finish sends readyForAgent, not toClose)
- path by-outcome-for-human-wontfix dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path by-outcome-for-reporter-wontfix dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path by-outcome-still-evaluating-wontfix dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path by-outcome-closing-ready-for-human dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path by-outcome-closing-needs-info dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path by-outcome-closing-needs-triage dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path by-outcome-closing-wontfix dropped: not realizable by the generated data (ByRequest sends evaluate, not overrideToOther)
- path by-mode-confirm-first-wontfix dropped: not realizable by the generated data (Finish sends readyForAgent, not toClose)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `after-verification` | After the claim is verified, who decides whether to grill and which outcome to apply? | The maintainer, shown the verification. The agent reports the result (confirmed, failed, or insufficient detail) and whether it changes the recommendation, and the maintainer decides whether to grill and which outcome to apply. Verification can overturn the first recommendation, so the process's purpose favours deciding with that result in hand. If the maintainer's earlier direction already named the outcome and verification bears it out, a brief confirmation is enough. | fact | Settle, after Verify and Grill; Verify's `What it means` |
| `skip-verification` | May the maintainer apply an outcome straight after the recommendation, without verifying the claim (an already-implemented wontfix, for example)? | Yes, for any outcome, when the maintainer explicitly directs it: 'The maintainer can override at any time; flag transitions that look unusual and ask before proceeding.' By default the agent still verifies before grilling. If skipping leaves an outcome resting on an unchecked claim (e.g. ready-for-agent for a bug never reproduced), say so and confirm, and don't claim in any brief or comment that it was verified. An already-implemented wontfix needs no reproduction, only a pointer to where the change lives. | fact | Direct's `apply`; Transition's `unchecked` to ConfirmTransition; the ConfirmOverride message; the drafts' briefs |
| `unlabeled-transition` | Does an unlabeled item triaged in one session need needs-triage applied before its final state, and is skipping it an unusual transition? | No: the session is its evaluation, so moving an unlabeled item straight to its final state is usual and is not flagged. The text says it 'normally goes to `needs-triage` first', and needs-triage means 'maintainer needs to evaluate', which is what the session does. This is a reading of the text plus common practice, not an explicit rule. Apply needs-triage only if the session ends with evaluation still in progress. | fact | Transition's `usual` branch (currentState none) |
| `override-comment` | On a quick override to a state other than ready-for-agent, is that state's comment (brief, triage notes, closing comment) drafted and posted too? | Yes, shown in the confirmation: 'Confirm what you're about to do (role changes, comment, close), then act'. Draft the comment that state calls for in step 5 (triage notes for needs-info, closing comment and any .out-of-scope entry for wontfix, brief-structured comment for ready-for-human), with the AI disclaimer, without grilling. For needs-triage the comment is optional. For ready-for-agent, first ask whether they want an agent brief. | fact | ByRequest, AskBrief, AskReason, the drafts, then ConfirmOverride |

## Outside systems and their fakes

- issue tracker: The project's issue tracker: issues, pull requests, labels and comments. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's code repository, with its glossary, ADRs, tracker config and rejected-requests knowledge base. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.
- triage docs: The skill's reference docs on agent briefs and the out-of-scope knowledge base. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `docs`.

## Departures (what the model cannot express)

- The wait for the reporter's reply is not a step: the run ends needsInfo, and a later run on the item reads the prior notes and the reply.: The reporter answers in the tracker, not to the run. (source: "`needs-info` returns to `needs-triage` once the reporter replies")
- The maintainer overrides at the forms of a run or by a new request, not at any moment.: A run takes a person's input where it asks for it. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- One run handles one item; a request naming several needs one run each.: The source triages a specific issue or PR. (source: "Triage a specific issue or PR")
- The label mapping and the tracker config are read from docs/agents/ in the repository.: The source says they are provided, not where. (source: "The mapping should have been provided to you")
- A maintainer who picks nothing from the list ends the run as shown.: The list was what they asked for. (source: "Let the maintainer pick")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `triageAsked`, `overrideAsked`, `attentionAsked`, `stateListAsked`, `setupNeeded`, `notUnderstood` |
| `Triage/ListAttention` | triager | small | low | `listed`, `nothingWaiting` |
| `Triage/ListState` | triager | small | low | `shown` |
| `Triage/ReadItem` | triager | small | low | `read`, `rolesConflict` |
| `Triage/Explore` | triager | normal | medium | `explored` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | medium | `confirmed`, `claimFailed`, `insufficientDetail` |
| `Triage/Grill` | triager | normal | high | `grilled` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `drafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `drafted` |
| `Triage/DraftNotes` | triager | normal | medium | `drafted` |
| `Triage/DraftProgress` | triager | normal | medium | `drafted`, `noProgress` |
| `Triage/DraftRejection` | triager | normal | medium | `drafted` |
| `Triage/DraftClosing` | triager | normal | medium | `drafted` |
| `Triage/Apply` | triager | small | low | `applied` |
| `Triage/Close` | triager | small | low | `wontfix` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2295 lines of JSON; 1 process(es), 29 leaves (16 agent), 30 states with composites;
- library: 76 generated files, 12757 lines; 36 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: Interpret (repo, request)
  Triage_agent-->>Triage: Interpret_rounds, item, mode, setupNote, targetState, unclearNote
  Triage->>Triage_agent: ReadItem (item.md, item, repo)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, conflictingStates, currentState, itemKind, reporterReplied
  Triage->>Triage_agent: ListAttention (attention.md, repo)
  Triage_agent-->>Triage: attention.md, ListAttention_rounds
  Triage->>Triage_agent: ListState (list.md, repo, targetState)
  Triage_agent-->>Triage: list.md, ListState_rounds
  Triage->>Person: ResolveConflict: asks resolveConflict
  Person-->>Triage: answers resolveConflict
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Triage->>Triage_agent: Explore (findings.md, item.md, itemKind, repo)
  Triage_agent-->>Triage: findings.md, Explore_rounds
  Triage->>Person: AskBrief: asks askBrief
  Person-->>Triage: answers askBrief
  Triage->>Person: AskReason: asks askReason
  Person-->>Triage: answers askReason
  Triage->>Triage_agent: Recommend (findings.md, item.md, recommendation.md, currentState, itemKind, reporterReplied)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, targetState
  Triage->>Triage_agent: DraftAgentBrief (comment.md, item.md, category, docs, item, itemKind, maintainerNote, repo)
  Triage_agent-->>Triage: comment.md, DraftAgentBrief_rounds
  Triage->>Person: ConfirmOverride: asks confirmOverride
  Person-->>Triage: answers confirmOverride
  Triage->>Triage_agent: DraftHumanBrief (comment.md, item.md, category, docs, item, itemKind, maintainerNote, repo)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds
  Triage->>Triage_agent: DraftNotes (comment.md, item.md, category, item, maintainerNote, repo)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds
  Triage->>Triage_agent: DraftProgress (comment.md, item.md, category, item, maintainerNote, repo)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds
  Triage->>Triage_agent: DraftRejection (comment.md, item.md, out-of-scope.md, category, docs, item, maintainerNote, repo)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, DraftRejection_rounds, outOfScopePath
  Triage->>Triage_agent: DraftClosing (comment.md, item.md, category, item, maintainerNote, repo, wontfixReason)
  Triage_agent-->>Triage: comment.md, DraftClosing_rounds
  Triage->>Person: Direct: asks direct
  Person-->>Triage: answers direct
  Triage->>Triage_agent: Apply (category, item, itemKind, outOfScopePath, repo, targetState)
  Triage_agent-->>Triage: Apply_rounds, appliedLabels, commentUrl
  Triage->>Triage_agent: Verify (findings.md, item.md, verification.md, category, item, itemKind, maintainerNote, repo)
  Triage_agent-->>Triage: verification.md, Verify_rounds, verificationResult
  Triage->>Person: Settle: asks settle
  Person-->>Triage: answers settle
  Triage->>Person: ConfirmTransition: asks confirmTransition
  Person-->>Triage: answers confirmTransition
  Triage->>Triage_agent: Close (item, itemKind, repo)
  Triage_agent-->>Triage: Close_rounds, closeRecord
  Triage->>Triage_agent: Grill (findings.md, grilling.md, item.md, maintainerNote, repo)
  Triage_agent-->>Triage: grilling.md, Grill_rounds
  Note over Triage: again: Interpret —overrideAsked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ ByRequest
  Note over Triage: again: Pick —picked→ ReadItem
  Note over Triage: again: AskReason —reasonGiven→ ByOutcome
  Note over Triage: again: ByOutcome —forAgent→ DraftAgentBrief
  Note over Triage: again: DraftHumanBrief —drafted→ ByMode
  Note over Triage: again: DraftNotes —drafted→ ByMode
  Note over Triage: again: DraftProgress —drafted→ ByMode
  Note over Triage: again: DraftProgress —noProgress→ ByMode
  Note over Triage: again: DraftRejection —drafted→ ByMode
  Note over Triage: again: DraftClosing —drafted→ ByMode
  Note over Triage: again: ByMode —confirmFirst→ ConfirmOverride
  Note over Triage: again: ByMode —applyNow→ Apply
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —insufficientDetail→ Settle
  Note over Triage: again: Transition —usual→ ByOutcome
  Note over Triage: again: Transition —unusual→ ConfirmTransition
  Note over Triage: again: Settle —directed→ Transition
  Note over Triage: again: ConfirmTransition —transitionConfirmed→ ByOutcome
  Note over Triage: again: ConfirmTransition —transitionRefused→ Settle
  Note over Triage: again: Grill —grilled→ Settle
```

