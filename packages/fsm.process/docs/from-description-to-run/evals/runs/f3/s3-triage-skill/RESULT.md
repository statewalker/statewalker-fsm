# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3062 lines) into 131 files (22976 lines). 92 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 140 pairs, 64 covering routes; 43 ms)
cases: ok (31 table leaves, 13081 cases, 71 from cases.json; 1690 ms)
  paths-needed: 26 crossings, 26 covered, 0 no path checks; keep 2 of 93 paths: answer-round-round-answered-asked-again, real-as-given
  branches: 14 decision branches, 14 taken by a path
PASS       answer-round-cancelled (cancelled)
PASS       answer-round-round-answered-asked-again (applied)
PASS       answer-round-round-answered (applied)
PASS       applied (applied)
PASS       apply-roles-check-failed (stopped)
PASS       apply-roles-failed (stopped)
PASS       apply-roles-tracker-down (stopped)
PASS       as-given (applied)
PASS       cancelled (cancelled)
PASS       check-transition-usual-move-choose-outcome-bug-rejected (applied)
PASS       check-transition-usual-move-choose-outcome-enhancement-rejected (applied)
PASS       close-item-check-failed (stopped)
PASS       close-item-failed (stopped)
PASS       close-item-tracker-down (stopped)
PASS       confirm-override-cancelled (cancelled)
PASS       confirm-transition-cancelled-2 (cancelled)
PASS       confirm-transition-cancelled (cancelled)
PASS       direct-cancelled (cancelled)
PASS       draft-agent-brief-check-failed (stopped)
PASS       draft-agent-brief-failed (stopped)
PASS       draft-agent-brief-reference-down (stopped)
PASS       draft-human-brief-check-failed (stopped)
PASS       draft-human-brief-failed (stopped)
PASS       draft-human-brief-human-brief-drafted (applied)
PASS       draft-human-brief-reference-down (stopped)
PASS       draft-human-brief-revised (applied)
PASS       draft-implemented-check-failed (stopped)
PASS       draft-implemented-failed (stopped)
PASS       draft-implemented-not-located (stopped)
PASS       draft-implemented-repository-down (stopped)
PASS       draft-notes-check-failed (stopped)
PASS       draft-notes-failed (stopped)
PASS       draft-notes-notes-drafted (applied)
PASS       draft-notes-revised (applied)
PASS       draft-progress-check-failed (stopped)
PASS       draft-progress-failed (stopped)
PASS       draft-progress-no-progress (applied)
PASS       draft-progress-progress-drafted (applied)
PASS       draft-progress-revised (applied)
PASS       draft-rejection-check-failed (stopped)
PASS       draft-rejection-failed (stopped)
PASS       draft-rejection-revised (applied)
PASS       enter-triage-check-failed (stopped)
PASS       enter-triage-failed (stopped)
PASS       enter-triage-tracker-down (stopped)
PASS       gather-check-failed (stopped)
PASS       gather-failed (stopped)
PASS       gather-repository-down (stopped)
PASS       grill-check-failed (stopped)
PASS       grill-failed (stopped)
PASS       grill-in-shape (applied)
PASS       grill-repository-down (stopped)
PASS       grill-revised (applied)
PASS       interpret-check-failed (stopped)
PASS       interpret-failed (stopped)
PASS       interpret-revised (nothingFound)
PASS       list-attention-check-failed (stopped)
PASS       list-attention-failed (stopped)
PASS       list-attention-tracker-down (stopped)
PASS       list-ready-check-failed (stopped)
PASS       list-ready-failed (stopped)
PASS       list-ready-nothing-found (nothingFound)
PASS       list-ready-revised (listed)
PASS       list-ready-tracker-down (stopped)
PASS       listed (listed)
PASS       nothing-found (nothingFound)
PASS       pick-cancelled (cancelled)
PASS       pick-picked (applied)
PASS       read-item-check-failed (stopped)
PASS       read-item-failed (stopped)
PASS       read-item-request-unresolved (requestUnresolved)
PASS       read-item-revised (applied)
PASS       recommend-check-failed (stopped)
PASS       recommend-failed (stopped)
PASS       record-rejection-check-failed (stopped)
PASS       record-rejection-failed (stopped)
PASS       record-rejection-reference-down (stopped)
PASS       record-rejection-repository-down (stopped)
PASS       record-rejection-revised (applied)
PASS       request-unresolved (requestUnresolved)
PASS       resolve-conflict-conflict-resolved (applied)
PASS       settle-cancelled (cancelled)
PASS       settle-settled (applied)
PASS       setup-needed (setupNeeded)
PASS       stopped (stopped)
PASS       verify-check-failed (stopped)
PASS       verify-failed (stopped)
PASS       verify-insufficient-detail (applied)
PASS       verify-not-confirmed (applied)
PASS       verify-repository-down (stopped)
PASS       verify-revised (applied)
PASS       verify-tracker-down (stopped)
  unproved  Triage: 6 of 140 pair(s) no path's trace takes, each on a covering route: ResolveConflict:reask, Pick:reask, ConfirmOverride:reask, Assess/Direct:reask, Shape/Settle:reask, ConfirmTransition:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Triage/TellSetup: setupTold → the end setupNeeded: sent as setupNeeded
EVENT   Triage/Interpret: unclear → the end requestUnresolved: sent as requestUnresolved
EVENT   Triage/ListAttention: nothingWaiting → the end nothingFound: sent as nothingFound
EVENT   Triage/ListReady: readyListed → the end listed: sent as listed
EVENT   Triage/ListReady: noneReady → the end nothingFound: sent as nothingFound
EVENT   Triage/ReadItem: itemNotFound → the end requestUnresolved: sent as requestUnresolved
EVENT   Triage/ApplyRoles: rolesApplied → the end applied: sent as applied
EVENT   Triage/CloseItem: itemClosed → the end applied: sent as applied
EVENT   Triage/TellFailure: failureTold → the end stopped: sent as stopped
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `applied` | `applied` | the shortest route to the end `applied` |
| `listed` | `listed` | the shortest route to the end `listed` |
| `nothing-found` | `nothingFound` | the shortest route to the end `nothingFound` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `request-unresolved` | `requestUnresolved` | the shortest route to the end `requestUnresolved` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `pick-picked` | `applied` | `Pick` sends `picked` back to `ReadItem` once |
| `resolve-conflict-conflict-resolved` | `applied` | `ResolveConflict` sends `conflictResolved` back to `ByRequest` once |
| `enter-triage-tracker-down` | `stopped` | `EnterTriage` sends `trackerDown` back to `TellFailure` once |
| `enter-triage-check-failed` | `stopped` | `EnterTriage` sends `checkFailed` back to `TellFailure` once |
| `enter-triage-failed` | `stopped` | `EnterTriage` sends `failed` back to `TellFailure` once |
| `gather-repository-down` | `stopped` | `Gather` sends `repositoryDown` back to `TellFailure` once |
| `gather-check-failed` | `stopped` | `Gather` sends `checkFailed` back to `TellFailure` once |
| `gather-failed` | `stopped` | `Gather` sends `failed` back to `TellFailure` once |
| `recommend-check-failed` | `stopped` | `Recommend` sends `checkFailed` back to `TellFailure` once |
| `recommend-failed` | `stopped` | `Recommend` sends `failed` back to `TellFailure` once |
| `verify-tracker-down` | `stopped` | `Verify` sends `trackerDown` back to `TellFailure` once |
| `verify-repository-down` | `stopped` | `Verify` sends `repositoryDown` back to `TellFailure` once |
| `verify-check-failed` | `stopped` | `Verify` sends `checkFailed` back to `TellFailure` once |
| `verify-failed` | `stopped` | `Verify` sends `failed` back to `TellFailure` once |
| `settle-settled` | `applied` | `Settle` sends `settled` back to `CheckTransition` once |
| `grill-in-shape` | `applied` | `Grill` sends `inShape` back to `Settle` twice, the second round with the same answers |
| `grill-repository-down` | `stopped` | `Grill` sends `repositoryDown` back to `TellFailure` once |
| `grill-check-failed` | `stopped` | `Grill` sends `checkFailed` back to `TellFailure` once |
| `grill-failed` | `stopped` | `Grill` sends `failed` back to `TellFailure` once |
| `answer-round-round-answered` | `applied` | `AnswerRound` sends `roundAnswered` back to `Grill` twice, the second round with the same answers |
| `draft-agent-brief-reference-down` | `stopped` | `DraftAgentBrief` sends `referenceDown` back to `TellFailure` once |
| `draft-agent-brief-check-failed` | `stopped` | `DraftAgentBrief` sends `checkFailed` back to `TellFailure` once |
| `draft-agent-brief-failed` | `stopped` | `DraftAgentBrief` sends `failed` back to `TellFailure` once |
| `draft-human-brief-human-brief-drafted` | `applied` | `DraftHumanBrief` sends `humanBriefDrafted` back to `ApplyRoles` once |
| `draft-human-brief-reference-down` | `stopped` | `DraftHumanBrief` sends `referenceDown` back to `TellFailure` once |
| `draft-human-brief-check-failed` | `stopped` | `DraftHumanBrief` sends `checkFailed` back to `TellFailure` once |
| `draft-human-brief-failed` | `stopped` | `DraftHumanBrief` sends `failed` back to `TellFailure` once |
| `draft-notes-notes-drafted` | `applied` | `DraftNotes` sends `notesDrafted` back to `ApplyRoles` once |
| `draft-notes-check-failed` | `stopped` | `DraftNotes` sends `checkFailed` back to `TellFailure` once |
| `draft-notes-failed` | `stopped` | `DraftNotes` sends `failed` back to `TellFailure` once |
| `draft-progress-progress-drafted` | `applied` | `DraftProgress` sends `progressDrafted` back to `ApplyRoles` once |
| `draft-progress-no-progress` | `applied` | `DraftProgress` sends `noProgress` back to `ApplyRoles` once |
| `draft-progress-check-failed` | `stopped` | `DraftProgress` sends `checkFailed` back to `TellFailure` once |
| `draft-progress-failed` | `stopped` | `DraftProgress` sends `failed` back to `TellFailure` once |
| `draft-implemented-not-located` | `stopped` | `DraftImplemented` sends `notLocated` back to `TellFailure` once |
| `draft-implemented-repository-down` | `stopped` | `DraftImplemented` sends `repositoryDown` back to `TellFailure` once |
| `draft-implemented-check-failed` | `stopped` | `DraftImplemented` sends `checkFailed` back to `TellFailure` once |
| `draft-implemented-failed` | `stopped` | `DraftImplemented` sends `failed` back to `TellFailure` once |
| `draft-rejection-check-failed` | `stopped` | `DraftRejection` sends `checkFailed` back to `TellFailure` once |
| `draft-rejection-failed` | `stopped` | `DraftRejection` sends `failed` back to `TellFailure` once |
| `record-rejection-repository-down` | `stopped` | `RecordRejection` sends `repositoryDown` back to `TellFailure` once |
| `record-rejection-reference-down` | `stopped` | `RecordRejection` sends `referenceDown` back to `TellFailure` once |
| `record-rejection-check-failed` | `stopped` | `RecordRejection` sends `checkFailed` back to `TellFailure` once |
| `record-rejection-failed` | `stopped` | `RecordRejection` sends `failed` back to `TellFailure` once |
| `apply-roles-tracker-down` | `stopped` | `ApplyRoles` sends `trackerDown` back to `TellFailure` once |
| `apply-roles-check-failed` | `stopped` | `ApplyRoles` sends `checkFailed` back to `TellFailure` once |
| `apply-roles-failed` | `stopped` | `ApplyRoles` sends `failed` back to `TellFailure` once |
| `close-item-tracker-down` | `stopped` | `CloseItem` sends `trackerDown` back to `TellFailure` once |
| `close-item-check-failed` | `stopped` | `CloseItem` sends `checkFailed` back to `TellFailure` once |
| `close-item-failed` | `stopped` | `CloseItem` sends `failed` back to `TellFailure` once |
| `interpret-revised` | `nothingFound` | the check sends a malformed answer back once: `Interpret`, `ListAttention` |
| `list-ready-revised` | `listed` | the check sends a malformed answer back once: `ListReady` |
| `read-item-revised` | `applied` | the check sends a malformed answer back once: `ReadItem`, `EnterTriage`, `Gather`, `Recommend`, `DraftImplemented`, `CloseItem` |
| `verify-revised` | `applied` | the check sends a malformed answer back once: `Verify`, `DraftAgentBrief`, `ApplyRoles` |
| `grill-revised` | `applied` | the check sends a malformed answer back once: `Grill` |
| `draft-human-brief-revised` | `applied` | the check sends a malformed answer back once: `DraftHumanBrief` |
| `draft-notes-revised` | `applied` | the check sends a malformed answer back once: `DraftNotes` |
| `draft-progress-revised` | `applied` | the check sends a malformed answer back once: `DraftProgress` |
| `draft-rejection-revised` | `applied` | the check sends a malformed answer back once: `DraftRejection` |
| `record-rejection-revised` | `applied` | the check sends a malformed answer back once: `RecordRejection` |
| `interpret-check-failed` | `stopped` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `stopped` | `Interpret` sends `failed` |
| `list-attention-tracker-down` | `stopped` | `ListAttention` sends `trackerDown` |
| `list-attention-check-failed` | `stopped` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `stopped` | `ListAttention` sends `failed` |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled`, declined |
| `list-ready-nothing-found` | `nothingFound` | `ListReady` sends `nothingFound` |
| `list-ready-tracker-down` | `stopped` | `ListReady` sends `trackerDown` |
| `list-ready-check-failed` | `stopped` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `stopped` | `ListReady` sends `failed` |
| `read-item-request-unresolved` | `requestUnresolved` | `ReadItem` sends `requestUnresolved` |
| `read-item-check-failed` | `stopped` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `stopped` | `ReadItem` sends `failed` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `verify-not-confirmed` | `applied` | `Verify` sends `notConfirmed` |
| `verify-insufficient-detail` | `applied` | `Verify` sends `insufficientDetail` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `answer-round-cancelled` | `cancelled` | `AnswerRound` sends `cancelled`, declined |
| `confirm-transition-cancelled` | `cancelled` | `ConfirmTransition` sends `cancelled` |
| `confirm-transition-cancelled-2` | `cancelled` | `ConfirmTransition` sends `cancelled`, declined |
| `confirm-override-cancelled` | `cancelled` | `ConfirmOverride` sends `cancelled`, declined |
| `check-transition-usual-move-choose-outcome-bug-rejected` | `applied` | `CheckTransition` sends `usualMove`, then `ChooseOutcome` sends `bugRejected` |
| `check-transition-usual-move-choose-outcome-enhancement-rejected` | `applied` | `CheckTransition` sends `usualMove`, then `ChooseOutcome` sends `enhancementRejected` |
| `as-given` | `applied` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `answer-round-round-answered-asked-again` | `applied` | `AnswerRound` sends `roundAnswered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AnswerRound` (speculative) |

Notes:
- no writer of mode before it is read
- no writer of state before it is read
- path check-transition-usual-move-arm-1 dropped: not realizable by the generated data (Direct sends directed, not wontfixDirected)
- path check-transition-usual-move-arm-3 dropped: not realizable by the generated data (EnterTriage sends revise, not evaluationOpened)
- path by-request-evaluation-due-check-transition-unusual-move dropped: not realizable by the generated data (EnterTriage sends revise, not evaluationOpened)
- path check-transition-unusual-move-choose-outcome-for-human dropped: not realizable by the generated data (ChooseOutcome sends forAgent, not forHuman)
- path check-transition-unusual-move-choose-outcome-info-missing dropped: not realizable by the generated data (ChooseOutcome sends forAgent, not infoMissing)
- path check-transition-unusual-move-choose-outcome-still-evaluating dropped: not realizable by the generated data (ChooseOutcome sends forAgent, not stillEvaluating)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `wontfix-verification` | When the maintainer directs wontfix after the recommendation, is the claim still verified first? | No: go straight to the comment and the close. An already-implemented item still points to where the change lives, as found in Gather. The maintainer's direction settles the outcome, and verification serves grilling and briefs, which a wontfix does not need. | assume | Direct.wontfixDirected goes to CheckTransition, past Verify; DraftImplemented points to the location Gather found |
| `agent-failure:Triage.steps[Interpret,ListAttention,ListReady,ReadItem,EnterTriage,Gather,Recommend,Verify,Grill,DraftAgentBrief,DraftHumanBrief,DraftNotes,DraftProgress,DraftImplemented,DraftRejection,RecordRejection,ApplyRoles,CloseItem].next.failed` | when an agent step of Triage fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Interpret; ListAttention (after acting on issue tracker); ListReady (after acting on issue tracker); ReadItem (after acting on issue tracker); EnterTriage (after acting on issue tracker); Gather (after acting on repository); … | Ending the run as failed is right for each, provided the maintainer is told which step failed and what had already been done (labels applied, comments posted, files written, grilling decisions and any drafted text). Nothing is rolled back and no later outward action is taken: for example, do not close an item if recording the rejection or posting its comment failed. A claim that does not reproduce, or has insufficient detail, is a valid Verify result, not an agent failure. This is practice, not text. | assume | every agent step routes failed and checkFailed to TellFailure, which writes failure.md from stage, problem, done and the drafts, then the end stopped; Verify keeps notConfirmed and insufficientDetail as results |
| `who-calls-grilling` | Who decides that a request needs fleshing out? | The maintainer, shown the verification. The triager may recommend grilling, but the maintainer directs the work and is the one whose time the grilling takes. | assume | Settle.grillingAsked, shown verification.md, where Verify may recommend grilling |
| `system-failure:roles.repository` | what does the process do when repository refuses or is down? 3 steps reach it with one outcome and no failure route: Triage/Gather, Triage/DraftImplemented, Triage/RecordRejection | The run stops as failed and tells the maintainer what could not be read or written and what had already been done. Do not recommend without the codebase checks, do not claim 'already implemented' without a location, and do not link to or close on a rejection record that was not written. This is practice; the text is silent. | fact | the repository role's failure repositoryDown, routed to TellFailure by each step using it; DraftImplemented requires location, else notLocated |
| `who-is-grilled` | Who answers the grilling questions? | The maintainer, in the session. Questions for the reporter go through needs-info triage notes instead, which is the text's route for 'waiting on reporter for more information'. | assume | AnswerRound is the maintainer's; Grill leaves the reporter's questions for DraftNotes |
| `system-failure:roles.reference docs` | what does the process do when reference docs refuses or is down? 3 steps reach it with one outcome and no failure route: Triage/DraftAgentBrief, Triage/DraftHumanBrief, Triage/RecordRejection | The run stops as failed and tells the maintainer the reference doc is unavailable. Do not improvise a brief or an .out-of-scope entry without its format, and do not close the item. Report any work already done. This is practice; the text is silent. | fact | the reference docs role's failure referenceDown, routed to TellFailure by DraftAgentBrief, DraftHumanBrief and RecordRejection |
| `enter-triage` | When triage of an unlabeled item, or of a needs-info item with a reply, begins, is needs-triage put on it at once? | Yes, before gathering context. The text says 'an unlabeled issue normally goes to `needs-triage` first' and '`needs-info` returns to `needs-triage` once the reporter replies'. | fact | ByRequest.evaluationDue goes to EnterTriage before Gather |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes, the maintainer may stop while the run waits at Pick. The run ends cancelled. Only a read-only listing has been done by then, so there is no work to undo or preserve. This is practice; the text only says the maintainer can override at any time. | fact | Pick's declined answer goes to the end cancelled |
| `override-comment` | Does a quick override to a state other than ready-for-agent also post the comment step 5 gives that state? | Yes, once the maintainer confirms: post the comment step 5 gives that state (for wontfix, according to why, with the .out-of-scope entry for a rejected enhancement). The text says to confirm '(role changes, comment, close), then act'. For ready-for-agent, the brief is written only if the maintainer says they want one. | assume | ConfirmOverride.overrideConfirmed goes to ChooseOutcome; bareOverrideConfirmed goes to ApplyRoles without a brief |
| `comment-approval` | In a full triage, does the maintainer approve the drafted comment before it is posted? | No, it is posted once the outcome is settled. The maintainer has already given direction after the recommendation, and the text asks for confirmation before acting only in the quick override. | assume | every draft step goes straight to ApplyRoles or CloseItem |
| `tracker-down` | What happens when the issue tracker refuses a call or is down? | The run stops and says so, naming the call that failed and what had already been posted or changed, so the maintainer can run it again without duplicating comments. (This is common practice; the text is silent on it.) | fact | trackerDown goes to TellFailure, whose failure.md gives the failed call (problem) and the changes made (done, problem), then the end stopped; ApplyRoles and CloseItem do not post a comment already there |
| `maintainer-stops` | What happens to the item when the maintainer stops midway or turns down an unusual transition? | Nothing more changes; the item keeps the state it has, and anything already posted or applied stays. The text says to "ask before proceeding", so a declined transition does not proceed. needs-triage is applied only as a chosen outcome, not as an automatic fallback when the maintainer stops (practice, as the text does not cover stopping midway). | fact | every declined form, and ConfirmTransition's reject, goes straight to the end cancelled, with no step after it |

## Outside systems and their fakes

- issue tracker: The project's issue tracker, holding its issues and pull requests. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's codebase, with its glossary, its ADRs and its .out-of-scope/ knowledge base. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `projectDir`.
- reference docs: The skill's reference documents, AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `referenceDir`.

## Departures (what the model cannot express)

- The roles read back from the tracker are checked to be one category and one state, not compared by a rule with the settled ones: The agent's instructions name the settled category and state; a stand-in gives one fixed answer for every route, so a rule comparing them could not be replayed on each. (source: "Every triaged issue should carry exactly one category role and one state role")
- Overriding at any time is a new request, or a changed state in the maintainer's forms, not an interruption of an agent's work: The model's only stop at any point is a cancel, which does not apply a state. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- Gathering context resumes from prior triage notes and the recommendation presents the updated picture: The source asks for it before continuing, and the recommendation is the first thing the maintainer is shown. (source: "present an updated picture before continuing")
- An enhancement that is not a pull request is verified by checking what it says of the present behaviour: The source gives a method only for bugs and pull requests. (source: "check that the claim holds up")
- The maintainer names the category when confirming an override: A triaged item carries exactly one category role, and the item may have none yet. (source: "exactly one category role")

## Out of scope

- The skill's own front matter (name, disable-model-invocation): It configures the source's runtime, not the process. (source: "disable-model-invocation: true")
- Work on a ready item by an agent or a human: It follows the end of triage. (source: "fully specified, ready for an AFK agent")
- Waiting for the reporter's reply to the triage notes: The reply comes after the run; a later run finds it in the third bucket and resumes from the notes. (source: "waiting on reporter for more information")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemNamed`, `moveAsked`, `attentionAsked`, `readyAsked`, `unclear` |
| `Triage/ListAttention` | triager | small | low | `attentionListed`, `nothingWaiting`, `trackerDown` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `noneReady`, `trackerDown` |
| `Triage/ReadItem` | triager | small | low | `itemRead`, `rolesConflict`, `itemNotFound`, `trackerDown` |
| `Triage/EnterTriage` | triager | small | low | `evaluationOpened`, `trackerDown` |
| `Triage/Gather` | triager | normal | medium | `gathered`, `repositoryDown` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | medium | `confirmed`, `notConfirmed`, `insufficientDetail`, `trackerDown`, `repositoryDown` |
| `Triage/Grill` | triager | big | high | `roundReady`, `inShape`, `repositoryDown` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `briefDrafted`, `referenceDown` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted`, `referenceDown` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/DraftProgress` | triager | small | low | `progressDrafted`, `noProgress` |
| `Triage/DraftImplemented` | triager | normal | medium | `pointerDrafted`, `notLocated`, `repositoryDown` |
| `Triage/DraftRejection` | triager | normal | medium | `explanationDrafted` |
| `Triage/RecordRejection` | triager | normal | medium | `rejectionRecorded`, `repositoryDown`, `referenceDown` |
| `Triage/ApplyRoles` | triager | small | low | `rolesApplied`, `trackerDown` |
| `Triage/CloseItem` | triager | small | low | `itemClosed`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3062 lines of JSON; 1 process(es), 31 leaves (18 agent), 34 states with composites;
- library: 131 generated files, 22976 lines; 92 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (notice.md, request)
  Triage_agent-->>Triage: notice.md, Interpret_rounds, itemNumber, mode, stage, state
  Triage->>Triage_agent: ReadItem (item.md, notice.md, itemNumber, labelMapping, trackerConfig, trackerRepo)
  Triage_agent-->>Triage: item.md, notice.md, ReadItem_rounds, conflictingStates, currentCategory, currentState, itemKind, problem, reporterReplied
  Triage->>Triage_agent: ListAttention (list.md, labelMapping, trackerConfig, trackerRepo)
  Triage_agent-->>Triage: list.md, ListAttention_rounds, candidates, problem
  Triage->>Triage_agent: ListReady (list.md, labelMapping, trackerConfig, trackerRepo)
  Triage_agent-->>Triage: list.md, ListReady_rounds, problem
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: Assess
  Triage->>Triage_agent: Gather (context.md, item.md, itemKind, projectDir)
  Triage_agent-->>Triage: context.md, Gather_rounds, problem, stage
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, itemKind)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, state, wontfixReason
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: EnterTriage (itemKind, itemNumber, labelMapping, trackerRepo)
  Triage_agent-->>Triage: EnterTriage_rounds, currentState, done, problem, stage
  Triage->>role_maintainer: ConfirmOverride: asks confirmOverride
  role_maintainer-->>Triage: answers confirmOverride
  Note over Triage: Shape
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, direction, itemKind, itemNumber, projectDir, trackerRepo)
  Triage_agent-->>Triage: verification.md, Verify_rounds, problem, verified
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, answers, direction, projectDir, questions)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, problem, questions
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: Verify —notConfirmed→ Settle
  Note over Triage: again: Verify —insufficientDetail→ Settle
  Note over Triage: again: Grill —inShape→ Settle
  Note over Triage: again: AnswerRound —roundAnswered→ Grill
  Triage->>Triage_agent: ApplyRoles (comment.md, record.md, category, itemKind, itemNumber, labelMapping, state, trackerRepo)
  Triage_agent-->>Triage: record.md, ApplyRoles_rounds, problem, rolesNow
  Triage->>role_maintainer: ConfirmTransition: asks confirmTransition
  role_maintainer-->>Triage: answers confirmTransition
  Triage->>Triage_agent: DraftAgentBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, direction, itemKind, referenceDir)
  Triage_agent-->>Triage: comment.md, DraftAgentBrief_rounds, problem, stage
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, direction, itemKind, referenceDir)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, problem, stage
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, item.md, verification.md, direction)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, stage
  Triage->>Triage_agent: DraftImplemented (comment.md, context.md, item.md, direction, projectDir)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds, location, problem, stage
  Triage->>Triage_agent: DraftRejection (comment.md, context.md, grilling.md, item.md, verification.md, direction)
  Triage_agent-->>Triage: comment.md, DraftRejection_rounds, stage
  Triage->>Triage_agent: RecordRejection (comment.md, context.md, grilling.md, item.md, verification.md, direction, done, itemNumber, projectDir, referenceDir)
  Triage_agent-->>Triage: comment.md, RecordRejection_rounds, done, kbPath, problem, stage
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, item.md, verification.md, direction)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, stage
  Triage->>Triage_agent: CloseItem (comment.md, record.md, category, itemKind, itemNumber, labelMapping, trackerRepo)
  Triage_agent-->>Triage: record.md, CloseItem_rounds, itemClosed, problem, rolesNow
  Note over Triage: again: Interpret —moveAsked→ ReadItem
  Note over Triage: again: Interpret —failed→ TellFailure
  Note over Triage: again: ReadItem —trackerDown→ TellFailure
  Note over Triage: again: ReadItem —checkFailed→ TellFailure
  Note over Triage: again: ReadItem —failed→ TellFailure
  Note over Triage: again: ListAttention —trackerDown→ TellFailure
  Note over Triage: again: ListAttention —checkFailed→ TellFailure
  Note over Triage: again: ListAttention —failed→ TellFailure
  Note over Triage: again: ListReady —trackerDown→ TellFailure
  Note over Triage: again: ListReady —checkFailed→ TellFailure
  Note over Triage: again: ListReady —failed→ TellFailure
  Note over Triage: again: ResolveConflict —conflictResolved→ ByRequest
  Note over Triage: again: Pick —picked→ ReadItem
  Note over Triage: again: Assess —repositoryDown→ TellFailure
  Note over Triage: again: Assess —checkFailed→ TellFailure
  Note over Triage: again: Assess —failed→ TellFailure
  Note over Triage: again: EnterTriage —evaluationOpened→ Assess
  Note over Triage: again: EnterTriage —trackerDown→ TellFailure
  Note over Triage: again: EnterTriage —checkFailed→ TellFailure
  Note over Triage: again: EnterTriage —failed→ TellFailure
  Note over Triage: again: Shape —trackerDown→ TellFailure
  Note over Triage: again: Shape —repositoryDown→ TellFailure
  Note over Triage: again: Shape —checkFailed→ TellFailure
  Note over Triage: again: Shape —failed→ TellFailure
  Note over Triage: again: Shape —settled→ CheckTransition
  Note over Triage: again: CheckTransition —usualMove→ ChooseOutcome
  Note over Triage: again: ApplyRoles —trackerDown→ TellFailure
  Note over Triage: again: ApplyRoles —checkFailed→ TellFailure
  Note over Triage: again: ApplyRoles —failed→ TellFailure
  Note over Triage: again: ConfirmTransition —transitionConfirmed→ ChooseOutcome
  Note over Triage: again: DraftAgentBrief —briefDrafted→ ApplyRoles
  Note over Triage: again: DraftAgentBrief —referenceDown→ TellFailure
  Note over Triage: again: DraftAgentBrief —checkFailed→ TellFailure
  Note over Triage: again: DraftAgentBrief —failed→ TellFailure
  Note over Triage: again: DraftHumanBrief —humanBriefDrafted→ ApplyRoles
  Note over Triage: again: DraftHumanBrief —referenceDown→ TellFailure
  Note over Triage: again: DraftHumanBrief —checkFailed→ TellFailure
  Note over Triage: again: DraftHumanBrief —failed→ TellFailure
  Note over Triage: again: DraftNotes —notesDrafted→ ApplyRoles
  Note over Triage: again: DraftNotes —checkFailed→ TellFailure
  Note over Triage: again: DraftNotes —failed→ TellFailure
  Note over Triage: again: DraftImplemented —notLocated→ TellFailure
  Note over Triage: again: DraftImplemented —repositoryDown→ TellFailure
  Note over Triage: again: DraftImplemented —checkFailed→ TellFailure
  Note over Triage: again: DraftImplemented —failed→ TellFailure
  Note over Triage: again: DraftRejection —explanationDrafted→ CloseItem
  Note over Triage: again: DraftRejection —checkFailed→ TellFailure
  Note over Triage: again: DraftRejection —failed→ TellFailure
  Note over Triage: again: RecordRejection —rejectionRecorded→ CloseItem
  Note over Triage: again: RecordRejection —repositoryDown→ TellFailure
  Note over Triage: again: RecordRejection —referenceDown→ TellFailure
  Note over Triage: again: RecordRejection —checkFailed→ TellFailure
  Note over Triage: again: RecordRejection —failed→ TellFailure
  Note over Triage: again: DraftProgress —progressDrafted→ ApplyRoles
  Note over Triage: again: DraftProgress —noProgress→ ApplyRoles
  Note over Triage: again: DraftProgress —checkFailed→ TellFailure
  Note over Triage: again: DraftProgress —failed→ TellFailure
  Note over Triage: again: CloseItem —trackerDown→ TellFailure
  Note over Triage: again: CloseItem —checkFailed→ TellFailure
  Note over Triage: again: CloseItem —failed→ TellFailure
```

