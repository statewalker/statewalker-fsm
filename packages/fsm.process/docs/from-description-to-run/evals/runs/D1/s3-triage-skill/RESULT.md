# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (2693 lines) into 56 files (10491 lines). 14 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 148 pairs, 62 covering routes; 24 ms)
cases: ok (39 table leaves, 35120 cases, 29 from cases.json; 1606 ms)
  paths-needed: 26 crossings, 18 covered, 8 no path checks; keep 3 of 15 paths: needs-info, pick-picked, real-ready-for-agent
  NEEDED      Triage: var wontfixNote (Direct, Settle, ConfirmMove → DraftImplemented, DraftBugRejection, RecordRejection): no path checks it where it is used
  NEEDED      Triage: var direction (Direct → Verify): no path checks it where it is used
  NEEDED      Triage: var claimVerdict (Verify → Settle): no path checks it where it is used
  NEEDED      Triage: var grillingSuggested (Verify → Settle): no path checks it where it is used
  NEEDED      Triage: var grillQuestions (Grill → AnswerRound): no path checks it where it is used
  NEEDED      Triage: var grillAnswers (AnswerRound → Grill): no path checks it where it is used
  NEEDED      Triage: file verification.md (Verify → Settle, Grill, DraftBrief): no path checks it where it is used
  NEEDED      Triage: file grillNotes.md (Grill → Settle): no path checks it where it is used
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       listed (listed)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       not-understood (notUnderstood)
PASS       nothing-waiting (nothingWaiting)
PASS       pick-picked (wontfix)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       resolve-conflict-conflict-resolved (wontfix)
PASS       setup-needed (setupNeeded)
PASS       wontfix (wontfix)
  unproved  Triage: 105 of 148 pair(s) no path's trace takes, each on a covering route: ReadItem:revise, ReadItem:failed, ListAttention:revise, ListAttention:failed, AnswerQuery:revise, AnswerQuery:failed, ReadMove:revise, ReadMove:failed, Path:needsTriageDue, ResolveConflict:reask, Pick:cancelled, Pick:reask …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `ready-for-human` | `readyForHuman` | the shortest route to the end `readyForHuman` |
| `needs-info` | `needsInfo` | the shortest route to the end `needsInfo` |
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `listed` | `listed` | the shortest route to the end `listed` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `pick-picked` | `wontfix` | `Pick` sends `picked` back to `ReadItem` once |
| `resolve-conflict-conflict-resolved` | `wontfix` | `ResolveConflict` sends `conflictResolved` back to `Path` once |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `wontfixVerification` | When the maintainer directs `wontfix` on the recommendation, are verification and grilling skipped? | Yes, go straight to closing. Once the maintainer directs `wontfix`, skip verification and grilling and apply step 5, with the comment that fits the reason. The text sends an already-implemented request to "`wontfix` (step 5)", and verifying and grilling serve a brief or further work that a rejected item will not get. This is a reading of the text and normal practice, not an explicit rule. If the maintainer asks for a bug to be reproduced before deciding, do that first. | fact | Aim: closingAimed goes to Closing, past Verify and Grilling; to have a bug reproduced first, the maintainer directs another state, and may settle on wontfix in Settle. |
| `whoDecidesGrilling` | Who decides that the request needs grilling? | The maintainer, shown the verification result and the agent's suggestion. The process keeps the maintainer in charge of direction ("Wait for direction"), and grilling takes their time over several rounds of questions. | fact | Settle: grillingAsked, on the verification and grillingSuggested. |
| `unlabeledFirst` | Is `needs-triage` applied to an unlabeled item at the start of its triage, before the maintainer gives direction? | Yes. Apply `needs-triage` to an unlabeled item when its triage starts, so an interrupted session shows as "evaluation in progress". The text says "an unlabeled issue normally goes to `needs-triage` first; from there it moves to" the other states. This does not apply to a quick state override, where the maintainer's named state is applied directly. | fact | Path: needsTriageDue goes to MarkNeedsTriage; a direct move (ReadMove, ConfirmMove) never passes there. |
| `commentApproval` | Does the maintainer approve the drafted comment before it is posted? | No separate approval: post once the maintainer has settled the outcome. The text asks only to "Wait for direction" before acting and then to post. The exception is the quick state override, where the text requires "Confirm what you're about to do (role changes, comment, close), then act." | assume | Each draft step goes to its apply step with no form between; ConfirmMove comes before a direct move. |
| `unusualRefused` | When the maintainer does not confirm an unusual transition, where does the triage go? | Back to the maintainer's direction, for another state. Nothing from the unconfirmed transition is applied, and the maintainer may also choose to stop there. The point of "ask before proceeding" is to catch a mistaken direction, not to abandon the triage. | fact | ConfirmUnusual: unusualRefused goes to Direct; ConfirmSettled: back to Settle. The maintainer may stop at either. |

## Outside systems and their fakes

- tracker: The project issue tracker, holding issues, pull requests, labels and comments. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: code, glossary, ADRs, tracker config and .out-of-scope/. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.
- reference docs: The skill's reference documents, AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `docs`.

## Departures (what the model cannot express)

- The wait for the reporter's reply is not inside the run: it ends needsInfo, and a later run on the item resumes from the triage notes.: The reply comes on the tracker, with no one to answer a form; the source itself resumes in a new session. (source: "`needs-info` returns to `needs-triage` once the reporter replies")
- The maintainer overrides a state at the triage's questions or by a new request, not in the middle of an agent's work.: The model takes a person's word only at a form or at the start. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- One run triages one item.: The maintainer picks or names one; another item is another request. (source: "Let the maintainer pick")
- A direct move gets the comment its target state asks for, except ready-for-agent, where the maintainer is asked.: The confirmation names a comment and a close, and only the agent brief is asked about. (source: "Confirm what you're about to do (role changes, comment, close), then act")
- An unusual direct move is flagged in its confirmation, not asked twice.: The confirmation already asks before proceeding. (source: "flag transitions that look unusual and ask before proceeding")
- On a direct move, conflicting state roles are flagged in the move's confirmation.: The maintainer names the state that replaces them, and is asked before anything is changed. (source: "If state roles conflict, flag it and ask the maintainer before doing anything else")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemNamed`, `attentionAsked`, `queryAsked`, `moveAsked`, `notUnderstood` |
| `Triage/ListAttention` | triager | normal | medium | `attentionListed`, `nothingWaiting` |
| `Triage/AnswerQuery` | triager | small | low | `listed` |
| `Triage/ReadItem` | triager | normal | medium | `itemRead`, `rolesConflict` |
| `Triage/ReadMove` | triager | normal | medium | `moveRead` |
| `Triage/MarkNeedsTriage` | triager | small | low | `marked` |
| `Triage/Explore` | triager | normal | medium | `explored` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | big | high | `verified` |
| `Triage/Grill` | triager | normal | medium | `roundReady`, `requestShaped` |
| `Triage/DraftBrief` | triager | normal | medium | `drafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `drafted` |
| `Triage/DraftNotes` | triager | normal | medium | `drafted` |
| `Triage/DraftProgress` | triager | normal | medium | `drafted`, `noProgress` |
| `Triage/DraftImplemented` | triager | normal | medium | `drafted` |
| `Triage/DraftBugRejection` | triager | normal | medium | `drafted` |
| `Triage/RecordRejection` | triager | normal | medium | `rejectionRecorded` |
| `Triage/ApplyReadyForAgent` | triager | small | low | `readyForAgent` |
| `Triage/ApplyReadyForHuman` | triager | small | low | `readyForHuman` |
| `Triage/ApplyNeedsInfo` | triager | small | low | `needsInfo` |
| `Triage/ApplyNeedsTriage` | triager | small | low | `needsTriage` |
| `Triage/Close` | triager | small | low | `wontfix` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2693 lines of JSON; 1 process(es), 39 leaves (22 agent), 41 states with composites;
- library: 56 generated files, 10491 lines; 14 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: Interpret
  Triage_agent-->>Triage: Interpret_rounds, itemNumber, targetState
  Triage->>Triage_agent: ReadItem (item.md, itemNumber)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, conflictingRoles, currentState, hasPriorNotes, itemKind, reporter, reporterReplied
  Triage->>Triage_agent: ListAttention (attention.md)
  Triage_agent-->>Triage: attention.md, ListAttention_rounds
  Triage->>Triage_agent: AnswerQuery (matches.md)
  Triage_agent-->>Triage: matches.md, AnswerQuery_rounds
  Triage->>Triage_agent: ReadMove (item.md, itemNumber)
  Triage_agent-->>Triage: item.md, ReadMove_rounds, category, conflictingRoles, currentState, hasPriorNotes, itemKind, reporter, reporterReplied
  Triage->>Person: ResolveConflict: asks resolveConflict
  Person-->>Triage: answers resolveConflict
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Triage->>Person: ConfirmMove: asks confirmMove
  Person-->>Triage: answers confirmMove
  Triage->>Triage_agent: MarkNeedsTriage (itemKind, itemNumber)
  Triage_agent-->>Triage: MarkNeedsTriage_rounds, currentState, markedUrl
  Triage->>Triage_agent: Explore (findings.md, item.md)
  Triage_agent-->>Triage: findings.md, Explore_rounds, alreadyImplemented
  Triage->>Person: AskBrief: asks askBrief
  Person-->>Triage: answers askBrief
  Triage->>Triage_agent: Recommend (findings.md, item.md, recommendation.md, alreadyImplemented, hasPriorNotes)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState
  Triage->>Triage_agent: DraftBrief (comment.md, item.md, category, itemKind, itemNumber)
  Triage_agent-->>Triage: comment.md, DraftBrief_rounds
  Triage->>Triage_agent: ApplyReadyForAgent (comment.md, category, itemKind, itemNumber)
  Triage_agent-->>Triage: ApplyReadyForAgent_rounds, appliedLabels, closed, commentUrl
  Triage->>Triage_agent: DraftImplemented (comment.md, item.md, category, itemKind, itemNumber, wontfixNote)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds
  Triage->>Triage_agent: DraftBugRejection (comment.md, item.md, category, itemKind, itemNumber, wontfixNote)
  Triage_agent-->>Triage: comment.md, DraftBugRejection_rounds
  Triage->>Triage_agent: RecordRejection (comment.md, item.md, category, itemKind, itemNumber, wontfixNote)
  Triage_agent-->>Triage: comment.md, RecordRejection_rounds, outOfScopePath
  Triage->>Triage_agent: DraftHumanBrief (comment.md, item.md, category, itemKind, itemNumber)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, humanReason
  Triage->>Triage_agent: DraftNotes (comment.md, item.md, category, itemKind, itemNumber, reporter)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds
  Triage->>Triage_agent: DraftProgress (comment.md, item.md, category, itemKind, itemNumber)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds
  Triage->>Person: Direct: asks direct
  Person-->>Triage: answers direct
  Triage->>Triage_agent: Close (comment.md, category, itemKind, itemNumber)
  Triage_agent-->>Triage: Close_rounds, appliedLabels, closed, commentUrl
  Triage->>Triage_agent: ApplyReadyForHuman (comment.md, category, itemKind, itemNumber)
  Triage_agent-->>Triage: ApplyReadyForHuman_rounds, appliedLabels, closed, commentUrl
  Triage->>Triage_agent: ApplyNeedsInfo (comment.md, category, itemKind, itemNumber)
  Triage_agent-->>Triage: ApplyNeedsInfo_rounds, appliedLabels, closed, commentUrl
  Triage->>Triage_agent: ApplyNeedsTriage (comment.md, category, itemKind, itemNumber)
  Triage_agent-->>Triage: ApplyNeedsTriage_rounds, appliedLabels, closed, commentUrl
  Triage->>Person: ConfirmUnusual: asks confirmUnusual
  Person-->>Triage: answers confirmUnusual
  Triage->>Triage_agent: Verify (findings.md, item.md, verification.md, category, direction, itemKind)
  Triage_agent-->>Triage: verification.md, Verify_rounds, claimVerdict, grillingSuggested
  Triage->>Person: Settle: asks settle
  Person-->>Triage: answers settle
  Note over Triage: Grilling
  Triage->>Triage_agent: Grill (findings.md, grillNotes.md, item.md, verification.md, grillAnswers, grillQuestions)
  Triage_agent-->>Triage: grillNotes.md, Grill_rounds, grillQuestions
  Triage->>Person: AnswerRound: asks answerRound
  Person-->>Triage: answers answerRound
  Note over Triage: again: AnswerRound —roundAnswered→ Grill
  Triage->>Person: ConfirmSettled: asks confirmSettled
  Person-->>Triage: answers confirmSettled
  Note over Triage: again: ResolveConflict —conflictResolved→ Path
  Note over Triage: again: Pick —picked→ ReadItem
  Note over Triage: again: MarkNeedsTriage —marked→ Explore
  Note over Triage: again: Outcome —agentBriefDue→ DraftBrief
  Note over Triage: again: Outcome —closingDue→ Closing
  Note over Triage: again: DraftBrief —drafted→ ApplyReadyForAgent
  Note over Triage: again: DraftBugRejection —drafted→ Close
  Note over Triage: again: RecordRejection —rejectionRecorded→ Close
  Note over Triage: again: DraftProgress —noProgress→ ApplyNeedsTriage
  Note over Triage: again: ConfirmUnusual —unusualConfirmed→ Aim
  Note over Triage: again: ConfirmUnusual —unusualRefused→ Direct
  Note over Triage: again: Aim —closingAimed→ Closing
  Note over Triage: again: Grilling —requestShaped→ Settle
  Note over Triage: again: SettledTransition —usualTransition→ Outcome
  Note over Triage: again: ConfirmSettled —unusualConfirmed→ Outcome
  Note over Triage: again: ConfirmSettled —unusualRefused→ Settle
```

