# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (4185 lines) into 146 files (33527 lines). 99 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 178 pairs, 58 covering routes; 25 ms)
cases: ok (62 table leaves, 35977 cases, 67 from cases.json; 2653 ms)
  paths-needed: 31 crossings, 31 covered, 0 no path checks; keep 4 of 100 paths: draft-brief-failed, list-ready-check-failed, real-wontfix, recommend-closing-revised
  branches: 21 decision branches, 21 taken by a path
PASS       answer-questions-called-off (cancelled)
PASS       answer-questions-grilling-declined (readyForAgent)
PASS       answer-questions-round-answered-asked-again (readyForAgent)
PASS       answer-questions-round-answered (readyForAgent)
PASS       brief-due-brief-asked-ready-for-agent (readyForAgent)
PASS       cancelled (cancelled)
PASS       confirm-override-move-confirmed-sets-brief-asked-other-move-already-built-for-reporter (needsInfo)
PASS       confirm-override-move-turned-down-2 (cancelled)
PASS       confirm-override-move-turned-down (cancelled)
PASS       confirm-unusual-called-off (cancelled)
PASS       confirm-unusual-transition-refused-already-built (wontfix)
PASS       direct-called-off (cancelled)
PASS       direct-go-ahead-sets-2 (readyForAgent)
PASS       direct-verification-asked-sets-2 (readyForAgent)
PASS       direct-verification-asked (readyForAgent)
PASS       draft-brief-failed (stopped)
PASS       draft-brief-stopped (stopped)
PASS       draft-human-brief-failed (stopped)
PASS       draft-human-brief-revised (readyForHuman)
PASS       draft-human-brief-stopped (stopped)
PASS       draft-implemented-failed (stopped)
PASS       draft-implemented-stopped (stopped)
PASS       draft-notes-failed (stopped)
PASS       draft-notes-revised (needsInfo)
PASS       draft-notes-stopped (stopped)
PASS       draft-progress-failed (stopped)
PASS       draft-progress-no-progress (needsTriage)
PASS       draft-progress-revised (needsTriage)
PASS       draft-progress-stopped (stopped)
PASS       draft-rejection-failed (stopped)
PASS       draft-rejection-stopped (stopped)
PASS       gather-context-failed (stopped)
PASS       gather-context-stopped (stopped)
PASS       grill-failed (stopped)
PASS       grill-request-shaped (readyForAgent)
PASS       grill-revised (readyForAgent)
PASS       grill-stopped (stopped)
PASS       interpret-failed (stopped)
PASS       interpret-revised (nothingToTriage)
PASS       judge-need-failed (stopped)
PASS       judge-need-revised (readyForAgent)
PASS       judge-need-stopped (stopped)
PASS       label-conflict-conflicting-route-answered (wontfix)
PASS       list-ready-check-failed (stopped)
PASS       list-ready-failed (stopped)
PASS       list-ready-revised (listed)
PASS       listed (listed)
PASS       mark-needs-triage-failed (stopped)
PASS       mark-needs-triage-revised (wontfix)
PASS       mark-needs-triage-stopped (stopped)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       not-understood (notUnderstood)
PASS       nothing-to-triage (nothingToTriage)
PASS       pick-none-picked (cancelled)
PASS       pick-picked (wontfix)
PASS       post-brief-failed (stopped)
PASS       post-brief-stopped (stopped)
PASS       post-closing-failed (stopped)
PASS       post-closing-stopped (stopped)
PASS       post-human-brief-failed (stopped)
PASS       post-human-brief-stopped (stopped)
PASS       post-notes-failed (stopped)
PASS       post-notes-stopped (stopped)
PASS       post-progress-failed (stopped)
PASS       post-progress-stopped (stopped)
PASS       read-item-check-failed (stopped)
PASS       read-item-failed (stopped)
PASS       read-item-not-understood (notUnderstood)
PASS       read-item-revised (wontfix)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       recommend-closing-failed (stopped)
PASS       recommend-closing-revised (wontfix)
PASS       recommend-closing-stopped (stopped)
PASS       recommend-failed (stopped)
PASS       recommend-stopped (stopped)
PASS       record-rejection-failed (stopped)
PASS       record-rejection-revised (wontfix)
PASS       record-rejection-stopped (stopped)
PASS       route-answered-needs-triage (needsTriage)
PASS       route-answered (wontfix)
PASS       route-unlabeled-needs-triage (needsTriage)
PASS       settle-called-off (cancelled)
PASS       settle-grill-asked-sets-2 (readyForAgent)
PASS       settle-grill-asked (readyForAgent)
PASS       settle-outcome-settled-2 (wontfix)
PASS       settle-outcome-settled (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       show-attention-check-failed (stopped)
PASS       show-attention-failed (stopped)
PASS       stopped (stopped)
PASS       transition-unusual-by-outcome-already-built (wontfix)
PASS       transition-unusual-by-outcome-bug-rejected (wontfix)
PASS       transition-unusual-by-outcome-enhancement-rejected (wontfix)
PASS       verify-detail-missing (readyForAgent)
PASS       verify-failed (stopped)
PASS       verify-stopped (stopped)
PASS       wontfix (wontfix)
  unproved  Triage: 6 of 178 pair(s) no path's trace takes, each on a covering route: Opening/ResolveConflict:reask, Overview/Pick:reask, Override/ConfirmOverride:reask, Shape/Direct:reask, Shape/Settle:reask, Shape/ConfirmUnusual:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Triage/Drafting: dissolved into its parent: it shares 3 cell(s) inside while 11 cross it (a composite groups states that share cells)
EVENT   Triage/TellSetup: setupTold → the end setupNeeded: sent as setupNeeded
EVENT   Triage/Interpret: requestUnclear → the end notUnderstood: sent as notUnderstood
EVENT   Triage/ShowAttention: nothingFound → the end nothingToTriage: sent as nothingToTriage
EVENT   Triage/Pick: nonePicked → the end cancelled: sent as cancelled
EVENT   Triage/ListReady: readyListed → the end listed: sent as listed
EVENT   Triage/ReadItem: itemNotFound → the end notUnderstood: sent as notUnderstood
EVENT   Triage/ResolveConflict: calledOff → the end cancelled: sent as cancelled
EVENT   Triage/Direct: calledOff → the end cancelled: sent as cancelled
EVENT   Triage/Settle: calledOff → the end cancelled: sent as cancelled
EVENT   Triage/AnswerQuestions: calledOff → the end cancelled: sent as cancelled
EVENT   Triage/ConfirmUnusual: calledOff → the end cancelled: sent as cancelled
EVENT   Triage/ConfirmOverride: moveTurnedDown → the end cancelled: sent as cancelled
EVENT   Triage/PostBrief: agentReady → the end readyForAgent: sent as readyForAgent
EVENT   Triage/PostHumanBrief: humanReady → the end readyForHuman: sent as readyForHuman
EVENT   Triage/PostNotes: infoAsked → the end needsInfo: sent as needsInfo
EVENT   Triage/PostClosing: itemClosed → the end wontfix: sent as wontfix
EVENT   Triage/PostProgress: keptInTriage → the end needsTriage: sent as needsTriage
EVENT   Triage/ReportStopped: stopReported → the end stopped: sent as stopped
```

## Findings

None is open. The compiler dropped 17 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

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
| `nothing-to-triage` | `nothingToTriage` | the shortest route to the end `nothingToTriage` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `pick-picked` | `wontfix` | `Pick` sends `picked` back to `ReadItem` once |
| `settle-outcome-settled` | `readyForAgent` | `Settle` sends `outcomeSettled` back to `Transition` once |
| `grill-request-shaped` | `readyForAgent` | `Grill` sends `requestShaped` back to `Settle` once |
| `answer-questions-round-answered` | `readyForAgent` | `AnswerQuestions` sends `roundAnswered` back to `Grill` twice, the second round with the same answers |
| `answer-questions-grilling-declined` | `readyForAgent` | `AnswerQuestions` sends `grillingDeclined` back to `Settle` once |
| `mark-needs-triage-stopped` | `stopped` | `MarkNeedsTriageStopped` sends `markNeedsTriageStopped` back to `ReportStopped` once |
| `gather-context-stopped` | `stopped` | `GatherContextStopped` sends `gatherContextStopped` back to `ReportStopped` once |
| `recommend-stopped` | `stopped` | `RecommendStopped` sends `recommendStopped` back to `ReportStopped` once |
| `recommend-closing-stopped` | `stopped` | `RecommendClosingStopped` sends `recommendClosingStopped` back to `ReportStopped` once |
| `verify-stopped` | `stopped` | `VerifyStopped` sends `verifyStopped` back to `ReportStopped` once |
| `judge-need-stopped` | `stopped` | `JudgeNeedStopped` sends `judgeNeedStopped` back to `ReportStopped` once |
| `grill-stopped` | `stopped` | `GrillStopped` sends `grillStopped` back to `ReportStopped` once |
| `draft-brief-stopped` | `stopped` | `DraftBriefStopped` sends `draftBriefStopped` back to `ReportStopped` once |
| `draft-human-brief-stopped` | `stopped` | `DraftHumanBriefStopped` sends `draftHumanBriefStopped` back to `ReportStopped` once |
| `draft-notes-stopped` | `stopped` | `DraftNotesStopped` sends `draftNotesStopped` back to `ReportStopped` once |
| `draft-implemented-stopped` | `stopped` | `DraftImplementedStopped` sends `draftImplementedStopped` back to `ReportStopped` once |
| `record-rejection-stopped` | `stopped` | `RecordRejectionStopped` sends `recordRejectionStopped` back to `ReportStopped` once |
| `draft-rejection-stopped` | `stopped` | `DraftRejectionStopped` sends `draftRejectionStopped` back to `ReportStopped` once |
| `draft-progress-stopped` | `stopped` | `DraftProgressStopped` sends `draftProgressStopped` back to `ReportStopped` once |
| `post-brief-stopped` | `stopped` | `PostBriefStopped` sends `postBriefStopped` back to `ReportStopped` once |
| `post-human-brief-stopped` | `stopped` | `PostHumanBriefStopped` sends `postHumanBriefStopped` back to `ReportStopped` once |
| `post-notes-stopped` | `stopped` | `PostNotesStopped` sends `postNotesStopped` back to `ReportStopped` once |
| `post-closing-stopped` | `stopped` | `PostClosingStopped` sends `postClosingStopped` back to `ReportStopped` once |
| `post-progress-stopped` | `stopped` | `PostProgressStopped` sends `postProgressStopped` back to `ReportStopped` once |
| `interpret-revised` | `nothingToTriage` | the check sends a malformed answer back once: `Interpret`, `ShowAttention` |
| `list-ready-revised` | `listed` | the check sends a malformed answer back once: `ListReady` |
| `read-item-revised` | `wontfix` | the check sends a malformed answer back once: `ReadItem`, `GatherContext`, `Recommend`, `DraftImplemented`, `PostClosing` |
| `mark-needs-triage-revised` | `wontfix` | the check sends a malformed answer back once: `MarkNeedsTriage` |
| `recommend-closing-revised` | `wontfix` | the check sends a malformed answer back once: `RecommendClosing` |
| `judge-need-revised` | `readyForAgent` | the check sends a malformed answer back once: `JudgeNeed` |
| `grill-revised` | `readyForAgent` | the check sends a malformed answer back once: `Grill` |
| `draft-human-brief-revised` | `readyForHuman` | the check sends a malformed answer back once: `DraftHumanBrief`, `PostHumanBrief` |
| `draft-notes-revised` | `needsInfo` | the check sends a malformed answer back once: `DraftNotes`, `PostNotes` |
| `record-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `RecordRejection`, `DraftRejection` |
| `draft-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `DraftProgress`, `PostProgress` |
| `interpret-failed` | `stopped` | `Interpret` sends `failed` |
| `show-attention-check-failed` | `stopped` | `ShowAttention` sends `checkFailed` |
| `show-attention-failed` | `stopped` | `ShowAttention` sends `failed` |
| `pick-none-picked` | `cancelled` | `Pick` sends `cancelled` (`nonePicked`), declined |
| `list-ready-check-failed` | `stopped` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `stopped` | `ListReady` sends `failed` |
| `read-item-not-understood` | `notUnderstood` | `ReadItem` sends `notUnderstood` |
| `read-item-check-failed` | `stopped` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `stopped` | `ReadItem` sends `failed` |
| `route-answered` | `wontfix` | `Route` sends `answered` |
| `mark-needs-triage-failed` | `stopped` | `MarkNeedsTriage` sends `failed` |
| `gather-context-failed` | `stopped` | `GatherContext` sends `failed` |
| `recommend-failed` | `stopped` | `Recommend` sends `failed` |
| `recommend-closing-failed` | `stopped` | `RecommendClosing` sends `failed` |
| `direct-verification-asked` | `readyForAgent` | `Direct` sends `verificationAsked` |
| `direct-called-off` | `cancelled` | `Direct` sends `cancelled` (`calledOff`), declined |
| `verify-detail-missing` | `readyForAgent` | `Verify` sends `detailMissing` |
| `verify-failed` | `stopped` | `Verify` sends `failed` |
| `judge-need-failed` | `stopped` | `JudgeNeed` sends `failed` |
| `settle-grill-asked` | `readyForAgent` | `Settle` sends `grillAsked` |
| `settle-outcome-settled-2` | `wontfix` | `Settle` sends `outcomeSettled` |
| `settle-called-off` | `cancelled` | `Settle` sends `cancelled` (`calledOff`), declined |
| `grill-failed` | `stopped` | `Grill` sends `failed` |
| `answer-questions-called-off` | `cancelled` | `AnswerQuestions` sends `cancelled` (`calledOff`), declined |
| `confirm-unusual-called-off` | `cancelled` | `ConfirmUnusual` sends `cancelled` (`calledOff`), declined |
| `confirm-override-move-turned-down` | `cancelled` | `ConfirmOverride` sends `cancelled` (`moveTurnedDown`) |
| `confirm-override-move-turned-down-2` | `cancelled` | `ConfirmOverride` sends `cancelled` (`moveTurnedDown`), declined |
| `draft-brief-failed` | `stopped` | `DraftBrief` sends `failed` |
| `draft-human-brief-failed` | `stopped` | `DraftHumanBrief` sends `failed` |
| `draft-notes-failed` | `stopped` | `DraftNotes` sends `failed` |
| `draft-implemented-failed` | `stopped` | `DraftImplemented` sends `failed` |
| `record-rejection-failed` | `stopped` | `RecordRejection` sends `failed` |
| `draft-rejection-failed` | `stopped` | `DraftRejection` sends `failed` |
| `draft-progress-no-progress` | `needsTriage` | `DraftProgress` sends `noProgress` |
| `draft-progress-failed` | `stopped` | `DraftProgress` sends `failed` |
| `post-brief-failed` | `stopped` | `PostBrief` sends `failed` |
| `post-human-brief-failed` | `stopped` | `PostHumanBrief` sends `failed` |
| `post-notes-failed` | `stopped` | `PostNotes` sends `failed` |
| `post-closing-failed` | `stopped` | `PostClosing` sends `failed` |
| `post-progress-failed` | `stopped` | `PostProgress` sends `failed` |
| `direct-go-ahead-sets-2` | `readyForAgent` | `Direct` sets `direction` where not `has(answer.direction)` |
| `direct-verification-asked-sets-2` | `readyForAgent` | `Direct` sets `wontfixReason` where not `has(answer.wontfixReason)`, `direction` where not `has(answer.direction)` |
| `settle-grill-asked-sets-2` | `readyForAgent` | `Settle` sets `direction` where not `has(answer.direction)` |
| `label-conflict-conflicting-route-answered` | `wontfix` | `LabelConflict` sends `conflicting`, then `Route` sends `answered` |
| `transition-unusual-by-outcome-already-built` | `wontfix` | `Transition` sends `unusual`, then `ByOutcome` sends `alreadyBuilt` |
| `transition-unusual-by-outcome-enhancement-rejected` | `wontfix` | `Transition` sends `unusual`, then `ByOutcome` sends `enhancementRejected` |
| `transition-unusual-by-outcome-bug-rejected` | `wontfix` | `Transition` sends `unusual`, then `ByOutcome` sends `bugRejected` |
| `route-unlabeled-needs-triage` | `needsTriage` | `Route` sends `unlabeled`, then the end `needsTriage` |
| `route-answered-needs-triage` | `needsTriage` | `Route` sends `answered`, then the end `needsTriage` |
| `brief-due-brief-asked-ready-for-agent` | `readyForAgent` | `BriefDue` sends `briefAsked`, then the end `readyForAgent` |
| `confirm-unusual-transition-refused-already-built` | `wontfix` | `ConfirmUnusual` sends `transitionRefused` back to `Direct` twice, the second round with the same answers; there `ByOutcome` sends `alreadyBuilt` |
| `confirm-override-move-confirmed-sets-brief-asked-other-move-already-built-for-reporter` | `needsInfo` | `ConfirmOverride` sets `wontfixReason` where `vars.targetState == "wontfix"`, `direction` where `has(answer.direction)`, `briefWanted` where `has(answer.writeBrief)`; there `BriefDue` sends `briefAsked`; there `BriefDue` sends `otherMove`; there `ByOutcome` sends `alreadyBuilt`; there `ByOutcome` sends `forReporter` |
| `answer-questions-round-answered-asked-again` | `readyForAgent` | `AnswerQuestions` sends `roundAnswered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AnswerQuestions` (speculative) |

Notes:
- no writer of state before it is read
- no writer of states before it is read
- no writer of mode before it is read
- path confirm-unusual-transition-confirmed dropped: not realizable by the generated data (ByOutcome sends alreadyBuilt, not forAgent)
- path confirm-unusual-transition-refused-once dropped: not realizable by the generated data (ByOutcome sends alreadyBuilt, not forAgent)
- path verify-revised dropped: not realizable by the generated data (Verify sends revise, not claimFailed)
- path confirm-override-move-confirmed-sets dropped: not realizable by the generated data (BriefDue sends briefAsked, not briefSkipped)
- path confirm-override-move-confirmed-sets-2 dropped: not realizable by the generated data (ConfirmOverride sends reask, not moveConfirmed)
- path label-conflict-conflicting-route-unlabeled dropped: not realizable by the generated data (Route sends underWay, not unlabeled)
- path label-conflict-consistent-transition-unusual dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path route-answered-transition-unusual dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path transition-unusual-by-outcome-for-human dropped: not realizable by the generated data (ByOutcome sends alreadyBuilt, not forHuman)
- path transition-unusual-by-outcome-for-reporter dropped: not realizable by the generated data (ByOutcome sends alreadyBuilt, not forReporter)
- path transition-unusual-by-outcome-still-in-triage dropped: not realizable by the generated data (ByOutcome sends alreadyBuilt, not stillInTriage)
- path route-unlabeled-ready-for-human dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path route-unlabeled-needs-info dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path route-answered-ready-for-human dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path route-answered-needs-info dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path confirm-override-move-confirmed-sets-brief-asked dropped: not realizable by the generated data (BriefDue sends otherMove, not briefAsked)
- path confirm-override-move-confirmed-sets-brief-asked-other-move dropped: not realizable by the generated data (ByOutcome sends alreadyBuilt, not forReporter)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `overrideConfirm` | On a quick state override, does the agent wait for the maintainer's yes, or only announce what it does and act? | Wait for a yes. State the role changes, comment and close in one message, then act once the maintainer confirms. Do not re-argue the chosen state or grill. The text says 'Confirm what you're about to do (role changes, comment, close), then act'; a single yes is cheap, and comments and closures are visible to the reporter. | assume | ConfirmOverride: one form states the role changes, the comment, the close and the brief choice; its yes is the only one asked |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes. While the agent waits for the maintainer to pick an item, the maintainer may say stop, and the run ends. No item is in progress at that point, so nothing needs to be applied, posted or undone; the list shown is simply dropped. This is practice: the text's 'The maintainer can override at any time' is about state transitions. | fact | Pick: nonePicked leads to the end cancelled |
| `verifyScope` | Is the claim also verified when the maintainer directs the item to wontfix or leaves it in needs-triage? | No, go straight to the outcome, unless the maintainer asks for verification. Verification is there to support grilling and the brief ('Before any grilling, check that the claim holds up'; 'A confirmed verification makes a much stronger agent brief'), and neither follows wontfix or leaving the item in needs-triage. | assume | Direct: closingDirected and keepDirected skip Verify; verificationAsked goes to it |
| `whoGrills` | Who decides that a request needs grilling? | The triage agent judges whether the request needs fleshing out, as 'If the request needs fleshing out, call the Skill tool' is an instruction to it. The maintainer can override or decline, and takes part in the question rounds anyway, so no separate approval step is needed. | assume | JudgeNeed decides on Grill; AnswerQuestions.grillingDeclined and Settle.grillAsked let the maintainer override |
| `afterVerification` | What happens when the verification fails or lacks detail? | The maintainer settles the outcome. The agent reports what happened (failed or insufficient detail) and proposes needs-info when detail is missing. The text calls this 'a strong `needs-info` signal', not an automatic transition. | assume | Verify: claimFailed and detailMissing lead to Settle, whose default state is needs-info when detail is missing |
| `needsTriageFirst` | Does the agent set needs-triage on an unlabeled item (or a needs-info one the reporter answered) before evaluating it, without asking? | Yes. At the start of triaging the item, apply needs-triage to an unlabeled item, or move an answered needs-info item back to it, without asking. The text says 'an unlabeled issue normally goes to `needs-triage` first' and '`needs-info` returns to `needs-triage` once the reporter replies'. Merely listing items in the attention view changes no labels. | fact | Route: unlabeled and answered lead to MarkNeedsTriage; the Overview phase changes no label |

## Outside systems and their fakes

- tracker: The project issue tracker, holding issues and pull requests with their labels and comments. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The repository's checkout: code, glossary, ADRs, tracker config and the `.out-of-scope/` knowledge base. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.

## Departures (what the model cannot express)

- The maintainer can override at each question the triage asks and with a new request to move the item, not in the middle of an agent's step.: A run takes a person's word only where it waits for one. (source: "The maintainer can override at any time")
- The run does not wait for the reporter: it ends in needs-info, and a later run finds the reply and returns the item to needs-triage.: The source finds replies by querying the tracker on the maintainer's next request. (source: "`needs-info` returns to `needs-triage` once the reporter replies")

## Assumptions and ambiguities

- The maintainer answers the grilling's questions.: They are the only person in the session; the reporter is asked through needs-info. (source: "a round of questions at a time")
- The knowledge-base, glossary and ADR changes stay in the checkout, uncommitted.: The source asks to write them and names no commit. (source: "write to `.out-of-scope/`")
- The linked documents and the tracker config are paths in the checkout, given as parameters.: The source links them without their text. (source: "Reference docs")
- Usual transitions are those from needs-triage, those into it from unlabeled or needs-info, and keeping the state.: They are the only ones the source names. (source: "flag transitions that look unusual")
- A step that gives no result, the tracker or the checkout being out of reach included, ends the run stopped, with report.md telling the maintainer which step and why.: The source does not say what happens then, and the maintainer is waiting.

## Out of scope

- The skill's name, description and disable-model-invocation header.: It configures the source's own runtime. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemNamed`, `moveAsked`, `attentionAsked`, `readyAsked`, `requestUnclear` |
| `Triage/ShowAttention` | triager | normal | medium | `attentionFound`, `nothingFound` |
| `Triage/ListReady` | triager | small | low | `readyListed` |
| `Triage/ReadItem` | triager | normal | medium | `itemRead`, `itemNotFound` |
| `Triage/MarkNeedsTriage` | triager | small | low | `enteredTriage` |
| `Triage/GatherContext` | triager | normal | medium | `contextGathered`, `implementationFound` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/RecommendClosing` | triager | normal | medium | `closingRecommended` |
| `Triage/Verify` | triager | normal | medium | `claimConfirmed`, `claimFailed`, `detailMissing` |
| `Triage/JudgeNeed` | triager | normal | medium | `clearEnough`, `fleshingNeeded` |
| `Triage/Grill` | triager | normal | high | `questionsAsked`, `requestShaped` |
| `Triage/DraftBrief` | triager | normal | medium | `briefDrafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/DraftImplemented` | triager | normal | medium | `implementedDrafted` |
| `Triage/RecordRejection` | triager | normal | medium | `rejectionRecorded` |
| `Triage/DraftRejection` | triager | normal | medium | `rejectionDrafted` |
| `Triage/DraftProgress` | triager | small | low | `progressDrafted`, `noProgress` |
| `Triage/PostBrief` | triager | small | low | `agentReady` |
| `Triage/PostHumanBrief` | triager | small | low | `humanReady` |
| `Triage/PostNotes` | triager | small | low | `infoAsked` |
| `Triage/PostClosing` | triager | small | low | `itemClosed` |
| `Triage/PostProgress` | triager | small | low | `keptInTriage` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4185 lines of JSON; 1 process(es), 62 leaves (23 agent), 68 states with composites;
- library: 146 generated files, 33527 lines; 99 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (report.md, request, sentInterpret)
  Triage_agent-->>Triage: report.md, Interpret_rounds, mode, number, sentInterpret, sentListReady, sentReadItem2, targetState
  Note over Triage: Opening
  Triage->>Triage_agent: ReadItem (item.md, report.md, labelMapping, number, repo, sentReadItem, sentReadItem2, trackerConfig, trackerRepo)
  Triage_agent-->>Triage: item.md, report.md, ReadItem_rounds, categories, grillLog, itemKind, reporterReplied, sentInterpret, sentListReady, sentReadItem, sentReadItem2, states, title
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>Triage_agent: MarkNeedsTriage (itemKind, labelMapping, number, trackerRepo)
  Triage_agent-->>Triage: MarkNeedsTriage_rounds, appliedLabels, states
  Note over Triage: again: ReadItem —failed→ ReadItemStopped
  Note over Triage: again: ResolveConflict —conflictResolved→ Route
  Note over Triage: again: Route —answered→ MarkNeedsTriage
  Note over Triage: again: MarkNeedsTriage —failed→ MarkNeedsTriageStopped
  Note over Triage: Overview
  Triage->>Triage_agent: ShowAttention (labelMapping, repo, trackerConfig, trackerRepo)
  Triage_agent-->>Triage: ShowAttention_rounds, attention
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: again: ShowAttention —failed→ ShowAttentionStopped
  Triage->>Triage_agent: ListReady (report.md, labelMapping, repo, sentListReady, trackerConfig, trackerRepo)
  Triage_agent-->>Triage: report.md, ListReady_rounds, sentInterpret, sentListReady, sentReadItem2
  Note over Triage: Override
  Triage->>role_maintainer: ConfirmOverride: asks confirmOverride
  role_maintainer-->>Triage: answers confirmOverride
  Note over Triage: Evaluate
  Triage->>Triage_agent: GatherContext (context.md, item.md, repo, sentGatherContext)
  Triage_agent-->>Triage: context.md, GatherContext_rounds, sentGatherContext
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, itemKind, sentRecommend)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState, sentRecommend, sentRecommendClosing
  Triage->>Triage_agent: RecommendClosing (context.md, item.md, recommendation.md, itemKind, sentRecommendClosing)
  Triage_agent-->>Triage: recommendation.md, RecommendClosing_rounds, recommendedCategory, recommendedState, sentRecommend, sentRecommendClosing
  Note over Triage: again: GatherContext —failed→ GatherContextStopped
  Note over Triage: again: Recommend —failed→ RecommendStopped
  Note over Triage: again: RecommendClosing —failed→ RecommendClosingStopped
  Triage->>Triage_agent: PostBrief (comment.md, category, itemKind, labelMapping, number, trackerRepo)
  Triage_agent-->>Triage: PostBrief_rounds, appliedLabels, commentUrl
  Note over Triage: Shape
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, direction, itemKind, number, repo, sentVerify, trackerRepo)
  Triage_agent-->>Triage: verification.md, Verify_rounds, sentVerify, verification
  Triage->>Triage_agent: JudgeNeed (context.md, item.md, verification.md, direction, state)
  Triage_agent-->>Triage: JudgeNeed_rounds, grillNeed
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Triage->>Triage_agent: Grill (context.md, grill.md, item.md, verification.md, direction, grillLog, grillNeed, repo, sentGrill)
  Triage_agent-->>Triage: grill.md, Grill_rounds, grillQuestions, sentGrill
  Triage->>role_maintainer: AnswerQuestions: asks answerQuestions
  role_maintainer-->>Triage: answers answerQuestions
  Note over Triage: again: Direct —verificationAsked→ Verify
  Note over Triage: again: Direct —keepDirected→ Transition
  Note over Triage: again: Verify —detailMissing→ Settle
  Note over Triage: again: Verify —failed→ VerifyStopped
  Note over Triage: again: JudgeNeed —clearEnough→ Settle
  Note over Triage: again: JudgeNeed —failed→ JudgeNeedStopped
  Note over Triage: again: Settle —grillAsked→ Grill
  Note over Triage: again: Settle —outcomeSettled→ Transition
  Note over Triage: again: ConfirmUnusual —transitionRefused→ Direct
  Note over Triage: again: Grill —requestShaped→ Settle
  Note over Triage: again: Grill —failed→ GrillStopped
  Note over Triage: again: AnswerQuestions —roundAnswered→ Grill
  Note over Triage: again: AnswerQuestions —grillingDeclined→ Settle
  Triage->>Triage_agent: DraftBrief (comment.md, context.md, grill.md, item.md, verification.md, agentBriefGuide, category, direction, grillLog, itemKind, repo, sentDraftBrief)
  Triage_agent-->>Triage: comment.md, DraftBrief_rounds, sentDraftBrief, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grill.md, item.md, verification.md, agentBriefGuide, category, direction, grillLog, itemKind, repo, sentDraftHumanBrief)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, sentDraftBrief, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grill.md, item.md, verification.md, direction, grillLog, sentDraftNotes)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, sentDraftBrief, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: DraftImplemented (comment.md, context.md, item.md, direction, repo, sentDraftImplemented)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds, sentDraftBrief, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: RecordRejection (context.md, item.md, direction, number, outOfScopeGuide, repo)
  Triage_agent-->>Triage: RecordRejection_rounds, kbPath
  Triage->>Triage_agent: DraftRejection (comment.md, context.md, item.md, verification.md, category, direction, kbPath, sentDraftRejection, trackerRepo)
  Triage_agent-->>Triage: comment.md, DraftRejection_rounds, sentDraftBrief, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grill.md, item.md, verification.md, direction, grillLog, sentDraftProgress)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, sentDraftBrief, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: PostHumanBrief (comment.md, category, itemKind, labelMapping, number, trackerRepo)
  Triage_agent-->>Triage: PostHumanBrief_rounds, appliedLabels, commentUrl
  Triage->>Triage_agent: PostNotes (comment.md, category, itemKind, labelMapping, number, trackerRepo)
  Triage_agent-->>Triage: PostNotes_rounds, appliedLabels, commentUrl
  Triage->>Triage_agent: PostClosing (comment.md, category, itemKind, labelMapping, number, trackerRepo)
  Triage_agent-->>Triage: PostClosing_rounds, appliedLabels, commentUrl, trackerState
  Triage->>Triage_agent: PostProgress (comment.md, category, itemKind, labelMapping, number, trackerRepo)
  Triage_agent-->>Triage: PostProgress_rounds, appliedLabels, commentUrl
  Note over Triage: again: Interpret —moveAsked→ Opening
  Note over Triage: again: Interpret —failed→ InterpretStopped
  Note over Triage: again: Opening —enteredTriage→ Evaluate
  Note over Triage: again: Opening —markNeedsTriageStopped→ ReportStopped
  Note over Triage: again: Overview —picked→ Opening
  Note over Triage: again: Overview —showAttentionStopped→ ReportStopped
  Note over Triage: again: ListReady —failed→ ListReadyStopped
  Note over Triage: again: InterpretStopped —interpretStopped→ ReportStopped
  Note over Triage: again: Override —humanMove→ ByOutcome
  Note over Triage: again: Override —otherMove→ ByOutcome
  Note over Triage: again: Evaluate —closingRecommended→ Shape
  Note over Triage: again: Evaluate —gatherContextStopped→ ReportStopped
  Note over Triage: again: Evaluate —recommendStopped→ ReportStopped
  Note over Triage: again: Evaluate —recommendClosingStopped→ ReportStopped
  Note over Triage: again: ListReadyStopped —listReadyStopped→ ReportStopped
  Note over Triage: again: PostBrief —failed→ PostBriefStopped
  Note over Triage: again: Shape —usual→ ByOutcome
  Note over Triage: again: Shape —transitionConfirmed→ ByOutcome
  Note over Triage: again: Shape —verifyStopped→ ReportStopped
  Note over Triage: again: Shape —judgeNeedStopped→ ReportStopped
  Note over Triage: again: Shape —grillStopped→ ReportStopped
  Note over Triage: again: PostBriefStopped —postBriefStopped→ ReportStopped
  Note over Triage: again: DraftBrief —briefDrafted→ PostBrief
  Note over Triage: again: DraftBrief —failed→ DraftBriefStopped
  Note over Triage: again: DraftHumanBrief —failed→ DraftHumanBriefStopped
  Note over Triage: again: DraftNotes —failed→ DraftNotesStopped
  Note over Triage: again: DraftImplemented —failed→ DraftImplementedStopped
  Note over Triage: again: RecordRejection —rejectionRecorded→ DraftRejection
  Note over Triage: again: RecordRejection —failed→ RecordRejectionStopped
  Note over Triage: again: DraftRejection —rejectionDrafted→ PostClosing
  Note over Triage: again: DraftRejection —failed→ DraftRejectionStopped
  Note over Triage: again: DraftProgress —noProgress→ PostProgress
  Note over Triage: again: DraftProgress —failed→ DraftProgressStopped
  Note over Triage: again: DraftBriefStopped —draftBriefStopped→ ReportStopped
  Note over Triage: again: PostHumanBrief —failed→ PostHumanBriefStopped
  Note over Triage: again: DraftHumanBriefStopped —draftHumanBriefStopped→ ReportStopped
  Note over Triage: again: PostNotes —failed→ PostNotesStopped
  Note over Triage: again: DraftNotesStopped —draftNotesStopped→ ReportStopped
  Note over Triage: again: PostClosing —failed→ PostClosingStopped
  Note over Triage: again: DraftImplementedStopped —draftImplementedStopped→ ReportStopped
  Note over Triage: again: RecordRejectionStopped —recordRejectionStopped→ ReportStopped
  Note over Triage: again: DraftRejectionStopped —draftRejectionStopped→ ReportStopped
  Note over Triage: again: PostProgress —failed→ PostProgressStopped
  Note over Triage: again: DraftProgressStopped —draftProgressStopped→ ReportStopped
  Note over Triage: again: PostHumanBriefStopped —postHumanBriefStopped→ ReportStopped
  Note over Triage: again: PostNotesStopped —postNotesStopped→ ReportStopped
  Note over Triage: again: PostClosingStopped —postClosingStopped→ ReportStopped
  Note over Triage: again: PostProgressStopped —postProgressStopped→ ReportStopped
```

