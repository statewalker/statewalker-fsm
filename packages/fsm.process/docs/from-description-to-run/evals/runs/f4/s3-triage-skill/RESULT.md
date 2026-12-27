# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3968 lines) into 123 files (26587 lines). 78 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 179 pairs, 85 covering routes; 31 ms)
cases: ok (39 table leaves, 61420 cases, 91 from cases.json; 4551 ms)
  paths-needed: 31 crossings, 31 covered, 0 no path checks; keep 3 of 79 paths: ask-reporter-tracker-refused, real-settle-settled, recommend-closing-revised
  branches: 20 decision branches, 20 taken by a path
PASS       answer-round-cancelled (cancelled)
PASS       answer-round-round-answered-asked-again (readyForAgent)
PASS       answer-round-round-answered (readyForAgent)
PASS       ask-brief-cancelled (cancelled)
PASS       ask-reporter-tracker-refused (trackerDown)
PASS       by-mode-to-triage-ready-for-human (readyForHuman)
PASS       cancelled (cancelled)
PASS       close-item-tracker-refused (trackerDown)
PASS       codebase-down (codebaseDown)
PASS       confirm-override-cancelled (cancelled)
PASS       confirm-override-move-confirmed-sets-2 (readyForHuman)
PASS       confirm-override-move-confirmed (readyForHuman)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-unusual-confirmed (wontfix)
PASS       direct-cancelled (cancelled)
PASS       direct-directed-implemented-sets-2 (wontfix)
PASS       direct-directed-sets-2 (readyForAgent)
PASS       docs-down (docsDown)
PASS       draft-agent-brief-codebase-refused (codebaseDown)
PASS       draft-agent-brief-docs-refused (docsDown)
PASS       draft-bug-rejection-revised (wontfix)
PASS       draft-human-brief-codebase-refused (codebaseDown)
PASS       draft-human-brief-revised (readyForHuman)
PASS       draft-implemented-codebase-refused (codebaseDown)
PASS       draft-notes-revised (needsInfo)
PASS       draft-progress-no-progress (needsTriage)
PASS       draft-progress-revised (needsTriage)
PASS       draft-rejection-codebase-refused (codebaseDown)
PASS       draft-rejection-docs-refused (docsDown)
PASS       draft-rejection-revised (wontfix)
PASS       gather-codebase-refused (codebaseDown)
PASS       grill-codebase-refused (codebaseDown)
PASS       grill-grilled (readyForAgent)
PASS       grill-revised (readyForAgent)
PASS       interpret-revised (nothingFound)
PASS       item-missing (itemMissing)
PASS       keep-in-triage-tracker-refused (trackerDown)
PASS       list-attention-codebase-refused (codebaseDown)
PASS       list-attention-tracker-refused (trackerDown)
PASS       list-ready-nothing-found (nothingFound)
PASS       list-ready-revised (listed)
PASS       list-ready-tracker-refused (trackerDown)
PASS       listed (listed)
PASS       mark-for-agent-tracker-refused (trackerDown)
PASS       mark-for-human-tracker-refused (trackerDown)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       not-understood (notUnderstood)
PASS       nothing-found (nothingFound)
PASS       pick-cancelled (cancelled)
PASS       pick-picked (wontfix)
PASS       read-item-item-read-sets-2 (wontfix)
PASS       read-item-item-read-sets (wontfix)
PASS       read-item-revised (wontfix)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       recommend-closing-revised (wontfix)
PASS       reject-enhancement-codebase-refused (codebaseDown)
PASS       reject-enhancement-tracker-refused (trackerDown)
PASS       resolve-conflict-conflict-settled (wontfix)
PASS       settle-cancelled (cancelled)
PASS       settle-grill-asked-sets-2 (readyForAgent)
PASS       settle-grill-asked-sets (readyForAgent)
PASS       settle-settled-2 (wontfix)
PASS       settle-settled (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       step-failed (stepFailed)
PASS       survey-stop-check-failed (trackerDown)
PASS       survey-stop-codebase-refused (trackerDown)
PASS       survey-stop-failed (trackerDown)
PASS       survey-stop-revised (trackerDown)
PASS       survey-stop-tracker-refused (trackerDown)
PASS       tracker-down (trackerDown)
PASS       transition-unusual-by-outcome-info-needed (needsInfo)
PASS       transition-unusual-by-outcome-still-in-triage (needsTriage)
PASS       verify-codebase-refused (codebaseDown)
PASS       verify-tracker-refused (trackerDown)
PASS       wontfix (wontfix)
  unproved  Triage: 53 of 179 pair(s) no path's trace takes, each on a covering route: Interpret:failed, Opening/ReadItem:failed, Attention/ListAttention:failed, ListReady:failed, Opening/ResolveConflict:reask, Attention/Pick:reask, Assess/Gather:failed, Opening/ReadItem:checkFailed, Attention/ListAttention:checkFailed, ListReady:checkFailed, Assess/Recommend:failed, Assess/RecommendClosing:failed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Triage/Stopping: dissolved into its parent: it shares 2 cell(s) inside while 8 cross it (a composite groups states that share cells)
EVENT   Triage/Interpret: unmatched → the end notUnderstood: sent as notUnderstood
EVENT   Triage/ListReady: readyListed → the end listed: sent as listed
```

## Findings

None is open.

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
| `nothing-found` | `nothingFound` | the shortest route to the end `nothingFound` |
| `item-missing` | `itemMissing` | the shortest route to the end `itemMissing` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `tracker-down` | `trackerDown` | the shortest route to the end `trackerDown` |
| `codebase-down` | `codebaseDown` | the shortest route to the end `codebaseDown` |
| `docs-down` | `docsDown` | the shortest route to the end `docsDown` |
| `step-failed` | `stepFailed` | the shortest route to the end `stepFailed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `pick-picked` | `wontfix` | `Pick` sends `picked` back to `ReadItem` once |
| `resolve-conflict-conflict-settled` | `wontfix` | `ResolveConflict` sends `conflictSettled` back to `ByMode` once |
| `gather-codebase-refused` | `codebaseDown` | `Gather` sends `codebaseRefused` back to `SurveyStop` once |
| `verify-tracker-refused` | `trackerDown` | `Verify` sends `trackerRefused` back to `SurveyStop` once |
| `verify-codebase-refused` | `codebaseDown` | `Verify` sends `codebaseRefused` back to `SurveyStop` once |
| `settle-settled` | `readyForAgent` | `Settle` sends `settled` back to `Transition` once |
| `grill-grilled` | `readyForAgent` | `Grill` sends `grilled` back to `Settle` twice, the second round with the same answers |
| `grill-codebase-refused` | `codebaseDown` | `Grill` sends `codebaseRefused` back to `SurveyStop` once |
| `answer-round-round-answered` | `readyForAgent` | `AnswerRound` sends `roundAnswered` back to `Grill` twice, the second round with the same answers |
| `confirm-unusual-unusual-confirmed` | `wontfix` | `ConfirmUnusual` sends `unusualConfirmed` back to `ByOutcome` once |
| `draft-agent-brief-docs-refused` | `docsDown` | `DraftAgentBrief` sends `docsRefused` back to `SurveyStop` once |
| `draft-agent-brief-codebase-refused` | `codebaseDown` | `DraftAgentBrief` sends `codebaseRefused` back to `SurveyStop` once |
| `draft-human-brief-codebase-refused` | `codebaseDown` | `DraftHumanBrief` sends `codebaseRefused` back to `SurveyStop` once |
| `draft-implemented-codebase-refused` | `codebaseDown` | `DraftImplemented` sends `codebaseRefused` back to `SurveyStop` once |
| `draft-rejection-docs-refused` | `docsDown` | `DraftRejection` sends `docsRefused` back to `SurveyStop` once |
| `draft-rejection-codebase-refused` | `codebaseDown` | `DraftRejection` sends `codebaseRefused` back to `SurveyStop` once |
| `mark-for-agent-tracker-refused` | `trackerDown` | `MarkForAgent` sends `trackerRefused` back to `SurveyStop` once |
| `mark-for-human-tracker-refused` | `trackerDown` | `MarkForHuman` sends `trackerRefused` back to `SurveyStop` once |
| `ask-reporter-tracker-refused` | `trackerDown` | `AskReporter` sends `trackerRefused` back to `SurveyStop` once |
| `close-item-tracker-refused` | `trackerDown` | `CloseItem` sends `trackerRefused` back to `SurveyStop` once |
| `reject-enhancement-tracker-refused` | `trackerDown` | `RejectEnhancement` sends `trackerRefused` back to `SurveyStop` once |
| `reject-enhancement-codebase-refused` | `codebaseDown` | `RejectEnhancement` sends `codebaseRefused` back to `SurveyStop` once |
| `keep-in-triage-tracker-refused` | `trackerDown` | `KeepInTriage` sends `trackerRefused` back to `SurveyStop` once |
| `interpret-revised` | `nothingFound` | the check sends a malformed answer back once: `Interpret`, `ListAttention` |
| `list-ready-revised` | `listed` | the check sends a malformed answer back once: `ListReady` |
| `read-item-revised` | `wontfix` | the check sends a malformed answer back once: `ReadItem`, `Gather`, `Recommend`, `DraftImplemented`, `CloseItem` |
| `recommend-closing-revised` | `wontfix` | the check sends a malformed answer back once: `RecommendClosing` |
| `grill-revised` | `readyForAgent` | the check sends a malformed answer back once: `Grill` |
| `draft-human-brief-revised` | `readyForHuman` | the check sends a malformed answer back once: `DraftHumanBrief`, `MarkForHuman` |
| `draft-notes-revised` | `needsInfo` | the check sends a malformed answer back once: `DraftNotes`, `AskReporter` |
| `draft-bug-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `DraftBugRejection` |
| `draft-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `DraftRejection`, `RejectEnhancement` |
| `draft-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `DraftProgress`, `KeepInTriage` |
| `survey-stop-revised` | `trackerDown` | the check sends a malformed answer back once: `SurveyStop` |
| `list-attention-tracker-refused` | `trackerDown` | `ListAttention` sends `trackerRefused` |
| `list-attention-codebase-refused` | `codebaseDown` | `ListAttention` sends `codebaseRefused` |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled`, declined |
| `list-ready-nothing-found` | `nothingFound` | `ListReady` sends `nothingFound` |
| `list-ready-tracker-refused` | `trackerDown` | `ListReady` sends `trackerRefused` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `settle-settled-2` | `wontfix` | `Settle` sends `settled` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `answer-round-cancelled` | `cancelled` | `AnswerRound` sends `cancelled`, declined |
| `ask-brief-cancelled` | `cancelled` | `AskBrief` sends `cancelled`, declined |
| `confirm-override-move-confirmed` | `readyForHuman` | `ConfirmOverride` sends `moveConfirmed` |
| `confirm-override-cancelled` | `cancelled` | `ConfirmOverride` sends `cancelled`, declined |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `draft-progress-no-progress` | `needsTriage` | `DraftProgress` sends `noProgress` |
| `survey-stop-tracker-refused` | `trackerDown` | `SurveyStop` sends `trackerRefused` |
| `survey-stop-codebase-refused` | `trackerDown` | `SurveyStop` sends `codebaseRefused` |
| `survey-stop-check-failed` | `trackerDown` | `SurveyStop` sends `checkFailed` |
| `survey-stop-failed` | `trackerDown` | `SurveyStop` sends `failed` |
| `read-item-item-read-sets` | `wontfix` | `ReadItem` sets `currentState` where `size(outputs.stateRoles) == 1` |
| `read-item-item-read-sets-2` | `wontfix` | `ReadItem` sets `currentState` where not `size(outputs.stateRoles) == 1` |
| `direct-directed-sets-2` | `readyForAgent` | `Direct` sets `note` where not `has(answer.note)`, `note` where not `has(answer.note)` |
| `direct-directed-implemented-sets-2` | `wontfix` | `Direct` sets `note` where not `has(answer.note)` |
| `settle-grill-asked-sets` | `readyForAgent` | `Settle` sets `note` where `has(answer.note)` |
| `settle-grill-asked-sets-2` | `readyForAgent` | `Settle` sets `note` where not `has(answer.note)` |
| `confirm-override-move-confirmed-sets-2` | `readyForHuman` | `ConfirmOverride` sets `note` where not `has(answer.note)`, `note` where not `has(answer.note)` |
| `transition-unusual-by-outcome-info-needed` | `needsInfo` | `Transition` sends `unusual`, then `ByOutcome` sends `infoNeeded` |
| `transition-unusual-by-outcome-still-in-triage` | `needsTriage` | `Transition` sends `unusual`, then `ByOutcome` sends `stillInTriage` |
| `by-mode-to-triage-ready-for-human` | `readyForHuman` | `ByMode` sends `toTriage`, then the end `readyForHuman` |
| `answer-round-round-answered-asked-again` | `readyForAgent` | `AnswerRound` sends `roundAnswered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AnswerRound` (speculative) |

Notes:
- no writer of withBrief before it is read
- no writer of stopCause before it is read
- no writer of currentState before it is read
- no writer of decided before it is read
- no writer of wontfixReason before it is read
- path gather-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path gather-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path recommend-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path recommend-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path recommend-closing-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path recommend-closing-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path verify-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path verify-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path grill-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path grill-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path confirm-unusual-unusual-refused dropped: not realizable by the generated data (Transition sends unusual, not usual)
- path draft-agent-brief-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-agent-brief-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-human-brief-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-human-brief-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-notes-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-notes-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-implemented-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-implemented-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-bug-rejection-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-bug-rejection-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-rejection-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-rejection-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-progress-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path draft-progress-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path mark-for-agent-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path mark-for-agent-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path mark-for-human-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path mark-for-human-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path ask-reporter-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path ask-reporter-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path close-item-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path close-item-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path reject-enhancement-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path reject-enhancement-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path keep-in-triage-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path keep-in-triage-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path verify-revised dropped: not realizable by the generated data (Verify sends revise, not verified)
- path interpret-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path list-attention-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path list-attention-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path list-ready-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path list-ready-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path read-item-check-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path read-item-failed dropped: not realizable by the generated data (ByCause sends stepFailed, not trackerDown)
- path direct-directed dropped: not realizable by the generated data (Direct sends directedImplemented, not directed)
- path transition-unusual-by-outcome-bug-rejected dropped: not realizable by the generated data (Transition sends unusual, not usual)
- path transition-unusual-by-outcome-enhancement-rejected dropped: not realizable by the generated data (Transition sends unusual, not usual)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `verifyWontfix` | When the maintainer directs an item to wontfix, is its claim still verified first? | Only an already implemented item skips verification. The text sends that case straight to step 5; any other item the maintainer directs to wontfix after the recommendation still goes through step 3. A direct state override is a separate path and follows 'apply the role directly'. | assume | Direct: directedImplemented skips Verify, directed (every other wontfix too) goes to Verify; Override never verifies. |
| `agent-failure:Triage.steps[Interpret,ListAttention,ListReady,ReadItem,Gather,Recommend,Verify,Grill,DraftAgentBrief,DraftHumanBrief,DraftNotes,DraftImplemented,DraftBugRejection,DraftRejection,DraftProgress,MarkForAgent,MarkForHuman,AskReporter,CloseItem,RejectEnhancement,KeepInTriage].next.failed` | when an agent step of Triage fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Interpret; ListAttention (after acting on tracker, codebase); ListReady (after acting on tracker); ReadItem (after acting on tracker, codebase); Gather (after acting on codebase); Recommend; … | Ending the run as failed is right for every listed step; none needs its own recovery route. The failure report must say which step failed and what had already been done (comments posted, labels changed, items closed, .out-of-scope/, GLOSSARY.md or ADR edits). Keep that work: no rollback, and no blind repeat of a write that may have succeeded. A failed verification of the claim (not reproduced, or insufficient detail) is a normal result to report, not a step failure. | assume | failed and checkFailed of every agent step go to Stopping: atStep names the step, SurveyStop only looks at what was done, failure.md reports it, end stepFailed. Verify reports failed and insufficientDetail as results. |
| `whoAsksGrilling` | Who decides, after the verification, whether the request needs grilling and which outcome is applied? | The maintainer, shown the verification report, decides whether to grill and which outcome to apply; the agent may recommend. The maintainer directs the process ('Wait for direction'). | assume | Settle: the maintainer reads verification.md and settles the outcome or asks for grilling. |
| `system-failure:roles.codebase` | what does the process do when codebase refuses or is down? 5 steps reach it with one outcome and no failure route: Triage/Gather, Triage/DraftAgentBrief, Triage/DraftHumanBrief, Triage/DraftImplemented, Triage/DraftRejection | The run stops and says the codebase could not be read or written, and what had already been done. No brief, already-implemented comment or rejection is posted on unchecked information. Common practice; the text is silent. | fact | codebaseRefused on every step using the codebase, through Stopping to the end codebaseDown with failure.md. |
| `unusualTransitions` | During a full triage, does moving an unlabeled or needs-info item straight to its outcome count as unusual? | No: being evaluated in the run counts as needs-triage. Only leaving ready-for-agent, ready-for-human or wontfix is unusual. The text says unlabeled 'normally' goes to needs-triage first, and a full triage is that evaluation. | assume | Transition: only an item already decided (decided) that changes state is unusual. |
| `system-failure:roles.reference docs` | what does the process do when reference docs refuses or is down? 3 steps reach it with one outcome and no failure route: Triage/DraftAgentBrief, Triage/DraftHumanBrief, Triage/DraftRejection | The run stops and says which reference doc could not be read. The brief or .out-of-scope/ entry is not improvised without it. The text is silent; this is the cautious choice. | assume | docsRefused on the three steps reading a reference document, through Stopping to the end docsDown with failure.md. |
| `overrideComments` | On a direct move to a state other than ready-for-agent, is that state's usual comment written? | Yes, write the comment step 5 asks for. The override text says to confirm 'role changes, comment, close' before acting. ready-for-agent keeps its own rule (ask whether to write a brief), and the comment for needs-triage stays optional. | assume | ConfirmOverride shows the comment; Apply drafts it for every state, with AskBrief for ready-for-agent and DraftProgress optional. |
| `needsInfoWait` | After needs-info, does the run wait for the reporter's reply? | No: the run ends, and a later request resumes from the triage notes ('Resuming a previous session'). Common practice, since a reporter may take days to reply. | fact | The end needsInfo; ReadItem and Recommend resume from the prior triage notes in a later run. |
| `trackerFailure` | What happens when the issue tracker refuses or is down? | The run stops and says so, including anything already posted, labelled or closed. Common practice; the text is silent. | fact | trackerRefused on every step using the tracker, through Stopping to the end trackerDown with failure.md. |

## Outside systems and their fakes

- tracker: The project issue tracker, reached with the gh command. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: its code, GLOSSARY.md, ADRs, issue-tracker config and .out-of-scope/ knowledge base. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repoPath`.
- reference docs: The skill's reference documents AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `docsPath`.

## Departures (what the model cannot express)

- The maintainer's override at any time is offered at each form (the state is theirs to choose) and as a request of its own, not while an agent works.: The model takes a person's word only where the run waits for them. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- The label mapping is the parameter labelMap, and the issue-tracker config is docs/agents/issue-tracker.md in the codebase.: The source says both are provided but not where. (source: "The mapping should have been provided to you")
- The maintainer names the category when confirming a direct move.: Every triaged item carries exactly one category role, and an unlabeled one has none yet. (source: "Every triaged issue should carry exactly one category role and one state role")
- The .out-of-scope/ entry and the GLOSSARY.md and ADR edits are left uncommitted in the codebase folder.: The source asks for the files, not for a commit. (source: "write to `.out-of-scope/`")
- The contents of AGENT-BRIEF.md and OUT-OF-SCOPE.md in the stand-ins are made up; agents read the real ones in docsPath.: The source links to them without their text. (source: "how the `.out-of-scope/` knowledge base works")

## Out of scope

- The skill's front matter.: It configures the skill's own runtime. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `triageAsked`, `overrideAsked`, `attentionAsked`, `readyAsked`, `unmatched` |
| `Triage/ListAttention` | triager | normal | medium | `attentionListed`, `nothingFound`, `trackerRefused`, `codebaseRefused` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `nothingFound`, `trackerRefused` |
| `Triage/ReadItem` | triager | normal | medium | `itemRead`, `decidedItemRead`, `roleConflict`, `itemMissing`, `trackerRefused`, `codebaseRefused` |
| `Triage/Gather` | triager | normal | medium | `gathered`, `implementationFound`, `codebaseRefused` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/RecommendClosing` | triager | normal | medium | `closingRecommended` |
| `Triage/Verify` | triager | normal | medium | `verified`, `trackerRefused`, `codebaseRefused` |
| `Triage/Grill` | triager | normal | medium | `questionsAsked`, `grilled`, `codebaseRefused` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `agentBriefDrafted`, `docsRefused`, `codebaseRefused` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted`, `docsRefused`, `codebaseRefused` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/DraftImplemented` | triager | normal | medium | `implementedDrafted`, `codebaseRefused` |
| `Triage/DraftBugRejection` | triager | normal | medium | `bugRejectionDrafted` |
| `Triage/DraftRejection` | triager | normal | medium | `rejectionDrafted`, `docsRefused`, `codebaseRefused` |
| `Triage/DraftProgress` | triager | normal | medium | `progressDrafted`, `noProgress` |
| `Triage/MarkForAgent` | triager | small | low | `readyForAgent`, `trackerRefused` |
| `Triage/MarkForHuman` | triager | small | low | `readyForHuman`, `trackerRefused` |
| `Triage/AskReporter` | triager | small | low | `needsInfo`, `trackerRefused` |
| `Triage/CloseItem` | triager | small | low | `wontfix`, `trackerRefused` |
| `Triage/RejectEnhancement` | triager | small | low | `wontfix`, `trackerRefused`, `codebaseRefused` |
| `Triage/KeepInTriage` | triager | small | low | `needsTriage`, `trackerRefused` |
| `Triage/SurveyStop` | triager | small | low | `surveyed`, `trackerRefused`, `codebaseRefused` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3968 lines of JSON; 1 process(es), 39 leaves (23 agent), 46 states with composites;
- library: 123 generated files, 26587 lines; 78 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, atStep, finalState, itemNumber, mode, targetState, unmatchedNote
  Note over Triage: Opening
  Triage->>Triage_agent: ReadItem (item.md, itemNumber, labelMap, repoPath, sentReadItem, trackerRepo)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, currentCategory, currentState, decided, itemKind, searched, sentReadItem, stateRoles, stopCause, stopError
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Note over Triage: again: ReadItem —decidedItemRead→ ByMode
  Note over Triage: again: ResolveConflict —conflictSettled→ ByMode
  Note over Triage: Attention
  Triage->>Triage_agent: ListAttention (list.md, labelMap, repoPath, sentListAttention, trackerRepo)
  Triage_agent-->>Triage: list.md, ListAttention_rounds, listed, searched, sentListAttention, stopCause, stopError
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ListReady (list.md, labelMap, sentListReady, trackerRepo)
  Triage_agent-->>Triage: list.md, ListReady_rounds, listed, searched, sentListReady, stopCause, stopError
  Triage->>Triage_agent: SurveyStop (comment.md, grilling.md, item.md, atStep, itemNumber, outOfScopePath, repoPath, stopError, trackerRepo)
  Triage_agent-->>Triage: SurveyStop_rounds, doneSoFar
  Note over Triage: Assess
  Triage->>Triage_agent: Gather (context.md, item.md, repoPath, sentGather)
  Triage_agent-->>Triage: context.md, Gather_rounds, atStep, location, sentGather, stopCause, stopError
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, sentRecommend)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState, sentRecommend
  Triage->>Triage_agent: RecommendClosing (context.md, item.md, recommendation.md, location, sentRecommendClosing)
  Triage_agent-->>Triage: recommendation.md, RecommendClosing_rounds, recommendedCategory, recommendedState, sentRecommendClosing
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, itemKind, itemNumber, note, repoPath, sentVerify, trackerRepo)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, sentVerify, stopCause, stopError, verification
  Note over Triage: again: RecommendClosing —closingRecommended→ Direct
  Note over Triage: Override
  Triage->>role_maintainer: AskBrief: asks askBrief
  role_maintainer-->>Triage: answers askBrief
  Triage->>role_maintainer: ConfirmOverride: asks confirmOverride
  role_maintainer-->>Triage: answers confirmOverride
  Note over Triage: again: AskBrief —briefWanted→ ConfirmOverride
  Note over Triage: again: AskBrief —briefSkipped→ ConfirmOverride
  Note over Triage: Settling
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, note, questions, repoPath, roundAnswers, sentGrill)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, questions, sentGrill, stopCause, stopError
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: Grill —grilled→ Settle
  Note over Triage: again: AnswerRound —roundAnswered→ Grill
  Note over Triage: Apply
  Triage->>Triage_agent: DraftAgentBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, docsPath, itemKind, note, repoPath, sentDraftAgentBrief)
  Triage_agent-->>Triage: comment.md, DraftAgentBrief_rounds, atStep, sentDraftAgentBrief, stopCause, stopError
  Triage->>Triage_agent: MarkForAgent (comment.md, category, finalState, itemKind, itemNumber, labelMap, trackerRepo, withBrief)
  Triage_agent-->>Triage: MarkForAgent_rounds, commentUrl, labelsNow, stopCause, stopError
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, docsPath, itemKind, note, repoPath, sentDraftHumanBrief)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, atStep, sentDraftHumanBrief, stopCause, stopError, whyHuman
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, item.md, verification.md, note, sentDraftNotes)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, atStep, sentDraftNotes
  Triage->>Triage_agent: DraftImplemented (comment.md, context.md, item.md, note, repoPath, sentDraftImplemented)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds, atStep, location, sentDraftImplemented, stopCause, stopError
  Triage->>Triage_agent: DraftBugRejection (comment.md, context.md, item.md, verification.md, note, sentDraftBugRejection)
  Triage_agent-->>Triage: comment.md, DraftBugRejection_rounds, atStep, sentDraftBugRejection
  Triage->>Triage_agent: DraftRejection (comment.md, context.md, item.md, rejection.md, docsPath, itemNumber, note, repoPath, sentDraftRejection)
  Triage_agent-->>Triage: comment.md, rejection.md, DraftRejection_rounds, atStep, outOfScopePath, sentDraftRejection, stopCause, stopError
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, item.md, verification.md, note, sentDraftProgress)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, atStep, sentDraftProgress
  Triage->>Triage_agent: MarkForHuman (comment.md, category, finalState, itemKind, itemNumber, labelMap, trackerRepo)
  Triage_agent-->>Triage: MarkForHuman_rounds, commentUrl, labelsNow, stopCause, stopError
  Triage->>Triage_agent: AskReporter (comment.md, category, finalState, itemKind, itemNumber, labelMap, trackerRepo)
  Triage_agent-->>Triage: AskReporter_rounds, commentUrl, labelsNow, stopCause, stopError
  Triage->>Triage_agent: CloseItem (comment.md, category, finalState, itemKind, itemNumber, labelMap, trackerRepo)
  Triage_agent-->>Triage: CloseItem_rounds, closed, commentUrl, labelsNow, stopCause, stopError
  Triage->>Triage_agent: RejectEnhancement (comment.md, rejection.md, category, finalState, itemKind, itemNumber, labelMap, outOfScopePath, repoPath, trackerRepo)
  Triage_agent-->>Triage: RejectEnhancement_rounds, closed, commentUrl, labelsNow, stopCause, stopError
  Triage->>Triage_agent: KeepInTriage (comment.md, category, finalState, itemKind, itemNumber, labelMap, trackerRepo)
  Triage_agent-->>Triage: KeepInTriage_rounds, commentUrl, labelsNow, stopCause, stopError
  Note over Triage: again: DraftAgentBrief —agentBriefDrafted→ MarkForAgent
  Note over Triage: again: DraftBugRejection —bugRejectionDrafted→ CloseItem
  Note over Triage: again: DraftProgress —noProgress→ KeepInTriage
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Note over Triage: again: Interpret —overrideAsked→ Opening
  Note over Triage: again: Interpret —failed→ SurveyStop
  Note over Triage: again: Opening —trackerRefused→ SurveyStop
  Note over Triage: again: Opening —codebaseRefused→ SurveyStop
  Note over Triage: again: Opening —checkFailed→ SurveyStop
  Note over Triage: again: Opening —failed→ SurveyStop
  Note over Triage: again: Attention —trackerRefused→ SurveyStop
  Note over Triage: again: Attention —codebaseRefused→ SurveyStop
  Note over Triage: again: Attention —checkFailed→ SurveyStop
  Note over Triage: again: Attention —failed→ SurveyStop
  Note over Triage: again: Attention —picked→ Opening
  Note over Triage: again: ListReady —trackerRefused→ SurveyStop
  Note over Triage: again: ListReady —checkFailed→ SurveyStop
  Note over Triage: again: ListReady —failed→ SurveyStop
  Note over Triage: again: SurveyStop —trackerRefused→ ReportStop
  Note over Triage: again: SurveyStop —codebaseRefused→ ReportStop
  Note over Triage: again: SurveyStop —checkFailed→ ReportStop
  Note over Triage: again: SurveyStop —failed→ ReportStop
  Note over Triage: again: Assess —codebaseRefused→ SurveyStop
  Note over Triage: again: Assess —checkFailed→ SurveyStop
  Note over Triage: again: Assess —failed→ SurveyStop
  Note over Triage: again: Assess —trackerRefused→ SurveyStop
  Note over Triage: again: Transition —usual→ Apply
  Note over Triage: again: Settling —settled→ Transition
  Note over Triage: again: Settling —codebaseRefused→ SurveyStop
  Note over Triage: again: Settling —checkFailed→ SurveyStop
  Note over Triage: again: Settling —failed→ SurveyStop
  Note over Triage: again: Apply —docsRefused→ SurveyStop
  Note over Triage: again: Apply —codebaseRefused→ SurveyStop
  Note over Triage: again: Apply —checkFailed→ SurveyStop
  Note over Triage: again: Apply —failed→ SurveyStop
  Note over Triage: again: Apply —trackerRefused→ SurveyStop
  Note over Triage: again: ConfirmUnusual —unusualConfirmed→ Apply
  Note over Triage: again: ConfirmUnusual —unusualRefused→ Settling
```

