# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (2866 lines) into 55 files (10605 lines). 13 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 148 pairs, 72 covering routes; 30 ms)
cases: ok (35 table leaves, 25780 cases, 55 from cases.json; 1263 ms)
  paths-needed: 22 crossings, 21 covered, 1 no path checks; keep 4 of 14 paths: cancelled, interpret-move-asked, real-listed, reply-cancelled
  NEEDED      Triage: file comment.md (DraftBrief, DraftHumanBrief, DraftNotes, DraftImplemented, DraftRejection, DraftExplanation, DraftProgress → ConfirmMove): no path checks it where it is used
PASS       attention-revised (listed)
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       direct-cancelled (cancelled)
PASS       failed (failed)
PASS       interpret-move-asked (readyForAgent)
PASS       interpret-revised (listed)
PASS       list-ready-revised (listed)
PASS       listed (listed)
PASS       not-understood (notUnderstood)
PASS       reply-cancelled (cancelled)
PASS       settle-cancelled (cancelled)
PASS       setup-needed (setupNeeded)
  unproved  Triage: 114 of 148 pair(s) no path's trace takes, each on a covering route: Fetch:revise, Fetch:failed, Attention:failed, ListReady:failed, StateCheck:conflicting, StateCheck:movingToWontfix, StateCheck:moving, Pick:picked, Pick:reask, ResolveConflict:resolved, ResolveConflict:cancelled, ResolveConflict:reask …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Triage/LabelsKnown: unmapped → the end setupNeeded: sent as setupNeeded
EVENT   Triage/Attention: nothingWaiting → the end listed: sent as listed
EVENT   Triage/ListReady: readyListed → the end listed: sent as listed
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `listed` | `listed` | the shortest route to the end `listed` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `interpret-revised` | `listed` | `Interpret`'s check sends a malformed answer back once |
| `attention-revised` | `listed` | `Attention`'s check sends a malformed answer back once |
| `list-ready-revised` | `listed` | `ListReady`'s check sends a malformed answer back once |
| `interpret-move-asked` | `readyForAgent` | `Interpret` sends `moveAsked` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled` |
| `reply-cancelled` | `cancelled` | `Reply` sends `cancelled` |

Notes:
- no writer of stateRoles before it is read
- no writer of mode before it is read
- no writer of targetState before it is read
- no writer of currentState before it is read
- no writer of reporterReplied before it is read
- no writer of writeBrief before it is read
- path ready-for-agent dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path waiting-on-reporter dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path closed-wontfix dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path pick-picked dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path resolve-conflict-resolved dropped: not realizable by the generated data (StateCheck sends triaging, not conflicting)
- path settle-rejection-settled dropped: not realizable by the generated data (Settle sends settled, not rejectionSettled)
- path settle-deferral-settled dropped: not realizable by the generated data (Settle sends settled, not deferralSettled)
- path grill-shaped dropped: not realizable by the generated data (ByOutcome sends agentReadyWanted, not briefSkipped)
- path grill-not-needed dropped: not realizable by the generated data (ByOutcome sends agentReadyWanted, not briefSkipped)
- path reply-replied dropped: not realizable by the generated data (ByOutcome sends agentReadyWanted, not briefSkipped)
- path reply-grill-skipped dropped: not realizable by the generated data (ByOutcome sends agentReadyWanted, not briefSkipped)
- path reply-redirected dropped: not realizable by the generated data (Settle sends settled, not rejectionSettled)
- path confirm-unusual-insisted dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path confirm-unusual-reconsidered dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path draft-brief-drafted dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path draft-rejection-drafted dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path draft-explanation-drafted dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path fetch-revised dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path gather-revised dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path recommend-revised dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path verify-revised dropped: not realizable by the generated data (Settle sends settled, not rejectionSettled)
- path grill-revised dropped: not realizable by the generated data (ByOutcome sends agentReadyWanted, not briefSkipped)
- path draft-brief-revised dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path draft-notes-revised dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path draft-implemented-revised dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path draft-rejection-revised dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path draft-explanation-revised dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path apply-agent-ready-revised dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path apply-needs-info-revised dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path close-revised dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path resolve-conflict-cancelled dropped: not realizable by the generated data (StateCheck sends triaging, not conflicting)
- path ask-brief-cancelled dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path ask-why-cancelled dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path direct-kept-in-triage dropped: not realizable by the generated data (Direct sends directed, not keptInTriage)
- path verify-claim-failed dropped: not realizable by the generated data (Settle sends settled, not rejectionSettled)
- path verify-detail-missing dropped: not realizable by the generated data (Settle sends settled, not rejectionSettled)
- path confirm-unusual-cancelled dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path confirm-move-cancelled dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path state-check-conflicting-waiting-on-reporter dropped: not realizable by the generated data (StateCheck sends triaging, not conflicting)
- path state-check-conflicting-closed-wontfix dropped: not realizable by the generated data (StateCheck sends triaging, not conflicting)
- path ready-for-agent-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path ready-for-human dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path waiting-on-reporter-2 dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path closed-wontfix-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path left-in-triage dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path pick-picked-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path resolve-conflict-resolved-2 dropped: not realizable by the generated data (StateCheck sends triaging, not conflicting)
- path confirm-unusual-reconsidered-2 dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path draft-brief-drafted-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path draft-rejection-drafted-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path draft-explanation-drafted-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path draft-progress-drafted dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path draft-progress-no-progress dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path fetch-revised-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path draft-brief-revised-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path draft-human-brief-revised dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path draft-notes-revised-2 dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path draft-implemented-revised-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path draft-rejection-revised-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path draft-explanation-revised-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path draft-progress-revised dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path apply-agent-ready-revised-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path apply-human-ready-revised dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path apply-needs-info-revised-2 dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path close-revised-2 dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path apply-needs-triage-revised dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path interpret-move-asked-2 dropped: not realizable by the generated data (Acting sends confirmationDue, not alreadyDirected)
- path state-check-conflicting-ready-for-human dropped: not realizable by the generated data (StateCheck sends triaging, not conflicting)
- path state-check-conflicting-waiting-on-reporter-2 dropped: not realizable by the generated data (StateCheck sends triaging, not conflicting)
- path state-check-conflicting-closed-wontfix-2 dropped: not realizable by the generated data (StateCheck sends triaging, not conflicting)
- path state-check-conflicting-left-in-triage dropped: not realizable by the generated data (StateCheck sends triaging, not conflicting)
- path state-check-moving-to-wontfix-left-in-triage dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path state-check-moving-left-in-triage dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path state-check-triaging-waiting-on-reporter dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path state-check-triaging-closed-wontfix dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path state-check-triaging-left-in-triage dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path transition-unusual-left-in-triage dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path by-outcome-agent-ready-wanted-left-in-triage dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)
- path by-outcome-human-ready-wanted-left-in-triage dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path by-outcome-enhancement-rejected-left-in-triage dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path by-outcome-bug-rejected-left-in-triage dropped: not realizable by the generated data (StateCheck sends triaging, not movingToWontfix)
- path by-outcome-triage-wanted-left-in-triage dropped: not realizable by the generated data (StateCheck sends triaging, not moving)
- path acting-confirmation-due-left-in-triage dropped: not realizable by the generated data (StateCheck sends triaging, not movingToAgent)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `unusualTransition` | Which state transitions count as unusual, to flag and ask about? | Any transition not in the listed flow; an unlabeled item going straight to an outcome is flagged only in a quick move, because a full triage evaluates it in the session. The text says an unlabeled issue "normally goes to `needs-triage` first", and in a full triage that evaluation is what happens before the outcome. This is a choice between options: it keeps the flag for real surprises instead of firing on every ordinary triage. | fact | Transition (full triage) and the flag in the message of ConfirmMove (quick move) |
| `grillNeeded` | Who decides whether the request needs grilling? | The triage agent. The text addresses the instruction to the agent: "If the request needs fleshing out, call the Skill tool twice ... and grill it". The maintainer can still decline or redirect, since "The maintainer can override at any time". | fact | Grill: the agent claims notNeeded, questionsRaised or shaped; Reply lets the maintainer skip or redirect |
| `verifyScope` | Is the claim verified when the maintainer directs wontfix or needs-triage? | No, the directed wontfix or needs-triage is applied without verification. This is a choice between options: verification exists to prepare grilling and briefs ("Before any grilling, check that the claim holds up"), and neither follows when the maintainer has already directed rejection or deferral. | fact | Direct: wontfixDirected and keptInTriage go to Transition, past Verify |
| `afterVerification` | After the verification, who settles the final state, for instance when the claim failed? | The maintainer confirms or changes the state after seeing the verification report, with needs-info proposed when detail is insufficient ("a strong `needs-info` signal"). A failed or surprising result can change the right outcome, so the earlier direction should not be applied blindly. This is a choice between options, consistent with "Wait for direction". | fact | Settle, after Verify; detailMissing sets targetState to needs-info |
| `quickMoveComment` | Does a quick move to a state other than ready-for-agent still post that state's comment? | Yes, post the comment that outcome calls for, shown in the confirmation before acting ("Confirm what you're about to do (role changes, comment, close), then act"). For ready-for-agent, first ask whether they want an agent brief. For needs-triage the comment stays optional. Every posted comment starts with the AI disclaimer. | fact | AskBrief, the Draft steps, then ConfirmMove, which shows the comment before the apply steps |
| `noDirection` | Where does the run end when the maintainer picks no item or gives no direction? | The run ends cancelled, with the tracker unchanged. This is practice, not text: the text says "Wait for direction" and "Let the maintainer pick", so nothing is labelled, commented on or closed without it. | fact | The cancelled answers of the forms and the end cancelled |

## Outside systems and their fakes

- tracker: The project issue tracker, with its issues and pull requests. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project repository: code, glossary, ADRs, tracker config and .out-of-scope/. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.
- reference docs: The reference documents on agent briefs and the out-of-scope knowledge base. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `referenceDocs`.

## Departures (what the model cannot express)

- The maintainer overrides the state only where a form asks them, or by a new run asking for a quick move.: The model has no interruption of a running step. (source: "The maintainer can override at any time")
- The run ends waitingOnReporter instead of waiting for the reporter's reply; a new run on the item reads the notes and the reply.: A pure wait on the tracker has nobody to answer it in the run. (source: "`needs-info` returns to `needs-triage` once the reporter replies")

## Assumptions and ambiguities

- One run handles one item or one list.: Every example request names one item or one query. (source: "Let the maintainer pick")
- An item without a category role gets the category the agent suggests, which the maintainer confirms or changes in the form.: A quick move must still leave exactly one category role. (source: "Every triaged issue should carry exactly one category role and one state role")

## Out of scope

- Running /setup-matt-pocock-skills: It is another skill the maintainer runs; the end setupNeeded tells them. (source: "tell the user to run `/setup-matt-pocock-skills`")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `triageAsked`, `moveAsked`, `attentionAsked`, `readyAsked`, `notUnderstood` |
| `Triage/Attention` | triager | normal | medium | `itemsWaiting`, `nothingWaiting` |
| `Triage/ListReady` | triager | small | low | `readyListed` |
| `Triage/Fetch` | triager | small | low | `fetched` |
| `Triage/Gather` | triager | normal | high | `gathered` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | high | `claimConfirmed`, `claimFailed`, `detailMissing` |
| `Triage/Grill` | triager | big | high | `shaped`, `questionsRaised`, `notNeeded` |
| `Triage/DraftBrief` | triager | normal | medium | `drafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `drafted` |
| `Triage/DraftNotes` | triager | normal | medium | `drafted` |
| `Triage/DraftImplemented` | triager | normal | medium | `drafted` |
| `Triage/DraftRejection` | triager | normal | medium | `drafted` |
| `Triage/DraftExplanation` | triager | normal | medium | `drafted` |
| `Triage/DraftProgress` | triager | normal | medium | `drafted`, `noProgress` |
| `Triage/ApplyAgentReady` | triager | small | low | `readyForAgent` |
| `Triage/ApplyHumanReady` | triager | small | low | `readyForHuman` |
| `Triage/ApplyNeedsInfo` | triager | small | low | `waitingOnReporter` |
| `Triage/Close` | triager | small | low | `closedWontfix` |
| `Triage/ApplyNeedsTriage` | triager | small | low | `leftInTriage` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2866 lines of JSON; 1 process(es), 35 leaves (20 agent), 36 states with composites;
- library: 55 generated files, 10605 lines; 13 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: Interpret
  Triage_agent-->>Triage: Interpret_rounds, itemRef, mode, requestedState, targetState
  Triage->>Triage_agent: Fetch (item.md, itemRef)
  Triage_agent-->>Triage: item.md, Fetch_rounds, category, currentState, itemKind, itemTitle, replied, reporterReplied, rolesFound, stateRoles, wontfixWhy, writeBrief
  Triage->>Triage_agent: Attention (attention.md)
  Triage_agent-->>Triage: attention.md, Attention_rounds
  Triage->>Triage_agent: ListReady (ready.md)
  Triage_agent-->>Triage: ready.md, ListReady_rounds
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Triage->>Person: ResolveConflict: asks resolveConflict
  Person-->>Triage: answers resolveConflict
  Triage->>Person: AskBrief: asks askBrief
  Person-->>Triage: answers askBrief
  Triage->>Person: AskWhy: asks askWhy
  Person-->>Triage: answers askWhy
  Triage->>Triage_agent: Gather (findings.md, item.md)
  Triage_agent-->>Triage: findings.md, Gather_rounds
  Triage->>Triage_agent: DraftBrief (comment.md, item.md, category, direction, itemKind, itemTitle)
  Triage_agent-->>Triage: comment.md, DraftBrief_rounds
  Triage->>Triage_agent: DraftHumanBrief (comment.md, item.md, category, direction, itemKind, itemTitle)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, whyHuman
  Triage->>Triage_agent: DraftNotes (comment.md, item.md, category, direction, itemKind, itemTitle)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds
  Triage->>Triage_agent: DraftImplemented (comment.md, item.md, category, direction, itemKind, itemTitle)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds
  Triage->>Triage_agent: DraftRejection (comment.md, item.md, rejection.md, category, direction, itemKind, itemTitle)
  Triage_agent-->>Triage: comment.md, rejection.md, DraftRejection_rounds, outOfScopeFile
  Triage->>Triage_agent: DraftExplanation (comment.md, item.md, category, direction, itemKind, itemTitle)
  Triage_agent-->>Triage: comment.md, DraftExplanation_rounds
  Triage->>Triage_agent: DraftProgress (comment.md, item.md, category, direction, itemKind, itemTitle)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds
  Triage->>Triage_agent: Recommend (findings.md, item.md, recommendation.md, currentState, itemKind)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, targetState
  Triage->>Person: ConfirmMove: asks confirmMove
  Person-->>Triage: answers confirmMove
  Triage->>Person: Direct: asks direct
  Person-->>Triage: answers direct
  Triage->>Triage_agent: ApplyAgentReady (comment.md, category, itemKind, itemRef)
  Triage_agent-->>Triage: ApplyAgentReady_rounds, closed, commentUrl, labels
  Triage->>Triage_agent: ApplyHumanReady (comment.md, category, itemKind, itemRef)
  Triage_agent-->>Triage: ApplyHumanReady_rounds, closed, commentUrl, labels
  Triage->>Triage_agent: ApplyNeedsInfo (comment.md, category, itemKind, itemRef)
  Triage_agent-->>Triage: ApplyNeedsInfo_rounds, closed, commentUrl, labels
  Triage->>Triage_agent: Close (comment.md, rejection.md, category, itemKind, itemRef, outOfScopeFile)
  Triage_agent-->>Triage: Close_rounds, closed, commentUrl, labels, recordPath
  Triage->>Triage_agent: ApplyNeedsTriage (comment.md, category, itemKind, itemRef)
  Triage_agent-->>Triage: ApplyNeedsTriage_rounds, closed, commentUrl, labels
  Triage->>Triage_agent: Verify (findings.md, item.md, verification.md, direction, itemKind, itemRef)
  Triage_agent-->>Triage: verification.md, Verify_rounds, targetState, verdict
  Triage->>Person: ConfirmUnusual: asks confirmUnusual
  Person-->>Triage: answers confirmUnusual
  Triage->>Person: Settle: asks settle
  Person-->>Triage: answers settle
  Triage->>Triage_agent: Grill (findings.md, grillNotes.md, item.md, verification.md, direction, grillAnswers, grillQuestions, targetState)
  Triage_agent-->>Triage: grillNotes.md, Grill_rounds, grillQuestions
  Triage->>Person: Reply: asks reply
  Person-->>Triage: answers reply
  Note over Triage: again: Interpret —moveAsked→ Fetch
  Note over Triage: again: Pick —picked→ Fetch
  Note over Triage: again: ResolveConflict —resolved→ StateCheck
  Note over Triage: again: AskBrief —briefChosen→ ByOutcome
  Note over Triage: again: AskWhy —whyGiven→ ByOutcome
  Note over Triage: again: DraftBrief —drafted→ Acting
  Note over Triage: again: DraftHumanBrief —drafted→ Acting
  Note over Triage: again: DraftNotes —drafted→ Acting
  Note over Triage: again: DraftImplemented —drafted→ Acting
  Note over Triage: again: DraftRejection —drafted→ Acting
  Note over Triage: again: DraftExplanation —drafted→ Acting
  Note over Triage: again: DraftProgress —drafted→ Acting
  Note over Triage: again: DraftProgress —noProgress→ Acting
  Note over Triage: again: ConfirmMove —moveConfirmed→ ByState
  Note over Triage: again: Direct —keptInTriage→ Transition
  Note over Triage: again: Transition —usual→ ByOutcome
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —detailMissing→ Settle
  Note over Triage: again: ConfirmUnusual —insisted→ ByOutcome
  Note over Triage: again: ConfirmUnusual —reconsidered→ Direct
  Note over Triage: again: Settle —rejectionSettled→ Transition
  Note over Triage: again: Settle —deferralSettled→ Transition
  Note over Triage: again: Grill —shaped→ Transition
  Note over Triage: again: Grill —notNeeded→ Transition
  Note over Triage: again: Reply —replied→ Grill
  Note over Triage: again: Reply —grillSkipped→ Transition
  Note over Triage: again: Reply —redirected→ Settle
```

