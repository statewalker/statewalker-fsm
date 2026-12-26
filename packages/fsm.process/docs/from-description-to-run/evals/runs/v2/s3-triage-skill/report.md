# Triage: report of the run

Verdict: verified

## Measures

- processes: 1
- states: 57
- rules: 139
- promptWords: 4445
- paths: 22

## Paths

All 22 paths were run.

| Path | End | Result |
| --- | --- | --- |
| paths/already-implemented.json | wontfixImplemented | passed |
| paths/attention-empty.json | attentionEmpty | passed |
| paths/attention-pick-confirmed-bug.json | readyForAgentWithBrief | passed |
| paths/earlier-rejection-accepted.json | readyForAgentWithBrief | passed |
| paths/grilled-more-wanted-picture-changed.json | readyForHuman | passed |
| paths/happy-grilled-two-rounds.json | readyForAgentWithBrief | passed |
| paths/insufficient-detail-needs-info.json | needsInfo | passed |
| paths/mapping-missing.json | mappingMissing | passed |
| paths/not-handled.json | notHandled | passed |
| paths/not-reproduced-stays-needs-triage.json | needsTriage | passed |
| paths/nothing-picked.json | nothingPicked | passed |
| paths/override-refused.json | moveRefused | passed |
| paths/override-without-brief.json | readyForAgentWithoutBrief | passed |
| paths/override-wontfix-asks-reason.json | wontfixRejectedBug | passed |
| paths/pr-failed-rejected-bug.json | wontfixRejectedBug | passed |
| paths/pr-not-covered.json | prNotCovered | passed |
| paths/pr-ready-for-human.json | readyForHuman | passed |
| paths/ready-list.json | readyShown | passed |
| paths/rejected-enhancement.json | wontfixRejectedEnhancement | passed |
| paths/resumed-back-to-needs-info.json | needsInfo | passed |
| paths/roles-not-changed.json | actionFailed | passed |
| paths/unusual-move-agreed.json | readyForAgentWithBrief | passed |

## Questions

### q1

- Question: When an item is sent to the reporter for information (needs-info) and comes back to needs-triage after a reply, how many times may this repeat for one item, and what happens at the limit?
- Status: answered
- Answer: No limit: it repeats as long as information is still missing. The maintainer can end it at any time.

### q2

- Question: How many rounds of grilling questions are allowed for one request, and what happens if it is still not in shape after the last round?
- Status: answered
- Answer: No limit: grill until the request is in shape. The maintainer takes part in every round and can stop at any time and choose the outcome.

### q3

- Question: A triage session may leave an item in needs-triage, so that it shows up again as needing attention. How many times may this happen to one item, and what happens at the limit?
- Status: answered
- Answer: No limit. Each session is started by the maintainer, who can choose another state whenever they want.

### q4

- Question: If verification fails (the bug cannot be reproduced, or the PR does not do what it claims), what happens next?
- Status: answered
- Answer: The agent reports it and the maintainer decides the outcome

### q5

- Question: If verification finds that there is not enough detail, what happens next?
- Status: answered
- Answer: The agent recommends needs-info and the maintainer decides

### q6

- Question: For an enhancement request with no code attached, is there anything to verify before grilling?
- Status: answered
- Answer: No: verification is skipped and triage goes on to grilling or the outcome. Whether the enhancement already exists is covered by the redundancy check while gathering context.

### q7

- Question: The maintainer gives direction before the claim is verified and grilled. If verification or grilling changes the picture, who settles the final outcome?
- Status: answered
- Answer: The agent asks the maintainer again when the picture has changed, and otherwise applies the earlier direction

### q8

- Question: When the agent finds that the requested behavior is already implemented, may it close the item as wontfix without the maintainer's agreement?
- Status: answered
- Answer: No: it reports the finding and closes only after the maintainer agrees

### q9

- Question: When a request resembles an earlier rejection, who decides what happens, and what happens to the earlier rejection record if the request is now accepted?
- Status: answered
- Answer: The maintainer decides; if accepted, the earlier record is removed or updated

### q10

- Question: After making its recommendation, how long does the agent wait for the maintainer's direction, and what happens to the item if none comes?
- Status: answered
- Answer: No time limit; nothing about the item changes until the maintainer answers

### q11

- Question: How long does an item wait in needs-info for the reporter, and what happens if the reporter never replies?
- Status: answered
- Answer: No time limit: it stays in needs-info until the reporter replies or the maintainer overrides

### q12

- Question: After the reporter replies to a needs-info item, who changes its role back to needs-triage, and when?
- Status: answered
- Answer: The agent, when the maintainer picks or names the item for triage

### q13

- Question: When is needs-triage applied to an unlabeled item, by whom, and when may it be skipped?
- Status: answered
- Answer: The agent applies it when it starts triaging the item; it is skipped only when the maintainer moves the item directly to another state

### q14

- Question: Who answers the grilling questions, and who decides that a request needs grilling and when it is finished?
- Status: answered
- Answer: The maintainer answers; the agent proposes grilling and when to stop, and the maintainer decides both

### q15

- Question: When earlier triage notes exist, at which step does the session continue, and what if the reporter answered only some of the questions or none?
- Status: answered
- Answer: After presenting the updated picture, the agent goes on to recommend and wait for direction; unanswered questions stay listed as open and the maintainer decides

### q16

- Question: If the label mapping is missing, does triage stop after telling the user to run `/setup-matt-pocock-skills`, or go on using the standard role names?
- Status: answered
- Answer: It stops

### q17

- Question: When the maintainer asks for an unusual state change, does the agent apply it directly or flag it and ask first? And which changes count as unusual?
- Status: answered
- Answer: Flag and ask first; unusual means any move not among the normal ones (unlabeled to needs-triage; needs-triage to needs-info, ready-for-agent, ready-for-human or wontfix; needs-info to needs-triage). On a quick override, the flag is part of the usual confirmation, so the maintainer is asked once, not twice.

### q18

- Question: After saying what it is about to do (on a quick override or an unusual change), must the agent wait for the maintainer's yes, and what happens on a no?
- Status: answered
- Answer: It waits for a yes; on a no, nothing is changed and the request ends

### q19

- Question: On a quick override, may an item become ready-for-agent without an agent brief, and if a brief is wanted, who writes it?
- Status: answered
- Answer: Yes, if the maintainer declines a brief; if wanted, the agent writes and posts it

### q20

- Question: When is the category (bug or enhancement) applied, and what happens if an item has both categories, or is moved by a quick override with none?
- Status: answered
- Answer: It is applied together with the state role; if there are both or none, the agent asks the maintainer which one

### q21

- Question: When a PR is marked ready-for-human, what must the comment on it say?
- Status: answered
- Answer: The same structure as an agent brief, noting why a human has to take it (ready to merge, plus any judgment or manual check left)

### q22

- Question: If the repo does not treat external PRs as a request surface, is a PR that the maintainer names explicitly still triaged?
- Status: answered
- Answer: No: the agent says PRs are not covered in this repo and stops

### q23

- Question: When the maintainer asks what is ready for agents to pick up, what should the answer show, and does the request end there?
- Status: answered
- Answer: The ready-for-agent items, oldest first, with a count and a one-line summary each; the request then ends

### q24

- Question: For the attention list: what happens when it is empty, when the maintainer picks nothing, and after a picked item is done?
- Status: answered
- Answer: Empty or nothing picked: the request ends; after an item is done it also ends, without showing the list again

### q25

- Question: When an outside action fails (querying, labeling, commenting or closing in the issue tracker, checking out a PR, or calling the grilling skills), what should happen?
- Status: answered
- Answer: The agent tells the maintainer what failed and what was already done, and stops

### q26

- Question: The rules for writing an agent brief (AGENT-BRIEF.md) and a rejection record (OUT-OF-SCOPE.md) are not included in the source. What must a brief and a record contain to be accepted?
- Status: answered
- Answer: Whatever those two files require: the agent follows them as they stand, and the process adds no further content rules

## Assumptions

- One request handles at most one item (the one named, or the one picked from the list), so no phase is repeated over a list of items.
- A request that is none of the kinds the source gives as examples (attention list, ready-for-agent list, look at an item, move an item) ends with the maintainer being told so; nothing is changed.
- On a quick override to wontfix, the reason (already implemented, rejected bug or rejected enhancement) is taken from the maintainer's request; if the request does not give it, the agent asks before the confirmation, because the closing comment depends on it.
- A request to look at or move an item that does not name exactly one item, or a move that does not name one of the five state roles, is treated as a request triage does not handle: the maintainer is told what is missing, nothing is changed and the request ends.
- An issue-tracker config that cannot be read, or a named item that is not found in the tracker, counts as a failed outside action: the maintainer is told and the request stops.
- Both lists hold only open items of the issue tracker, and oldest first means by the date the item was opened.
- An item counts as unlabeled when it carries none of the five state roles, even if it has a category or another label.
- An open item that fits more than one attention bucket because its state roles conflict is listed once, in the first bucket it fits; the conflict itself is settled in assess-item.
- A needs-info item without any triage notes is listed in the third bucket when its reporter has been active on it since it was opened.
- The limit to external PRs, and to repos that make PRs a request surface, applies to the ready-for-agent list as it does to the attention list.
- An empty ready-for-agent list is shown with a count of 0 and ends the request the same way as a list with items.
- The wait for the maintainer's pick has no time limit, as for the maintainer's direction; an answer that does not name exactly one item of the list counts as picking nothing.
- When state roles conflict, the maintainer names one of the roles the item carries; the agent then removes the others from the item before the triage goes on.
- A needs-info item counts as replied when its reporter has been active since the last triage notes, or, when it has no triage notes, since it was opened. Without a reply it stays in needs-info and is assessed all the same, because the maintainer named or picked it.
- An item already in needs-triage, ready-for-agent, ready-for-human or wontfix keeps that role while it is assessed.
- Codebase files or existing .out-of-scope/ records that cannot be read count as a failed outside action; a repo without an .out-of-scope/ folder simply has no earlier rejections.
- An answer to the recommendation is a direct move only when the maintainer asks for the state to be applied at once; naming or accepting a state otherwise is a direction, and the triage goes on with verification and grilling.
- A direction that names no state of its own takes the recommended state.
- The category is settled when the direction names one or expressly accepts the recommended one, or else when the item already carries exactly one; in every other case the maintainer is asked.
- Directing an item to the state it is already in is not a move, so it is not flagged as unusual.
- On a no to an unusual move, the role changes made when the triage started (needs-triage applied, conflicting roles removed) stay; only the flagged move is not made.
- The waits for the maintainer to settle a role conflict or a category, or to confirm an unusual move, have no time limit, as for the maintainer's direction.
- A PR is verified as a PR whatever its category: a PR that fixes a bug is checked out and its diff tested, and the bug is not reproduced separately.
- Commands that cannot be run at all, for a reason that has nothing to do with the report or the PR, count as a failed outside action; tests that run and fail are a verification result.
- After checking a PR the agent goes back to the checkout that was there before, so that later phases work on the project's own codebase.
- The verification report is told to the maintainer in the session; nothing is posted on the item in this phase.
- When the maintainer goes on after a failed or insufficient verification, the earlier direction stands unless they change it; a changed direction is checked for an unusual move when grill-request settles the outcome.
- The category settled in the earlier direction stands unless the maintainer names the other one with the outcome.
- When the maintainer chooses wontfix without saying why, it is a rejection of the item's category (rejected bug or rejected enhancement); already implemented applies only when the maintainer says so.
- An unusual move the maintainer already agreed to in assess-item is not flagged again when the same state is chosen here; choosing the state the item is already in is not a move.
- The waits for the maintainer's decision after verification and for the answer to a flagged unusual move have no time limit, as for the maintainer's direction.
- When the agent sees no need for grilling it says so and goes on without asking; the maintainer is asked only when grilling is proposed. A direction that itself asks for grilling counts as a need.
- The two skills are called once, before the first round, and hold for all rounds.
- Answers given together with a stop are still recorded, in the grilling decisions and in GLOSSARY.md and the ADRs, before the outcome is settled; questions left unanswered stay open.
- When the maintainer stops the grilling without naming an outcome, the agent asks for it.
- The picture has changed only when something new speaks against the directed state, the category or the reason for a wontfix. A confirmed claim does not change it, nor does a failed or insufficient verification after which the maintainer already chose to go on.
- An outcome the maintainer names when declining, stopping or finishing the grilling replaces the earlier direction.
- GLOSSARY.md or an ADR that cannot be read or written counts as a failed outside action; updates made in earlier rounds stay, also when the request then ends without a move.
- An unusual move the maintainer already agreed to in an earlier phase is not flagged again when the same state is settled here; settling on the state the item is already in is not a move.
- The waits for the maintainer in this phase (whether to grill, the answers of a round, whether the grilling is finished, the outcome, an unusual move) have no time limit, as for the maintainer's direction.
- The outcome is carried out in this order: .out-of-scope/ record of a rejection, comment, roles, close, then the change to an earlier record. So the comment can link to the record, and an item never shows ready-for-agent before its brief is posted.
- The settled outcome always carries the one category, because every earlier phase settles it with the maintainer; when the maintainer agreed that the behavior is already implemented, it is the category settled in assess-item. This phase asks the maintainer nothing.
- A brief is left out only when the maintainer declined it on a quick override; every other item that becomes ready-for-agent gets one.
- On needs-triage a comment is posted only when this session established something that is not on the item yet, by verification, grilling or answers taken up; on a direct move it is posted only if it was announced in the confirmation.
- When the item goes to needs-info with no open questions recorded, as on a direct move, the agent draws specific questions from the item's content and the maintainer's reason for the move.
- A request counts as accepted when it becomes ready-for-agent or ready-for-human; on needs-info, needs-triage, already implemented or a rejected bug, earlier rejection records stay unchanged.
- The earlier records to revise are those among the prior rejection matches and those the item's own comments link to; a direct move made without looking at the item first does not search .out-of-scope/ for others.
- Where OUT-OF-SCOPE.md does not say whether to remove or update the earlier record of a request that is now accepted, a record only about this request is removed and one that also covers other requests is updated.
- AGENT-BRIEF.md or OUT-OF-SCOPE.md that cannot be read when it is needed, or a record that cannot be written, updated or removed, counts as a failed outside action.
- After a failure nothing already done is undone; the maintainer is told what was done and what was not.
- A closed item that is moved out of wontfix is not reopened, because neither the source nor the confirmed actions name a reopening; the maintainer is told that it is still closed.
- On a direct move, settling conflicting state roles changes no label by itself: removing the roles that do not hold is one of the announced role changes and is made only after the maintainer's yes, so that a no changes nothing.
- On a direct move, the category is settled when the maintainer's request names one, or else when the item already carries exactly one; in every other case the maintainer is asked.
- The maintainer's request is read again in this phase for the category and the wontfix reason it may give; when the item comes from assess-item, the maintainer's answer that asked for the direct move is read instead.
- A wontfix reason of already implemented is complete only with where the behavior lives, because the closing comment must point there; it is taken from the maintainer's words or from the redundancy check of assess-item, and otherwise the maintainer is asked.
- A direct move asked for without looking at the item first runs no redundancy or prior-rejection check, because the maintainer is trusted and the role is applied directly.
- A direct move to the state the item is already in is not flagged as unusual, but it is announced and confirmed like any other.
- On a no, the role changes assess-item made before the maintainer asked for the direct move stay; this phase itself changes nothing.
- The waits for the maintainer to settle a role conflict or a category, to give a wontfix reason, to choose about a brief or to confirm the move have no time limit, as for the maintainer's direction.
- Default loop limit used: in each of the 30 agent steps, a result that does not pass the step's rules is sent back to the agent with the reason, at most 3 calls in all (the default loop limit); then the run ends on the engine's own event failed, which is no end of the process. The steps are CheckSetup, InterpretRequest, ResolveItem, QueryItems, ReadItem, EnterTriage, PresentUpdatedPicture, CheckCodebase, Recommend, ChooseCheck, ReproduceBug, CheckPullRequest, ProposeGrilling, StartGrilling, AskRound, RecordDecisions, CheckPicture, ReadItemToMove, CheckMove, AnnounceMove, ClassifyOutcome, WriteBrief, WriteTriageNotes, WriteProgressNote, WriteRejectionRecord, WriteWontfixComment, PostComment, ApplyRoles, CloseItem and ReviseEarlierRecord.
- Eight steps the design gives to the agent follow entirely from values already recorded, so their rule tables decide them without an agent call: ShowReadyItems, CheckDirection, RouteItem, ReportResult, CheckOutcome of verify-claim, CheckOutcome of grill-request, RouteOutcome and ReportOutcome.
- State names must be unique in one chart, so repeated names were changed: in verify-claim CheckOutcome is CheckChosenOutcome and ConfirmUnusualMove is ConfirmChosenMove; in grill-request CheckOutcome is CheckSettledOutcome and ConfirmUnusualMove is ConfirmSettledMove; in confirm-override ReadItem is ReadItemToMove, SettleRoleConflict is SettleMoveRoleConflict and SettleCategory is SettleMoveCategory.
- Only the phases show-items and grill-request are groups in the chart, because only their states share enough data; the states of the other five phases stand directly in the process, with the same transitions as the design.
- A maintainer who declines a form that the design gives no answer for is asked again, as nothing changes until the answer: settling a role conflict or a category, giving direction, deciding after verification, confirming that the grilling is finished, choosing the outcome and giving a wontfix reason.
- A declined form counts as the answer it comes closest to elsewhere: no item picked from the attention list, a no to an unusual or announced move, no grilling wanted, the grilling stopped without an outcome named, and no agent brief wanted.
- The maintainer answers through forms with fixed choices (decision, state, category, wontfix reason) and a free note; an answer that lacks what its choice needs, such as a direct move without a state, is asked again.
- The project's repository, the issue-tracker config, AGENT-BRIEF.md and OUT-OF-SCOPE.md are given as paths when the request starts; an empty label mapping counts as not provided.
- The skills grilling and domain-modeling are called in one step, which hands their instructions on as text, because each later agent step starts without the loaded skills.
- The changes made outside so far are recorded as the run goes on, so that a failure or a refused move can tell the maintainer what was already done.

## Untested

`proofResults.unshown` is empty. The run data (`unshown`) still lists these items as not shown by any path:

- `failed`: This is the engine's failure of a run (an agent state that cannot work or runs out of send-backs), not an outcome of the process. The route layer covers it and no path is written for it.
- `q3`: No limit on leaving an item in needs-triage: each session is a separate run and nothing counts them, so one run cannot show repetition or the lack of a limit.
- `q10`: No time limit on waiting for the maintainer: the direction form has no timer, and a scripted run cannot show that nothing ever expires.
- `q11`: No time limit in needs-info: the run ends once the item is needs-info, so no run waits for the reporter.
- `q26`: The content rules of a brief and a rejection record are in AGENT-BRIEF.md and OUT-OF-SCOPE.md, which the source does not include. A stand-in cannot show that an agent follows them.

Ends: every end of the process has a passing path. `failed`, the engine's own failure, has none.

Loops: only "rounds of grilling questions" is repeated by a path. The coverage data lists one path each for "questions to the reporter" (resumed-back-to-needs-info) and "evaluation left in needs-triage and taken up again" (not-reproduced-stays-needs-triage), but neither path records a repeat.

Owner answers: q3, q10, q11 and q26 are listed by the coverage data against paths, but for the reasons above those paths cannot show them.

How far the proof got: `libraryStage` is `pathsPassed`; send-backs used: design 0, writing 0, phases none (limit 3); joins made: 1. None of these limits stopped the proof of the items above; their reasons are the ones given.

The paths run on scripted stand-ins for the agent and the maintainer. They do not show how a real agent or a real issue tracker behaves.

`logs/check/summary.txt` says that 114 of 205 state-and-event pairs are taken by no path's trace, each lying on a covering route. The route check (`routes: ok`) and the table cases (`cases: ok`) passed.

States that no path enters: `SettleRoleConflict`, `SettleCategory`, `ConfirmChosenMove`, `ConfirmSettledMove`, `SettleMoveRoleConflict`.

State-and-event pairs that no path takes, leaving out `revise`, `reask` and `actionFailed`:

- `DecideGrilling`: grillingDeclined
- `AnswerRound`: grillingStopped
- `RecordDecisions`: stoppedWithOutcome, stoppedWithoutOutcome
- `CheckSettledOutcome`: moveUnusual
- `ConfirmSettledMove`: moveAgreed, moveRefused
- `RouteOutcome`: settledAfterStop
- `ReadItem`: rolesConflict
- `SettleRoleConflict`: conflictSettled
- `GiveDirection`: movedDirectly
- `CheckDirection`: categoryUnsettled
- `SettleCategory`: categorySettledMoveUnusual, categorySettled
- `ConfirmUnusualMove`: moveRefused
- `DecideNext`: goOn
- `CheckChosenOutcome`: moveUnusual
- `ConfirmChosenMove`: moveAgreed, moveRefused
- `GrillRequest`: settledAfterStop, moveRefused
- `ReadItemToMove`: rolesConflict
- `SettleMoveRoleConflict`: conflictSettled
- `CheckMove`: reasonMissing
- `SettleMoveCategory`: categorySettled

## Failing checks

none

## Note on the check log

`logs/check/summary.txt` also says `MAPPING.md: missing or empty`, and that MAPPING.md lacks the chart's state and event names and does not name the ends under Goals. `proofResults.failures` does not list this, so it is not counted as a failing check above. The `mapping.md` of this run maps the source's steps and was not checked against that rule.

## Sequence

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: CheckSetup (labelMapping, trackerConfigPath)
  Triage_agent-->>Triage: CheckSetup_rounds, doneSoFar, maintainerMessage, trackerConfig
  Triage->>Triage_agent: InterpretRequest (request)
  Triage_agent-->>Triage: InterpretRequest_rounds, itemNamed, maintainerMessage, requestKind, requestedState
  Triage->>Triage_agent: ResolveItem (itemNamed, requestKind, trackerConfig, trackerConfigPath)
  Triage_agent-->>Triage: ResolveItem_rounds, itemRef, itemType, maintainerMessage
  Note over Triage: ShowItems
  Triage->>Triage_agent: QueryItems (labelMapping, requestKind, trackerConfig, trackerConfigPath)
  Triage_agent-->>Triage: QueryItems_rounds, attentionItems, attentionRefs, maintainerMessage, readyItems
  Triage->>Person: PickItem: asks pick
  Person-->>Triage: answers pick
  Triage->>Triage_agent: ReadItem (item.md, doneSoFar, itemRef, labelMapping, trackerConfig)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, categoryRoles, heldState, itemTitle, itemType, itemWasClosed, maintainerMessage, priorNotes, reporterReplied, stateRoles
  Triage->>Triage_agent: ReadItemToMove (item.md, categoryRoles, doneSoFar, itemRef, itemTitle, itemType, itemWasClosed, labelMapping, stateRoles, trackerConfig)
  Triage_agent-->>Triage: item.md, ReadItemToMove_rounds, categoryRoles, currentState, itemTitle, itemType, itemWasClosed, maintainerMessage, stateRoles
  Triage->>Person: SettleRoleConflict: asks conflict
  Person-->>Triage: answers conflict
  Triage->>Triage_agent: EnterTriage (doneSoFar, heldState, itemRef, labelMapping, priorNotes, reporterReplied, stateRoles, trackerConfig)
  Triage_agent-->>Triage: EnterTriage_rounds, currentState, doneSoFar, maintainerMessage, stateRoles
  Triage->>Person: SettleMoveRoleConflict: asks moveConflict
  Person-->>Triage: answers moveConflict
  Triage->>Triage_agent: CheckMove (item.md, category, categoryRoles, currentState, directionNote, implementedAt, request, requestedState, wontfixReason)
  Triage_agent-->>Triage: CheckMove_rounds, category, implementedAt, moveIsUnusual, wontfixReason, wontfixReasonOpen
  Triage->>Triage_agent: PresentUpdatedPicture (item.md, priorNotes)
  Triage_agent-->>Triage: PresentUpdatedPicture_rounds, updatedPicture
  Triage->>Triage_agent: CheckCodebase (item.md, doneSoFar, repoPath, updatedPicture)
  Triage_agent-->>Triage: CheckCodebase_rounds, alreadyImplemented, codebaseSummary, implementedAt, lookedIn, maintainerMessage, priorRejections
  Triage->>Person: SettleMoveCategory: asks moveCategory
  Person-->>Triage: answers moveCategory
  Triage->>Person: GiveWontfixReason: asks reason
  Person-->>Triage: answers reason
  Triage->>Person: ChooseBrief: asks brief
  Person-->>Triage: answers brief
  Triage->>Triage_agent: AnnounceMove (item.md, briefWanted, category, categoryRoles, currentState, directionNote, implementedAt, itemRef, itemTitle, itemWasClosed, moveIsUnusual, requestedState, stateRoles, wontfixReason)
  Triage_agent-->>Triage: AnnounceMove_rounds, plannedActions
  Triage->>Triage_agent: Recommend (item.md, alreadyImplemented, categoryRoles, codebaseSummary, currentState, implementedAt, itemType, lookedIn, priorRejections, updatedPicture)
  Triage_agent-->>Triage: Recommend_rounds, recommendation, recommendedCategory, recommendedState
  Triage->>Person: ConfirmMove: asks move
  Person-->>Triage: answers move
  Triage->>Person: GiveDirection: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: ClassifyOutcome (item.md, briefWanted, category, grillingDecisions, plannedActions, priorRejections, settledState, updatedPicture, verificationReport, wontfixReason)
  Triage_agent-->>Triage: ClassifyOutcome_rounds, earlierRecords, outcomeKind, progressToPost
  Triage->>Triage_agent: WriteBrief (comment.md, item.md, agentBriefPath, category, codePath, codebaseSummary, directionNote, doneSoFar, grillingDecisions, itemRef, itemType, openQuestions, outcomeKind, request, updatedPicture, verificationReport, verificationResult)
  Triage_agent-->>Triage: comment.md, WriteBrief_rounds, maintainerMessage
  Triage->>Triage_agent: WriteTriageNotes (comment.md, item.md, directionNote, grillingDecisions, missingDetail, openQuestions, request, updatedPicture, verificationReport)
  Triage_agent-->>Triage: comment.md, WriteTriageNotes_rounds
  Triage->>Triage_agent: WriteRejectionRecord (item.md, directionNote, doneSoFar, grillingDecisions, itemRef, itemTitle, outOfScopePath, priorRejections, repoPath, request)
  Triage_agent-->>Triage: WriteRejectionRecord_rounds, doneSoFar, maintainerMessage, rejectionRecord
  Triage->>Triage_agent: WriteWontfixComment (comment.md, item.md, directionNote, grillingDecisions, implementedAt, outcomeKind, rejectionRecord, request, verificationReport)
  Triage_agent-->>Triage: comment.md, WriteWontfixComment_rounds
  Triage->>Triage_agent: WriteProgressNote (comment.md, item.md, directionNote, grillingDecisions, openQuestions, progressToPost, request, updatedPicture, verificationReport)
  Triage_agent-->>Triage: comment.md, WriteProgressNote_rounds
  Triage->>Triage_agent: ApplyRoles (category, categoryRoles, doneSoFar, earlierRecords, itemRef, labelMapping, outcomeKind, settledState, stateRoles, trackerConfig)
  Triage_agent-->>Triage: ApplyRoles_rounds, doneSoFar, finalCategory, finalState, maintainerMessage
  Triage->>Person: SettleCategory: asks category
  Person-->>Triage: answers category
  Triage->>Person: ConfirmUnusualMove: asks unusualMove
  Person-->>Triage: answers unusualMove
  Triage->>Triage_agent: PostComment (comment.md, doneSoFar, itemRef, trackerConfig)
  Triage_agent-->>Triage: PostComment_rounds, doneSoFar, maintainerMessage, postedComment
  Triage->>Triage_agent: CloseItem (doneSoFar, itemRef, itemWasClosed, trackerConfig)
  Triage_agent-->>Triage: CloseItem_rounds, itemClosed, maintainerMessage
  Triage->>Triage_agent: ReviseEarlierRecord (doneSoFar, earlierRecords, itemRef, itemTitle, outOfScopePath, repoPath, settledState)
  Triage_agent-->>Triage: ReviseEarlierRecord_rounds, maintainerMessage, revisedRecords
  Triage->>Triage_agent: ChooseCheck (item.md, directionNote, itemRef, itemType)
  Triage_agent-->>Triage: ChooseCheck_rounds, claimToCheck
  Note over Triage: GrillRequest
  Triage->>Triage_agent: ProposeGrilling (item.md, directedState, directionNote, missingDetail, updatedPicture, verificationReport, verificationResult)
  Triage_agent-->>Triage: ProposeGrilling_rounds, grillingDecisions, grillingHeld, grillingProposal, grillingStopped, openQuestions
  Triage->>Person: DecideGrilling: asks grilling
  Person-->>Triage: answers grilling
  Triage->>Triage_agent: CheckPicture (item.md, category, directedState, directionNote, grillingDecisions, openQuestions, updatedPicture, verificationReport, verificationResult, wontfixReason)
  Triage_agent-->>Triage: CheckPicture_rounds, recommendedOutcome, whatChanged
  Triage->>Triage_agent: StartGrilling (doneSoFar, itemRef, itemTitle)
  Triage_agent-->>Triage: StartGrilling_rounds, grillingGuide, maintainerMessage
  Triage->>Person: ChooseOutcome: asks outcome
  Person-->>Triage: answers outcome
  Triage->>Triage_agent: AskRound (item.md, directedState, directionNote, grillingDecisions, grillingGuide, openQuestions, repoPath, updatedPicture, verificationReport, whatIsMissing)
  Triage_agent-->>Triage: AskRound_rounds, roundQuestions
  Triage->>Person: ConfirmSettledMove: asks unusualSettlement
  Person-->>Triage: answers unusualSettlement
  Triage->>Person: AnswerRound: asks round
  Person-->>Triage: answers round
  Triage->>Triage_agent: RecordDecisions (item.md, directedState, directionNote, doneSoFar, grillingDecisions, grillingGuide, grillingStopped, openQuestions, outcomeNamed, repoPath, roundAnswers, roundQuestions)
  Triage_agent-->>Triage: RecordDecisions_rounds, decisionSummary, doneSoFar, filesUpdated, grillingDecisions, inShape, maintainerMessage, openQuestions
  Triage->>Person: ConfirmShape: asks shape
  Person-->>Triage: answers shape
  Note over Triage: again: DecideGrilling —grillingDeclined→ CheckPicture
  Note over Triage: again: ChooseOutcome —outcomeChosen→ CheckSettledOutcome
  Note over Triage: again: ConfirmSettledMove —moveAgreed→ RouteOutcome
  Note over Triage: again: AnswerRound —grillingStopped→ RecordDecisions
  Note over Triage: again: RecordDecisions —stoppedWithOutcome→ CheckSettledOutcome
  Note over Triage: again: RecordDecisions —stoppedWithoutOutcome→ ChooseOutcome
  Note over Triage: again: RecordDecisions —moreToAsk→ AskRound
  Note over Triage: again: ConfirmShape —shapeAgreed→ CheckPicture
  Note over Triage: again: ConfirmShape —moreWanted→ AskRound
  Triage->>Triage_agent: CheckPullRequest (item.md, claimToCheck, doneSoFar, itemRef, repoPath, trackerConfig)
  Triage_agent-->>Triage: CheckPullRequest_rounds, codePath, maintainerMessage, missingDetail, verificationReport, verificationResult
  Triage->>Triage_agent: ReproduceBug (item.md, claimToCheck, doneSoFar, itemRef, repoPath, trackerConfig)
  Triage_agent-->>Triage: ReproduceBug_rounds, codePath, maintainerMessage, missingDetail, verificationReport, verificationResult
  Triage->>Person: DecideNext: asks next
  Person-->>Triage: answers next
  Triage->>Person: ConfirmChosenMove: asks unusualChoice
  Person-->>Triage: answers unusualChoice
  Note over Triage: again: ShowItems —itemPicked→ ReadItem
  Note over Triage: again: SettleRoleConflict —conflictSettled→ EnterTriage
  Note over Triage: again: SettleMoveRoleConflict —conflictSettled→ CheckMove
  Note over Triage: again: PresentUpdatedPicture —pictureShown→ CheckCodebase
  Note over Triage: again: SettleMoveCategory —categorySettledReasonMissing→ GiveWontfixReason
  Note over Triage: again: SettleMoveCategory —categorySettledBriefOpen→ ChooseBrief
  Note over Triage: again: SettleMoveCategory —categorySettled→ AnnounceMove
  Note over Triage: again: GiveWontfixReason —reasonGiven→ AnnounceMove
  Note over Triage: again: ChooseBrief —briefChosen→ AnnounceMove
  Note over Triage: again: GiveDirection —directionGiven→ CheckDirection
  Note over Triage: again: GiveDirection —movedDirectly→ ReadItemToMove
  Note over Triage: again: WriteTriageNotes —notesWritten→ PostComment
  Note over Triage: again: WriteRejectionRecord —recordWritten→ WriteWontfixComment
  Note over Triage: again: WriteWontfixComment —closingCommentWritten→ PostComment
  Note over Triage: again: WriteProgressNote —progressWritten→ PostComment
  Note over Triage: again: SettleCategory —categorySettledMoveUnusual→ ConfirmUnusualMove
  Note over Triage: again: SettleCategory —categorySettled→ RouteItem
  Note over Triage: again: ConfirmUnusualMove —moveAgreed→ RouteItem
  Note over Triage: again: RouteItem —outcomeSettled→ ClassifyOutcome
  Note over Triage: again: PostComment —commentPosted→ ApplyRoles
  Note over Triage: again: CloseItem —itemClosed→ ReportOutcome
  Note over Triage: again: ReviseEarlierRecord —recordRevised→ ReportOutcome
  Note over Triage: again: GrillRequest —settledWithoutGrilling→ ClassifyOutcome
  Note over Triage: again: GrillRequest —settledInShape→ ClassifyOutcome
  Note over Triage: again: GrillRequest —settledAfterStop→ ClassifyOutcome
  Note over Triage: again: ReproduceBug —bugChecked→ ReportResult
  Note over Triage: again: ReportResult —claimConfirmed→ GrillRequest
  Note over Triage: again: ReportResult —detailInsufficient→ DecideNext
  Note over Triage: again: DecideNext —goOn→ GrillRequest
  Note over Triage: again: CheckChosenOutcome —outcomeSettled→ ClassifyOutcome
  Note over Triage: again: ConfirmChosenMove —moveAgreed→ ClassifyOutcome
```
