# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (2244 lines) into 85 files (13928 lines). 44 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 131 pairs, 61 covering routes; 23 ms)
cases: ok (32 table leaves, 14446 cases, 61 from cases.json; 613 ms)
  paths-needed: 21 crossings, 21 covered, 0 no path checks; keep 5 of 45 paths: answer-round-answered, cancelled, pick-listed, real-settle-settled, record-rejection-revised
PASS       answer-round-answered-2 (needsTriage)
PASS       answer-round-answered (readyForAgent)
PASS       answer-round-cancelled (cancelled)
PASS       ask-brief-cancelled (cancelled)
PASS       by-outcome-closing-wontfix (wontfix)
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       confirm-override-cancelled (cancelled)
PASS       direct-cancelled (cancelled)
PASS       direct-directed-2 (needsTriage)
PASS       direct-directed (readyForAgent)
PASS       draft-brief-revised (readyForAgent)
PASS       draft-human-brief-revised (readyForHuman)
PASS       draft-notes-revised (needsInfo)
PASS       draft-progress-progress-drafted (needsTriage)
PASS       draft-progress-revised (needsTriage)
PASS       failed (failed)
PASS       grill-grilled-2 (needsTriage)
PASS       grill-grilled (readyForAgent)
PASS       grill-revised-2 (needsTriage)
PASS       grill-revised (readyForAgent)
PASS       interpret-revised (listed)
PASS       list-items-revised (listed)
PASS       listed (listed)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       not-matched (notMatched)
PASS       pick-listed (listed)
PASS       post-comment-revised (readyForHuman)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       record-rejection-revised (wontfix)
PASS       set-roles-revised (readyForAgent)
PASS       settle-cancelled (cancelled)
PASS       settle-settled-2 (needsTriage)
PASS       settle-settled (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       show-attention-revised (listed)
PASS       verify-insufficient-detail-2 (needsTriage)
PASS       verify-insufficient-detail (readyForAgent)
PASS       verify-not-confirmed-2 (needsTriage)
PASS       verify-not-confirmed (readyForAgent)
PASS       verify-revised-2 (needsTriage)
PASS       verify-revised (readyForAgent)
  unproved  Triage: 57 of 131 pair(s) no path's trace takes, each on a covering route: ReadItem:revise, ReadItem:failed, ShowAttention:failed, ListItems:failed, ResolveConflict:resolved, ResolveConflict:reask, Pick:picked, Pick:reask, ConfirmOverride:reask, IsUnlabeled:unlabeled, ReadItem:checkFailed, ShowAttention:checkFailed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/ShowAttention: nothingFound → the end listed: sent as listed
EVENT   Triage/Pick: nonePicked → the end listed: sent as listed
EVENT   Triage/ListItems: itemsListed → the end listed: sent as listed
EVENT   Triage/ByState: agentState → the end readyForAgent: sent as readyForAgent
EVENT   Triage/ByState: humanState → the end readyForHuman: sent as readyForHuman
EVENT   Triage/ByState: infoState → the end needsInfo: sent as needsInfo
EVENT   Triage/ByState: triageState → the end needsTriage: sent as needsTriage
EVENT   Triage/Close: closed → the end wontfix: sent as wontfix
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `ready-for-human` | `readyForHuman` | the shortest route to the end `readyForHuman` |
| `listed` | `listed` | the shortest route to the end `listed` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-matched` | `notMatched` | the shortest route to the end `notMatched` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `settle-settled` | `readyForAgent` | `Settle` sends `settled` back to `Transition` once |
| `grill-grilled` | `readyForAgent` | `Grill` sends `grilled` back to `Settle` twice, the second round with the same answers |
| `answer-round-answered` | `readyForAgent` | `AnswerRound` sends `answered` back to `Grill` twice, the second round with the same answers |
| `interpret-revised` | `listed` | `Interpret`'s check sends a malformed answer back once |
| `show-attention-revised` | `listed` | `ShowAttention`'s check sends a malformed answer back once |
| `list-items-revised` | `listed` | `ListItems`'s check sends a malformed answer back once |
| `verify-revised` | `readyForAgent` | `Verify`'s check sends a malformed answer back once |
| `grill-revised` | `readyForAgent` | `Grill`'s check sends a malformed answer back once |
| `draft-brief-revised` | `readyForAgent` | `DraftBrief`'s check sends a malformed answer back once |
| `draft-human-brief-revised` | `readyForHuman` | `DraftHumanBrief`'s check sends a malformed answer back once |
| `post-comment-revised` | `readyForHuman` | `PostComment`'s check sends a malformed answer back once |
| `set-roles-revised` | `readyForAgent` | `SetRoles`'s check sends a malformed answer back once |
| `pick-listed` | `listed` | `Pick` sends `listed` |
| `confirm-override-cancelled` | `cancelled` | `ConfirmOverride` sends `cancelled` |
| `ask-brief-cancelled` | `cancelled` | `AskBrief` sends `cancelled` |
| `direct-directed` | `readyForAgent` | `Direct` sends `directed` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled` |
| `verify-not-confirmed` | `readyForAgent` | `Verify` sends `notConfirmed` |
| `verify-insufficient-detail` | `readyForAgent` | `Verify` sends `insufficientDetail` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled` |
| `answer-round-cancelled` | `cancelled` | `AnswerRound` sends `cancelled` |
| `needs-info` | `needsInfo` | the shortest route to the end `needsInfo` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `settle-settled-2` | `needsTriage` | `Settle` sends `settled` back to `Transition` once |
| `grill-grilled-2` | `needsTriage` | `Grill` sends `grilled` back to `Settle` twice, the second round with the same answers |
| `answer-round-answered-2` | `needsTriage` | `AnswerRound` sends `answered` back to `Grill` twice, the second round with the same answers |
| `verify-revised-2` | `needsTriage` | `Verify`'s check sends a malformed answer back once |
| `grill-revised-2` | `needsTriage` | `Grill`'s check sends a malformed answer back once |
| `draft-notes-revised` | `needsInfo` | `DraftNotes`'s check sends a malformed answer back once |
| `record-rejection-revised` | `wontfix` | `RecordRejection`'s check sends a malformed answer back once |
| `draft-progress-revised` | `needsTriage` | `DraftProgress`'s check sends a malformed answer back once |
| `direct-directed-2` | `needsTriage` | `Direct` sends `directed` |
| `verify-not-confirmed-2` | `needsTriage` | `Verify` sends `notConfirmed` |
| `verify-insufficient-detail-2` | `needsTriage` | `Verify` sends `insufficientDetail` |
| `draft-progress-progress-drafted` | `needsTriage` | `DraftProgress` sends `progressDrafted` |
| `by-outcome-closing-wontfix` | `wontfix` | `ByOutcome` sends `closing`, then the end `wontfix` |

Notes:
- no writer of mode before it is read
- path pick-picked dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path resolve-conflict-resolved dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path read-item-revised dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path start-triage-revised dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path gather-revised dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path recommend-revised dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path wontfix dropped: not realizable by the generated data (ByState sends readyForAgent, not wontfixState)
- path pick-picked-2 dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path resolve-conflict-resolved-2 dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path confirm-unusual-proceed dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path confirm-unusual-reconsidered dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path read-item-revised-2 dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path start-triage-revised-2 dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path gather-revised-2 dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path recommend-revised-2 dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path draft-brief-revised-2 dropped: not realizable by the generated data (OverrideTarget sends agentTarget, not otherTarget)
- path draft-closing-revised dropped: not realizable by the generated data (OverrideTarget sends agentTarget, not otherTarget)
- path post-comment-revised-2 dropped: not realizable by the generated data (OverrideTarget sends agentTarget, not otherTarget)
- path close-revised dropped: not realizable by the generated data (ByState sends readyForAgent, not wontfixState)
- path confirm-unusual-cancelled dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path by-mode-triage-ready-for-human dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path by-mode-triage-wontfix dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path is-unlabeled-unlabeled-ready-for-human dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path is-unlabeled-unlabeled-needs-info dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path is-unlabeled-unlabeled-wontfix dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path transition-unusual-ready-for-agent dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path transition-unusual-ready-for-human dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path transition-unusual-wontfix dropped: not realizable by the generated data (Direct sends directed, not closeDirected)
- path by-outcome-to-agent-wontfix dropped: not realizable by the generated data (OverrideTarget sends agentTarget, not otherTarget)
- path by-outcome-to-human-wontfix dropped: not realizable by the generated data (ByState sends readyForHuman, not wontfixState)
- path by-outcome-closing-ready-for-human dropped: not realizable by the generated data (ByOutcome sends toHuman, not closing)
- path by-outcome-closing-needs-info dropped: not realizable by the generated data (ByOutcome sends toReporter, not closing)
- path by-outcome-closing-needs-triage dropped: not realizable by the generated data (ByOutcome sends stillTriage, not closing)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `unusual` | Which state transitions are unusual enough to flag and confirm? | Flag and confirm: leaving needs-info without a reporter reply (except to needs-triage), and leaving ready-for-agent, ready-for-human or wontfix. Do not flag an unlabeled item only because it skips needs-triage on the maintainer's direction. The text says to flag unusual transitions but does not list them; this list is practitioner judgement based on the stated normal flow. | assume | Transition's `unusual` branch and ConfirmUnusual; the flag in ConfirmOverride's message |
| `unlabeled` | Does an unlabeled item get the needs-triage role when its evaluation starts? | Yes: apply needs-triage when evaluation starts, then move to the settled state. The text says "an unlabeled issue normally goes to `needs-triage` first; from there it moves to ...", and needs-triage means "maintainer needs to evaluate". This is the normal path, not a bar: a maintainer's quick override may move an unlabeled item straight to the named state. | fact | IsUnlabeled and StartTriage, before Gather; the override path skips them |
| `wontfixVerify` | When the maintainer directs a wontfix after the recommendation, is the claim still verified? | No: apply the wontfix directly. The maintainer has seen the recommendation and gives the direction ("Wait for direction"; "The maintainer can override at any time"), so verifying a request that will not be actioned adds nothing, unless the maintainer asks for it. The wontfix comment, and the .out-of-scope/ entry for a rejected enhancement, still apply. | assume | Direct: closeDirected goes to Transition, checkAsked (verifyFirst) to Verify |
| `grillDecision` | Who decides that a request needs grilling? | The maintainer, on the verification report, with the agent saying whether it thinks grilling is needed and why. Grilling takes the maintainer's time in rounds of questions and the process runs at their direction, so the call should be theirs. | assume | Settle's step field; Verify's `Is grilling needed` section |
| `overrideConfirm` | On a quick override, does the agent wait for the maintainer's go-ahead? | Yes: show the role changes, comment and close, and wait for the go-ahead, with no grilling. I read "Confirm what you're about to do (role changes, comment, close), then act" this way because comments and closes are visible to reporters. | assume | ConfirmOverride |

## Outside systems and their fakes

- tracker: The project issue tracker, reached with the gh CLI from the repository. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's repository: code, glossary, ADRs, tracker config and the .out-of-scope/ knowledge base. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.
- reference-docs: The skill's reference docs, AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `docs`.

## Departures (what the model cannot express)

- The maintainer's override "at any time" is taken at each form and by a new request, not in the middle of an agent's work: A run hears the maintainer only where it asks. (source: "The maintainer can override at any time")
- The return of needs-info to needs-triage when the reporter replies is not awaited: the item shows in the attention list and a new run takes it up: The run ends at needs-info; the reply comes on the tracker, outside the run. (source: "`needs-info` returns to `needs-triage` once the reporter replies")

## Assumptions and ambiguities

- The maintainer answers the grilling questions: The source names no one else in the session. (source: "a round of questions at a time")
- A move to wontfix that gives no reason is taken as rejected: The confirmation shows it, and the maintainer can stop there. (source: "trust them and apply the role directly")
- Declining a question cancels the triage; declining the pick ends listed: The source names no end for stopping; the list was what was asked.

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemNamed`, `overrideAsked`, `attentionAsked`, `listAsked`, `mappingMissing`, `notMatched` |
| `Triage/ShowAttention` | triager | small | medium | `itemsFound`, `nothingFound` |
| `Triage/ListItems` | triager | small | low | `itemsListed` |
| `Triage/ReadItem` | triager | small | medium | `itemRead`, `conflicting` |
| `Triage/StartTriage` | triager | small | low | `triageStarted` |
| `Triage/Gather` | triager | normal | medium | `gathered` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | medium | `confirmed`, `notConfirmed`, `insufficientDetail` |
| `Triage/Grill` | triager | big | high | `roundAsked`, `grilled` |
| `Triage/DraftBrief` | triager | normal | medium | `briefDrafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/DraftClosing` | triager | normal | medium | `closingDrafted` |
| `Triage/RecordRejection` | triager | normal | medium | `recorded` |
| `Triage/DraftProgress` | triager | normal | medium | `progressDrafted`, `nothingToNote` |
| `Triage/PostComment` | triager | small | low | `posted` |
| `Triage/SetRoles` | triager | small | low | `rolesSet` |
| `Triage/Close` | triager | small | low | `closed` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2244 lines of JSON; 1 process(es), 32 leaves (18 agent), 33 states with composites;
- library: 85 generated files, 13928 lines; 44 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: Interpret (repo, request)
  Triage_agent-->>Triage: Interpret_rounds, itemNumber, labelMap, mode, notice, outcome, target
  Triage->>Triage_agent: ReadItem (item.md, itemNumber, labelMap, repo)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, conflict, currentState, itemKind, reporterReplied
  Triage->>Triage_agent: ShowAttention (attention.md, labelMap, repo)
  Triage_agent-->>Triage: attention.md, ShowAttention_rounds
  Triage->>Triage_agent: ListItems (listing.md, labelMap, repo, request)
  Triage_agent-->>Triage: listing.md, ListItems_rounds
  Triage->>Person: ResolveConflict: asks resolveConflict
  Person-->>Triage: answers resolveConflict
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Triage->>Person: ConfirmOverride: asks confirmOverride
  Person-->>Triage: answers confirmOverride
  Triage->>Triage_agent: StartTriage (itemKind, itemNumber, labelMap, repo)
  Triage_agent-->>Triage: StartTriage_rounds, currentState, startRecord
  Triage->>Triage_agent: Gather (context.md, item.md, repo)
  Triage_agent-->>Triage: context.md, Gather_rounds
  Triage->>Person: AskBrief: asks askBrief
  Person-->>Triage: answers askBrief
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, outcome
  Triage->>Triage_agent: SetRoles (item.md, category, itemKind, itemNumber, labelMap, outcome, repo)
  Triage_agent-->>Triage: SetRoles_rounds, appliedRoles
  Triage->>Triage_agent: DraftBrief (comment.md, item.md, category, direction, docs, itemKind, repo)
  Triage_agent-->>Triage: comment.md, DraftBrief_rounds
  Triage->>Triage_agent: DraftHumanBrief (comment.md, item.md, category, direction, docs, itemKind, repo)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds
  Triage->>Triage_agent: DraftNotes (comment.md, item.md, direction)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds
  Triage->>Triage_agent: DraftProgress (comment.md, item.md, direction)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds
  Triage->>Triage_agent: RecordRejection (item.md, direction, docs, itemNumber, repo)
  Triage_agent-->>Triage: RecordRejection_rounds, kbPath
  Triage->>Triage_agent: DraftClosing (comment.md, item.md, category, direction, kbPath, outcome, repo)
  Triage_agent-->>Triage: comment.md, DraftClosing_rounds
  Triage->>Person: Direct: asks direct
  Person-->>Triage: answers direct
  Triage->>Triage_agent: PostComment (comment.md, itemKind, itemNumber, repo)
  Triage_agent-->>Triage: PostComment_rounds, commentUrl
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, direction, itemKind, itemNumber, repo)
  Triage_agent-->>Triage: verification.md, Verify_rounds, outcome, verified
  Triage->>Triage_agent: Close (itemKind, itemNumber, repo)
  Triage_agent-->>Triage: Close_rounds, closeRecord
  Triage->>Person: Settle: asks settle
  Person-->>Triage: answers settle
  Triage->>Person: ConfirmUnusual: asks confirmUnusual
  Person-->>Triage: answers confirmUnusual
  Triage->>Triage_agent: Grill (context.md, established.md, item.md, direction, grillLog, repo)
  Triage_agent-->>Triage: established.md, Grill_rounds, grillQuestions
  Triage->>Person: AnswerRound: asks answerRound
  Person-->>Triage: answers answerRound
  Note over Triage: again: Interpret —overrideAsked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ ByMode
  Note over Triage: again: Pick —picked→ ReadItem
  Note over Triage: again: StartTriage —triageStarted→ Gather
  Note over Triage: again: AskBrief —briefWanted→ ByOutcome
  Note over Triage: again: DraftHumanBrief —humanBriefDrafted→ PostComment
  Note over Triage: again: DraftNotes —notesDrafted→ PostComment
  Note over Triage: again: DraftProgress —progressDrafted→ PostComment
  Note over Triage: again: DraftProgress —nothingToNote→ SetRoles
  Note over Triage: again: RecordRejection —recorded→ DraftClosing
  Note over Triage: again: DraftClosing —closingDrafted→ PostComment
  Note over Triage: again: Direct —directed→ Verify
  Note over Triage: again: PostComment —posted→ SetRoles
  Note over Triage: again: Verify —notConfirmed→ Settle
  Note over Triage: again: Verify —insufficientDetail→ Settle
  Note over Triage: again: Transition —usual→ ByOutcome
  Note over Triage: again: Settle —settled→ Transition
  Note over Triage: again: ConfirmUnusual —proceed→ ByOutcome
  Note over Triage: again: ConfirmUnusual —reconsidered→ Settle
  Note over Triage: again: Grill —grilled→ Settle
  Note over Triage: again: AnswerRound —answered→ Grill
```

