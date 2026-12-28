# RESULT

**Unverified**: 4 process(es) compiled by the Formalize3 compiler from `model.json` (4388 lines) into 65 files (23313 lines). 39 generated path(s) pass; 13 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D5 TeamSetup TeamSetup/Equipment: "Equipment" shares 1 cells inside and declares 1 outputs and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Onboarding/process.fsm.json: WorkAndDecision.dateMoved "The Head of People moved the start date and the late teams' work came to its end.": the Cast gives it to (join), so its subject is the join, not a role ("The check found …")
processes/Onboarding/process.fsm.json: WorkAndDecision.notMoved "The Head of People did not keep the onboarding going.": the Cast gives it to (join), so its subject is the join, not a role ("The check found …")
routes: ok (Escalation 10 pairs, 3 covering routes; Onboarding 103 pairs, 48 covering routes; TeamSetup 35 pairs, 16 covering routes; TeamUndo 16 pairs, 7 covering routes; 19 ms)
cases: ok (63 table leaves, 21092 cases, 48 from cases.json; 1 events produced only with route data; 1607 ms)
  paths-needed: 67 crossings, 51 covered, 16 no path checks; keep 3 of 44 paths: schedule-follow-up-follow-up-set, team-setup-attach-contract-turned-down-elsewhere, team-undo-see-to-undo-undo-unsettled-twice
  NEEDED      Escalation: parameter owner of TeamSetup (LateTeams → TeamSetup/WhichTeam, TeamSetup/KeepModel, TeamSetup/KeepContract, TeamSetup/Publish): no path checks it where it is used
  NEEDED      Escalation: parameter hireName of TeamSetup (LateTeams → TeamSetup/OrderLaptop, TeamSetup/PickLaptop, TeamSetup/PrepareDesk, TeamSetup/RegisterContract, TeamSetup/AttachContract): no path checks it where it is used
  NEEDED      Escalation: parameter jobRole of TeamSetup (LateTeams → TeamSetup/OrderLaptop): no path checks it where it is used
  NEEDED      Escalation: parameter team of TeamSetup (LateTeams → TeamSetup/OrderLaptop, TeamSetup/PrepareDesk): no path checks it where it is used
  NEEDED      Escalation: parameter startDate of TeamSetup (LateTeams → TeamSetup/OrderLaptop, TeamSetup/PrepareDesk, TeamSetup/RegisterContract): no path checks it where it is used
  NEEDED      Escalation: parameter laptop of TeamSetup (LateTeams → TeamSetup/WhichTeam): no path checks it where it is used
  NEEDED      Escalation: parameter contractFile of TeamSetup (LateTeams → TeamSetup/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of TeamSetup (Teams → TeamSetup/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamSetup (Teams → TeamSetup/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter jobRole of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
  NEEDED      Onboarding: parameter team of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
  NEEDED      Onboarding: parameter workUntil of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of TeamSetup (TeamsAgain → TeamSetup/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamSetup (TeamsAgain → TeamSetup/WhichTeam): no path checks it where it is used
  branches: 16 decision branches, 15 taken by a path
  BRANCH      Escalation/WhichPart:workPart: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       arrange-buddy-arranged (complete)
PASS       arrange-buddy-buddy-kept (complete)
PASS       as-given (complete)
PASS       assign-buddy-assigned (complete)
PASS       assign-buddy-withdrawn (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (complete)
PASS       change-rounds-twice-asked-again (cancelled)
PASS       change-rounds-twice (cancelled)
PASS       chase-survey-chased (complete)
PASS       chase-survey-not-chased (complete)
PASS       check-request-cancel-asked (cancelled)
PASS       complete-request-completed-sets-2-unnamed (cancelled)
PASS       complete-request-completed-sets (complete)
PASS       complete-request-completed (complete)
PASS       complete-request-request-dropped (cancelled)
PASS       complete (complete)
PASS       request-cancel-asked-asked-again (cancelled)
PASS       request-cancel-asked (cancelled)
PASS       request-requested-in-part-arm-1 (complete)
PASS       request-requested-in-part-arm-2 (complete)
PASS       request-requested-in-part-arm-3 (complete)
PASS       request-requested-in-part-arm-4 (complete)
PASS       return-request-cancel-asked (cancelled)
PASS       revise-welcome-withdrawn (cancelled)
PASS       schedule-follow-up-follow-up-set (complete)
PASS       schedule-follow-up-follow-up-unset (complete)
PASS       send-welcome-withdrawn (cancelled)
PASS       team-setup-attach-contract-contract-given (complete)
FAIL       team-setup-attach-contract-turned-down-elsewhere (children TeamSetup: 5, expected 4)
PASS       team-setup-order-laptop-out-of-stock (complete)
FAIL       team-setup-pick-laptop-turned-down-elsewhere (children TeamSetup: 5, expected 4)
PASS       team-setup-pick-laptop-wait-picked (complete)
FAIL       team-setup-prepare-desk-turned-down-elsewhere (children TeamSetup: 5, expected 4)
FAIL       team-undo-see-to-undo-undo-unsettled-twice (children TeamSetup: 4, expected 3)
FAIL       team-undo-undo-facilities-undo-refused (children TeamSetup: 4, expected 3)
FAIL       team-undo-undo-payroll-undo-refused (children TeamSetup: 4, expected 3)
FAIL       teams-again-all-confirmed (children TeamSetup: 5, expected 4)
PASS       tell-manager-withdrawn (cancelled)
PASS       wait-to-send-cancel-asked-asked-again (cancelled)
PASS       wait-to-send-cancel-asked (cancelled)
FAIL       work-and-decision-not-moved (children TeamSetup: 4, expected 3)
PASS       write-welcome-withdrawn (cancelled)
AMBIGUOUS  complete: its checks also pass on team-setup-attach-contract-contract-given (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Escalation: 3 of 10 pair(s) no path's trace takes, each on a covering route: LateTeams:childFailed, HeadDecides:reask, TellTeams:reask
  unproved  Onboarding: 37 of 103 pair(s) no path's trace takes, each on a covering route: Intake/CheckRequest:reask, Intake/ReturnRequest:reask, Intake/CompleteRequest:cancelAsked, Intake/CompleteRequest:reask, UndoTeams:childFailed, Preparation/Teams:childFailed, Preparation/Teams:cancelAsked, Welcome/WriteWelcome:cancelAsked, Preparation/WorkAndDecision:childFailed, Preparation/WorkAndDecision:cancelAsked, Welcome/ReviewWelcome:deadlinePassed, Welcome/ReviewWelcome:cancelAsked …
  unproved  TeamSetup: 15 of 35 pair(s) no path's trace takes, each on a covering route: Equipment/OrderLaptop:deadlinePassed, Equipment/OrderLaptop:reask, PrepareDesk:deadlinePassed, PrepareDesk:reask, Contract/RegisterContract:deadlinePassed, Contract/RegisterContract:reask, Equipment/PickLaptop:deadlinePassed, Equipment/PickLaptop:reask, Equipment/OrderLaptopLate:unconfirmed, PrepareDeskLate:unconfirmed, Contract/AttachContract:deadlinePassed, Contract/AttachContract:reask …
  unproved  TeamUndo: 4 of 16 pair(s) no path's trace takes, each on a covering route: UndoIt:reask, UndoFacilities:reask, UndoPayroll:reask, SeeToUndo:reask
(the paths a deadline ends, the timers shortened:)
PASS       meet-buddy-late-meeting-late (complete)
PASS       review-welcome-deadline-passed-sent-as-it-stood (cancelled)
PASS       revise-welcome-late-revision-late (complete)
PASS       survey-late (complete)
FAIL       team-setup-attach-contract-deadline-passed-late-elsewhere (children TeamSetup: 5, expected 4)
FAIL       team-setup-order-laptop-deadline-passed-late-elsewhere (children TeamSetup: 5, expected 4)
FAIL       team-setup-pick-laptop-deadline-passed-late-elsewhere (children TeamSetup: 5, expected 4)
FAIL       team-setup-prepare-desk-deadline-passed-late-elsewhere (children TeamSetup: 5, expected 4)
FAIL       team-setup-register-contract-deadline-passed-late-elsewhere (children TeamSetup: 5, expected 4)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `revise-welcome-late-revision-late`, `meet-buddy-late-meeting-late`, `survey-late`, `team-setup-order-laptop-deadline-passed-late-elsewhere`, `team-setup-pick-laptop-deadline-passed-late-elsewhere`, `team-setup-prepare-desk-deadline-passed-late-elsewhere`, `team-setup-attach-contract-deadline-passed-late-elsewhere`, `team-setup-register-contract-deadline-passed-late-elsewhere`, `review-welcome-deadline-passed-sent-as-it-stood`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/Request: requestDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/CompleteRequest: requestDropped → the end cancelled: sent as cancelled
EVENT   Onboarding/RatingLow: fine → the end complete: sent as complete
EVENT   Onboarding/FollowUp: held → the end complete: sent as complete
EVENT   Onboarding/WorkStarted: nothingToUndo → the end cancelled: sent as cancelled
EVENT   Onboarding/UndoTeams: allUndone → the end cancelled: sent as cancelled
EVENT   Escalation/TellTeams: teamsInformed → the end moved: sent as moved
EVENT   Escalation/TellTeams: teamsNotInformed → the end moved: sent as moved
EVENT   TeamSetup/OrderLaptop: itDeclined → the end turnedDown: sent as turnedDown
EVENT   TeamSetup/PickLaptop: pickDeclined → the end turnedDown: sent as turnedDown
EVENT   TeamSetup/PrepareDesk: facilitiesDeclined → the end turnedDown: sent as turnedDown
EVENT   TeamSetup/AttachContract: contractRefused → the end turnedDown: sent as turnedDown
EVENT   TeamSetup/RegisterContract: payrollDeclined → the end turnedDown: sent as turnedDown
EVENT   TeamSetup/OrderLaptopLate: late → the end unconfirmed: sent as unconfirmed
EVENT   TeamSetup/PickLaptopLate: late → the end unconfirmed: sent as unconfirmed
EVENT   TeamSetup/PrepareDeskLate: late → the end unconfirmed: sent as unconfirmed
EVENT   TeamSetup/AttachContractLate: late → the end unconfirmed: sent as unconfirmed
EVENT   TeamSetup/RegisterContractLate: late → the end unconfirmed: sent as unconfirmed
```

## Findings

- contested `D5:TeamSetup/Equipment`: "Equipment" shares 1 cells inside and declares 1 outputs and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells The writer's reason: the phase holds a loop of the source, whose steps belong together
- unchecked `needed:Escalation`: parameter owner of TeamSetup (LateTeams → TeamSetup/WhichTeam, TeamSetup/KeepModel, TeamSetup/KeepContract, TeamSetup/Publish): no path checks it where it is used
- unchecked `needed:Escalation`: parameter hireName of TeamSetup (LateTeams → TeamSetup/OrderLaptop, TeamSetup/PickLaptop, TeamSetup/PrepareDesk, TeamSetup/RegisterContract, TeamSetup/AttachContract): no path checks it where it is used
- unchecked `needed:Escalation`: parameter jobRole of TeamSetup (LateTeams → TeamSetup/OrderLaptop): no path checks it where it is used
- unchecked `needed:Escalation`: parameter team of TeamSetup (LateTeams → TeamSetup/OrderLaptop, TeamSetup/PrepareDesk): no path checks it where it is used
- unchecked `needed:Escalation`: parameter startDate of TeamSetup (LateTeams → TeamSetup/OrderLaptop, TeamSetup/PrepareDesk, TeamSetup/RegisterContract): no path checks it where it is used
- unchecked `needed:Escalation`: parameter laptop of TeamSetup (LateTeams → TeamSetup/WhichTeam): no path checks it where it is used
- unchecked `needed:Escalation`: parameter contractFile of TeamSetup (LateTeams → TeamSetup/WhichTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter laptop of TeamSetup (Teams → TeamSetup/WhichTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of TeamSetup (Teams → TeamSetup/WhichTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter jobRole of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter team of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter laptop of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter workUntil of Escalation (WorkAndDecision → Escalation/LateTeams): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter laptop of TeamSetup (TeamsAgain → TeamSetup/WhichTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of TeamSetup (TeamsAgain → TeamSetup/WhichTeam): no path checks it where it is used
- contested `path:team-setup-attach-contract-turned-down-elsewhere`: children TeamSetup: 5, expected 4 (this path: one TeamSetup: `AttachContract` sends `turnedDown`, on the route of `teams-again-all-confirmed`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-setup-pick-laptop-turned-down-elsewhere`: children TeamSetup: 5, expected 4 (this path: one TeamSetup: `PickLaptop` sends `turnedDown`, on the route of `teams-again-all-confirmed`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-setup-prepare-desk-turned-down-elsewhere`: children TeamSetup: 5, expected 4 (this path: one TeamSetup: `PrepareDesk` sends `turnedDown`, on the route of `teams-again-all-confirmed`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-undo-see-to-undo-undo-unsettled-twice`: children TeamSetup: 4, expected 3 (this path: one TeamUndo: `SeeToUndo` sends `undoUnsettled` back to `WhoseUndo` twice, on the route of `work-and-decision-not-moved`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 4 times: three in Teams and the late one in Escalation's LateTeams; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-undo-undo-facilities-undo-refused`: children TeamSetup: 4, expected 3 (this path: one TeamUndo: `UndoFacilities` sends `undoRefused`, on the route of `work-and-decision-not-moved`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 4 times: three in Teams and the late one in Escalation's LateTeams; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-undo-undo-payroll-undo-refused`: children TeamSetup: 4, expected 3 (this path: one TeamUndo: `UndoPayroll` sends `undoRefused`, on the route of `work-and-decision-not-moved`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 4 times: three in Teams and the late one in Escalation's LateTeams; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:teams-again-all-confirmed`: children TeamSetup: 5, expected 4 (this path: `TeamsAgain` sends `allConfirmed` back to `Gather` once) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:work-and-decision-not-moved`: children TeamSetup: 4, expected 3 (this path: `WorkAndDecision` sends `notMoved` back to `UndoTeams` once) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 4 times: three in Teams and the late one in Escalation's LateTeams; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-setup-attach-contract-deadline-passed-late-elsewhere`: children TeamSetup: 5, expected 4 (this path: one TeamSetup: `AttachContract`'s deadline passes, on the route of `teams-again-all-confirmed`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-setup-order-laptop-deadline-passed-late-elsewhere`: children TeamSetup: 5, expected 4 (this path: one TeamSetup: `OrderLaptop`'s deadline passes, on the route of `teams-again-all-confirmed`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-setup-pick-laptop-deadline-passed-late-elsewhere`: children TeamSetup: 5, expected 4 (this path: one TeamSetup: `PickLaptop`'s deadline passes, on the route of `teams-again-all-confirmed`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-setup-prepare-desk-deadline-passed-late-elsewhere`: children TeamSetup: 5, expected 4 (this path: one TeamSetup: `PrepareDesk`'s deadline passes, on the route of `teams-again-all-confirmed`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).
- contested `path:team-setup-register-contract-deadline-passed-late-elsewhere`: children TeamSetup: 5, expected 4 (this path: one TeamSetup: `RegisterContract`'s deadline passes, on the route of `teams-again-all-confirmed`) The writer's reason: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice).

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `complete` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-completed` | `complete` | `CompleteRequest` sends `completed` back to `CheckRequest` twice, the second round with the same answers |
| `work-and-decision-not-moved` | `cancelled` | `WorkAndDecision` sends `notMoved` back to `UndoTeams` once |
| `write-welcome-withdrawn` | `cancelled` | `WriteWelcome` sends `withdrawn` back to `UndoTeams` once |
| `revise-welcome-withdrawn` | `cancelled` | `ReviseWelcome` sends `withdrawn` back to `UndoTeams` once |
| `send-welcome-withdrawn` | `cancelled` | `SendWelcome` sends `withdrawn` back to `UndoTeams` once |
| `tell-manager-withdrawn` | `cancelled` | `TellManager` sends `withdrawn` back to `UndoTeams` once |
| `assign-buddy-assigned` | `complete` | `AssignBuddy` sends `assigned` back to `WaitDayOne` once |
| `assign-buddy-withdrawn` | `cancelled` | `AssignBuddy` sends `withdrawn` back to `UndoTeams` once |
| `arrange-buddy-arranged` | `complete` | `ArrangeBuddy` sends `arranged` back to `MeetBuddy` twice, the second round with the same answers |
| `arrange-buddy-buddy-kept` | `complete` | `ArrangeBuddy` sends `buddyKept` back to `MeetBuddy` twice, the second round with the same answers |
| `chase-survey-chased` | `complete` | `ChaseSurvey` sends `chased` back to `Survey` twice, the second round with the same answers |
| `chase-survey-not-chased` | `complete` | `ChaseSurvey` sends `notChased` back to `Survey` twice, the second round with the same answers |
| `schedule-follow-up-follow-up-set` | `complete` | `ScheduleFollowUp` sends `followUpSet` back to `FollowUp` twice, the second round with the same answers |
| `schedule-follow-up-follow-up-unset` | `complete` | `ScheduleFollowUp` sends `followUpUnset` back to `FollowUp` twice, the second round with the same answers |
| `teams-again-all-confirmed` | `complete` | `TeamsAgain` sends `allConfirmed` back to `Gather` once |
| `revise-welcome-late-revision-late` | `complete` | `ReviseWelcomeLate` sends `revisionLate` back to `SendWelcome` once |
| `meet-buddy-late-meeting-late` | `complete` | `MeetBuddyLate` sends `meetingLate` back to `ArrangeBuddy` once |
| `survey-late` | `complete` | `SurveyLate` sends `surveyLate` back to `ChaseSurvey` once |
| `request-cancel-asked` | `cancelled` | `Request` is cancelled: `cancelAsked` |
| `teams-cancel-asked` | `cancelled` | `Teams` is cancelled: `cancelAsked` (speculative) |
| `wait-to-send-cancel-asked` | `cancelled` | `WaitToSend` is cancelled: `cancelAsked` |
| `return-request-cancel-asked` | `cancelled` | `ReturnRequest` sends `cancelAsked`, declined |
| `check-request-cancel-asked` | `cancelled` | `CheckRequest` sends `cancelAsked`, declined |
| `complete-request-request-dropped` | `cancelled` | `CompleteRequest` sends `cancelled` (`requestDropped`), declined |
| `request-requested-in-part-arm-1` | `complete` | `Request` sends `requestedInPart` by the arm 1 of its condition: `!has(answer.hireName)` |
| `request-requested-in-part-arm-2` | `complete` | `Request` sends `requestedInPart` by the arm 2 of its condition: `answer.hireName == ""` |
| `request-requested-in-part-arm-3` | `complete` | `Request` sends `requestedInPart` by the arm 3 of its condition: `!has(answer.jobRole)` |
| `request-requested-in-part-arm-4` | `complete` | `Request` sends `requestedInPart` by the arm 4 of its condition: `answer.jobRole == ""` |
| `complete-request-completed-sets` | `complete` | `CompleteRequest` sets `buddy` where `has(answer.buddy)`, `contractFile` where `has(answer.contractFile)` |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `team-setup-order-laptop-out-of-stock` | `complete` | one TeamSetup: `OrderLaptop` sends `outOfStock`, on the route of `complete` |
| `team-setup-order-laptop-deadline-passed-late-elsewhere` | `complete` | one TeamSetup: `OrderLaptop`'s deadline passes, on the route of `teams-again-all-confirmed` |
| `team-setup-pick-laptop-wait-picked` | `complete` | one TeamSetup: `PickLaptop` sends `waitPicked`, on the route of `complete` |
| `team-setup-pick-laptop-turned-down-elsewhere` | `complete` | one TeamSetup: `PickLaptop` sends `turnedDown`, on the route of `teams-again-all-confirmed` |
| `team-setup-pick-laptop-deadline-passed-late-elsewhere` | `complete` | one TeamSetup: `PickLaptop`'s deadline passes, on the route of `teams-again-all-confirmed` |
| `team-setup-prepare-desk-turned-down-elsewhere` | `complete` | one TeamSetup: `PrepareDesk` sends `turnedDown`, on the route of `teams-again-all-confirmed` |
| `team-setup-prepare-desk-deadline-passed-late-elsewhere` | `complete` | one TeamSetup: `PrepareDesk`'s deadline passes, on the route of `teams-again-all-confirmed` |
| `team-setup-attach-contract-contract-given` | `complete` | one TeamSetup: `AttachContract` sends `contractGiven`, on the route of `complete` |
| `team-setup-attach-contract-turned-down-elsewhere` | `complete` | one TeamSetup: `AttachContract` sends `turnedDown`, on the route of `teams-again-all-confirmed` |
| `team-setup-attach-contract-deadline-passed-late-elsewhere` | `complete` | one TeamSetup: `AttachContract`'s deadline passes, on the route of `teams-again-all-confirmed` |
| `team-setup-register-contract-deadline-passed-late-elsewhere` | `complete` | one TeamSetup: `RegisterContract`'s deadline passes, on the route of `teams-again-all-confirmed` |
| `team-undo-see-to-undo-undo-unsettled-twice` | `cancelled` | one TeamUndo: `SeeToUndo` sends `undoUnsettled` back to `WhoseUndo` twice, on the route of `work-and-decision-not-moved` |
| `team-undo-undo-facilities-undo-refused` | `cancelled` | one TeamUndo: `UndoFacilities` sends `undoRefused`, on the route of `work-and-decision-not-moved` |
| `team-undo-undo-payroll-undo-refused` | `cancelled` | one TeamUndo: `UndoPayroll` sends `undoRefused`, on the route of `work-and-decision-not-moved` |
| `review-welcome-deadline-passed-sent-as-it-stood` | `cancelled` | `ReviewWelcome`'s deadline passes: `deadlinePassed`; there `SentApproved` sends `sentAsItStood` |
| `complete-request-completed-sets-2-unnamed` | `cancelled` | `CompleteRequest` sets `buddy` where not `has(answer.buddy)`, `contractFile` where not `has(answer.contractFile)`; there `BuddyNamed` sends `unnamed` |
| `as-given` | `complete` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `change-rounds-twice-asked-again` | `cancelled` | loop `changeRounds` taken twice, then left before its bound; asked again first (a needed answer left blank, a cancel declined): `WriteWelcome`, `ReviewWelcome`, `ReviseWelcome` (speculative) |
| `request-cancel-asked-asked-again` | `cancelled` | `Request` is cancelled: `cancelAsked`; asked again first (a needed answer left blank, a cancel declined): `Request` (speculative) |
| `wait-to-send-cancel-asked-asked-again` | `cancelled` | `WaitToSend` is cancelled: `cancelAsked`; asked again first (a needed answer left blank, a cancel declined): `WaitToSend` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
teams-cancel-asked: NOT ENDED  teams-cancel-asked (expected cancelled; no end within 60s: a wrong answer, a trigger that never fires, or a slow agent: CHECK_LIMIT; see the end of logs/check/teams-cancel-asked.txt and inspect)
```

Notes:
- no writer of reviewVerdict before it is read
- no writer of teamsStarted before it is read
- path teams-again-team-missing dropped: not realizable by the generated data (WorkAndDecision: Escalation does not reach workEnded or moved (WhichPart:decisionPart > HeadDecides ends reask))
- path teams-again-team-missing-once dropped: not realizable by the generated data (WorkAndDecision: Escalation does not reach workEnded or moved (WhichPart:decisionPart > HeadDecides ends reask))
- path request-requested-in-part dropped: not realizable by the generated data (CompleteRequest sends reask, not completed)
- path teams-again-team-missing-none dropped: not realizable by the generated data (WorkAndDecision: Escalation has no end outside the join)
- path teams-again-team-missing-once-none dropped: not realizable by the generated data (WorkAndDecision: Escalation has no end outside the join)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `short-notice` | What happens when the request comes in with fewer than five working days left before the start date? | Escalate to the Head of People at once, while the three teams still start their work in parallel. The five-working-day condition ("has not confirmed five working days before the start date") is already met, and the Head of People can move the date or cancel. The text does not address a late request outright. | assume | Onboarding: Teams' deadline has already passed on short notice, so Escalate follows at once; WorkAndDecision runs the teams' work (Escalation: LateTeams) and the Head of People's decision (HeadDecides) at the same time |
| `who-withdraws` | Who records that the offer is withdrawn, and so cancels the onboarding? | People Ops records the withdrawal and cancels the onboarding, whoever brings the news. This is practice, not text: People Ops owns the process and normally handles offers. | fact | Onboarding.cancel, role people-ops |
| `after-cancel` | When the onboarding is cancelled, must the teams undo what they did (laptop, accounts, badge, desk, contract)? | Yes, each team undoes what it has done or started: IT disables the accounts and cancels or takes back the laptop, Facilities voids the badge and releases the desk, and Payroll removes the contract registration. This is practice, not text: live accounts, badges or payroll entries must not be left for someone who will not join. | fact | Onboarding.cancel.next (WorkStarted), WorkAndDecision's notMoved and People Ops' own cancels lead to UndoTeams and the process TeamUndo |
| `moved-date` | When the start date is moved, do the teams that had confirmed confirm again? | No, only the missing teams still confirm. Teams that already confirmed are told the new date but need not confirm again, because the text says "the process continues with the new date", not that it restarts. | assume | The skipIf of TeamsAgain and of Escalation's LateTeams spares the confirmed teams; Escalation: TellTeams has the teams told the new date |
| `late-review` | What if the manager has not finished reviewing the welcome email three working days before the start date? | It goes out on time as it stands, and People Ops tells the manager, because the purpose is that the new hire has the details before starting and the text already allows sending it as it stands when review drags on. If the send date has already passed when the email is written, send it as soon as it is written, without holding it for review past the start date. | assume | Onboarding: the deadline sendAt of ReviewWelcome and ReviseWelcome, SendWelcome, SentApproved, TellManager |
| `first-week-undone` | How does the onboarding end when the buddy does not meet the new hire, the survey is refused, or a needed follow-up is not held? | People Ops steps in and it goes on: they arrange a buddy, chase the survey and schedule the follow-up, and the onboarding stays open until complete. The text allows cancellation only when "the offer is withdrawn at any point before day one"; the chasing itself is practice. | fact | Onboarding: ArrangeBuddy, ChaseSurvey and ScheduleFollowUp lead back to MeetBuddy, Survey and FollowUp |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- IT tries again one day after the manager chose to wait, not on the next working day: A wait has a fixed length. After a Friday the task opens on Saturday and stays open until IT takes it up on the next working day; a wait may also end up to a day after the confirmation deadline, and the escalation follows then. (source: "waiting means IT tries again the next working day")
- Working days are Monday to Friday; public holidays are not counted out: The source names no holiday calendar and the rules have none. (source: "three working days before the start date")
- The buddy, the manager and the new hire are addressed as roles, with the person's name in the message; that an assigned buddy is from the team is asked, not checked: A form is addressed to a role, not to one person, and the process has no list of the team's members. (source: "People Ops assigns one from the team")
- The path expects 4 TeamSetup children; the run rightly has 5: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 4 TeamSetup children; the run rightly has 5: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 4 TeamSetup children; the run rightly has 5: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 3 TeamSetup children; the run rightly has 4: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 4 times: three in Teams and the late one in Escalation's LateTeams; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 3 TeamSetup children; the run rightly has 4: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 4 times: three in Teams and the late one in Escalation's LateTeams; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 3 TeamSetup children; the run rightly has 4: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 4 times: three in Teams and the late one in Escalation's LateTeams; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 4 TeamSetup children; the run rightly has 5: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 3 TeamSetup children; the run rightly has 4: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 4 times: three in Teams and the late one in Escalation's LateTeams; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 4 TeamSetup children; the run rightly has 5: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 4 TeamSetup children; the run rightly has 5: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 4 TeamSetup children; the run rightly has 5: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 4 TeamSetup children; the run rightly has 5: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- The path expects 4 TeamSetup children; the run rightly has 5: The expected count leaves out the child that LateTeams starts inside the Escalation child. On this route one team has not confirmed when the onboarding is escalated, so TeamSetup runs 5 times: three in Teams, the late one in Escalation's LateTeams, and the same one again in TeamsAgain; the two confirmed teams are skipped. The late team must go on with its work while the Head of People decides, as the owner answered (short-notice). (source: "People Ops escalates to the Head of People")
- Onboarding: a cancel turned down in Teams, WorkAndDecision, TeamsAgain is not offered again there: to offer it anew the step would start over: its children stopped, its timer from the beginning; the next step that waits offers it

## Assumptions and ambiguities

- The welcome email, day one and the confirmation deadline count from 09:00 UTC, the end of the week from Friday 15:00 UTC: The source gives days, not hours. (source: "At the end of the week")
- The manager may attach the signed contract file to the request: The source says it may be attached, not where; when it is not, People Ops is asked. (source: "if it is not attached, Payroll asks People Ops for it")
- A team that turns its work down is escalated at once, like one that did not confirm in time: It will not confirm, so waiting for the deadline changes nothing. (source: "If any of the three teams has not confirmed")
- A moved start date is later than the present one: The date is moved because the teams need more time. (source: "moves the start date")
- People Ops assigns a missing buddy once the welcome email is sent, before day one: The buddy must be known on day one. (source: "If no buddy was named, People Ops assigns one from the team")
- A buddy silent for eight hours, or a survey silent for three days, brings People Ops in: The owner has People Ops step in, without saying after how long. (source: "meets the new hire")
- When a team turns the undoing down, People Ops sees to it that it is undone, else the team is asked again: The owner says nothing may be left live for someone who will not join. (source: "The onboarding is cancelled")
- A team still at work when the Head of People moves the date goes on with its open task until it confirms or the old day one comes; if still missing then, it gets the task afresh with the new date's deadline: Its work need not start over; People Ops tells it the new date at once. Where the date moves by a few days only, the next escalation can come after the new deadline. (source: "the process continues with the new date")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 4388 lines of JSON; 4 process(es), 63 leaves (0 agent), 74 states with composites;
- library: 65 generated files, 23313 lines; 53 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_manager as manager
  actor role_people_ops as people-ops
  participant Shared as Run's shared data
  participant TeamSetup as TeamSetup
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  participant Escalation as Escalation
  actor role_head_of_people as head of people
  participant TeamUndo as TeamUndo
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Note over Onboarding: Intake
  Onboarding->>role_manager: Request: asks request
  role_manager-->>Onboarding: answers request
  Onboarding->>role_people_ops: Request: asks withdrawRequest
  role_people_ops-->>Onboarding: answers withdrawRequest
  Onboarding->>role_people_ops: CheckRequest: asks checkRequest
  role_people_ops-->>Onboarding: answers checkRequest
  Onboarding->>role_people_ops: ReturnRequest: asks returnRequest
  role_people_ops-->>Onboarding: answers returnRequest
  Onboarding->>role_manager: CompleteRequest: asks completeRequest
  role_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: ReturnRequest —returned→ CompleteRequest
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: Preparation
  Onboarding->>role_people_ops: Teams: asks withdrawTeams
  role_people_ops-->>Onboarding: answers withdrawTeams
  Shared-->>Onboarding: Teams reads setup/*.md
  loop each item of constants.teams
    Onboarding->>+TeamSetup: Teams spawns TeamSetup (owner, hireName, jobRole, team, startDate, laptop, contractFile, confirmBy)
      Note over TeamSetup: Equipment
      TeamSetup->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamSetup: answers orderLaptop
      TeamSetup->>role_manager: PickLaptop: asks pickLaptop
      role_manager-->>TeamSetup: answers pickLaptop
      TeamSetup->>Shared: KeepModel writes setup/laptop-*.txt
      Note over TeamSetup: again: KeepModel —modelKept→ OrderLaptop
      Note over TeamSetup: again: WaitForStock —dayPassed→ OrderLaptop
      TeamSetup->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamSetup: answers prepareDesk
      Note over TeamSetup: Contract
      TeamSetup->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamSetup: answers registerContract
      TeamSetup->>role_people_ops: AttachContract: asks attachContract
      role_people_ops-->>TeamSetup: answers attachContract
      TeamSetup->>Shared: KeepContract writes setup/contract-*.txt
      Note over TeamSetup: again: KeepContract —contractKept→ RegisterContract
      TeamSetup->>Shared: Publish writes setup/*.md
      Note over TeamSetup: again: PrepareDesk —deskReady→ Publish
      Note over TeamSetup: again: Contract —registered→ Publish
    TeamSetup-->>-Onboarding: turnedDown | confirmed | unconfirmed (Teams joins)
  end
  Shared-->>Onboarding: Gather reads setup/facilities.md
  Shared-->>Onboarding: Gather reads setup/it.md
  Shared-->>Onboarding: Gather reads setup/payroll.md
  Shared-->>Onboarding: Escalate reads setup/*.md
  Shared-->>Onboarding: Escalate reads setup/contract-payroll.txt
  Shared-->>Onboarding: Escalate reads setup/laptop-it.txt
  Onboarding->>role_people_ops: WorkAndDecision: asks withdrawWorkAndDecision
  role_people_ops-->>Onboarding: answers withdrawWorkAndDecision
  loop each item of constants.escalationParts
    Onboarding->>+Escalation: WorkAndDecision spawns Escalation (hireName, jobRole, team, startDate, laptop, contractFile, part, workUntil)
      Shared-->>Escalation: LateTeams reads setup/*.md
      loop each item of constants.teams
        Escalation->>+TeamSetup: LateTeams spawns TeamSetup (owner, hireName, jobRole, team, startDate, laptop, contractFile, confirmBy)
          Note over TeamSetup: Equipment
          TeamSetup->>role_it: OrderLaptop: asks orderLaptop
          role_it-->>TeamSetup: answers orderLaptop
          TeamSetup->>role_manager: PickLaptop: asks pickLaptop
          role_manager-->>TeamSetup: answers pickLaptop
          TeamSetup->>Shared: KeepModel writes setup/laptop-*.txt
          Note over TeamSetup: again: KeepModel —modelKept→ OrderLaptop
          Note over TeamSetup: again: WaitForStock —dayPassed→ OrderLaptop
          TeamSetup->>role_facilities: PrepareDesk: asks prepareDesk
          role_facilities-->>TeamSetup: answers prepareDesk
          Note over TeamSetup: Contract
          TeamSetup->>role_payroll: RegisterContract: asks registerContract
          role_payroll-->>TeamSetup: answers registerContract
          TeamSetup->>role_people_ops: AttachContract: asks attachContract
          role_people_ops-->>TeamSetup: answers attachContract
          TeamSetup->>Shared: KeepContract writes setup/contract-*.txt
          Note over TeamSetup: again: KeepContract —contractKept→ RegisterContract
          TeamSetup->>Shared: Publish writes setup/*.md
          Note over TeamSetup: again: PrepareDesk —deskReady→ Publish
          Note over TeamSetup: again: Contract —registered→ Publish
        TeamSetup-->>-Escalation: turnedDown | confirmed | unconfirmed (LateTeams joins)
      end
      Escalation->>role_head_of_people: HeadDecides: asks headDecides
      role_head_of_people-->>Escalation: answers headDecides
      Escalation->>Shared: PublishDate writes setup/date-*.txt
      Escalation->>Shared: PublishDate writes setup/day-*.txt
      Escalation->>role_people_ops: TellTeams: asks tellTeams
      role_people_ops-->>Escalation: answers tellTeams
    Escalation-->>-Onboarding: workEnded | childFailed | notMoved | moved (WorkAndDecision joins)
  end
  Shared-->>Onboarding: RecordDecision reads setup/contract-payroll.txt
  Shared-->>Onboarding: RecordDecision reads setup/date-decision.txt
  Shared-->>Onboarding: RecordDecision reads setup/day-decision.txt
  Shared-->>Onboarding: RecordDecision reads setup/laptop-it.txt
  Onboarding->>role_people_ops: TeamsAgain: asks withdrawTeamsAgain
  role_people_ops-->>Onboarding: answers withdrawTeamsAgain
  Shared-->>Onboarding: TeamsAgain reads setup/*.md
  loop each item of constants.teams
    Onboarding->>+TeamSetup: TeamsAgain spawns TeamSetup (owner, hireName, jobRole, team, startDate, laptop, contractFile, confirmBy)
      Note over TeamSetup: Equipment
      TeamSetup->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamSetup: answers orderLaptop
      TeamSetup->>role_manager: PickLaptop: asks pickLaptop
      role_manager-->>TeamSetup: answers pickLaptop
      TeamSetup->>Shared: KeepModel writes setup/laptop-*.txt
      Note over TeamSetup: again: KeepModel —modelKept→ OrderLaptop
      Note over TeamSetup: again: WaitForStock —dayPassed→ OrderLaptop
      TeamSetup->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamSetup: answers prepareDesk
      Note over TeamSetup: Contract
      TeamSetup->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamSetup: answers registerContract
      TeamSetup->>role_people_ops: AttachContract: asks attachContract
      role_people_ops-->>TeamSetup: answers attachContract
      TeamSetup->>Shared: KeepContract writes setup/contract-*.txt
      Note over TeamSetup: again: KeepContract —contractKept→ RegisterContract
      TeamSetup->>Shared: Publish writes setup/*.md
      Note over TeamSetup: again: PrepareDesk —deskReady→ Publish
      Note over TeamSetup: again: Contract —registered→ Publish
    TeamSetup-->>-Onboarding: turnedDown | confirmed | unconfirmed (TeamsAgain joins)
  end
  Note over Onboarding: again: TeamsAgain —allConfirmed→ Gather
  Note over Onboarding: again: TeamsAgain —teamMissing→ Escalate
  Shared-->>Onboarding: UndoTeams reads setup/*.md
  Shared-->>Onboarding: UndoTeams reads undo/*.md
  loop each item of constants.teams
    Onboarding->>+TeamUndo: UndoTeams spawns TeamUndo (owner, hireName, confirmation)
      TeamUndo->>role_it: UndoIt: asks undoIt
      role_it-->>TeamUndo: answers undoIt
      TeamUndo->>role_facilities: UndoFacilities: asks undoFacilities
      role_facilities-->>TeamUndo: answers undoFacilities
      TeamUndo->>role_payroll: UndoPayroll: asks undoPayroll
      role_payroll-->>TeamUndo: answers undoPayroll
      TeamUndo->>Shared: PublishUndo writes undo/*.md
      TeamUndo->>role_people_ops: SeeToUndo: asks seeToUndo
      role_people_ops-->>TeamUndo: answers seeToUndo
      Note over TeamUndo: again: UndoFacilities —undoDone→ PublishUndo
      Note over TeamUndo: again: UndoFacilities —undoRefused→ SeeToUndo
      Note over TeamUndo: again: UndoPayroll —undoDone→ PublishUndo
      Note over TeamUndo: again: UndoPayroll —undoRefused→ SeeToUndo
      Note over TeamUndo: again: SeeToUndo —undoSettled→ PublishUndo
      Note over TeamUndo: again: SeeToUndo —undoUnsettled→ WhoseUndo
    TeamUndo-->>-Onboarding: undone (UndoTeams joins)
  end
  Note over Onboarding: Welcome
  Onboarding->>role_people_ops: WriteWelcome: asks writeWelcome
  role_people_ops-->>Onboarding: answers writeWelcome
  Onboarding->>role_people_ops: WriteWelcome: asks withdrawWriteWelcome
  role_people_ops-->>Onboarding: answers withdrawWriteWelcome
  Onboarding->>role_manager: ReviewWelcome: asks reviewWelcome
  role_manager-->>Onboarding: answers reviewWelcome
  Onboarding->>role_people_ops: ReviewWelcome: asks withdrawReviewWelcome
  role_people_ops-->>Onboarding: answers withdrawReviewWelcome
  Onboarding->>role_people_ops: WaitToSend: asks withdrawWaitToSend
  role_people_ops-->>Onboarding: answers withdrawWaitToSend
  Onboarding->>role_people_ops: ReviseWelcome: asks reviseWelcome
  role_people_ops-->>Onboarding: answers reviseWelcome
  Onboarding->>role_people_ops: ReviseWelcome: asks withdrawReviseWelcome
  role_people_ops-->>Onboarding: answers withdrawReviseWelcome
  Onboarding->>role_people_ops: SendWelcome: asks sendWelcome
  role_people_ops-->>Onboarding: answers sendWelcome
  Onboarding->>role_people_ops: SendWelcome: asks withdrawSendWelcome
  role_people_ops-->>Onboarding: answers withdrawSendWelcome
  Onboarding->>role_people_ops: TellManager: asks tellManager
  role_people_ops-->>Onboarding: answers tellManager
  Onboarding->>role_people_ops: TellManager: asks withdrawTellManager
  role_people_ops-->>Onboarding: answers withdrawTellManager
  Note over Onboarding: again: ReviewWelcome —roundsSpent→ WaitToSend
  Note over Onboarding: again: ReviewWelcome —reviewDropped→ WaitToSend
  Note over Onboarding: again: ReviseWelcome —revised→ ComposeWelcome
  Note over Onboarding: again: ReviewWelcomeLate —reviewLate→ SendWelcome
  Note over Onboarding: again: ReviseWelcomeLate —revisionLate→ SendWelcome
  Note over Onboarding: DayOne
  Onboarding->>role_people_ops: WaitDayOne: asks withdrawWaitDayOne
  role_people_ops-->>Onboarding: answers withdrawWaitDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_people_ops: AssignBuddy: asks withdrawAssignBuddy
  role_people_ops-->>Onboarding: answers withdrawAssignBuddy
  Onboarding->>role_buddy: MeetBuddy: asks meetBuddy
  role_buddy-->>Onboarding: answers meetBuddy
  Onboarding->>role_people_ops: ArrangeBuddy: asks arrangeBuddy
  role_people_ops-->>Onboarding: answers arrangeBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ WaitDayOne
  Note over Onboarding: again: ArrangeBuddy —arranged→ MeetBuddy
  Note over Onboarding: again: ArrangeBuddy —buddyKept→ MeetBuddy
  Note over Onboarding: again: MeetBuddyLate —meetingLate→ ArrangeBuddy
  Note over Onboarding: Feedback
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: ChaseSurvey: asks chaseSurvey
  role_people_ops-->>Onboarding: answers chaseSurvey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Onboarding->>role_people_ops: ScheduleFollowUp: asks scheduleFollowUp
  role_people_ops-->>Onboarding: answers scheduleFollowUp
  Note over Onboarding: again: ChaseSurvey —chased→ Survey
  Note over Onboarding: again: ChaseSurvey —notChased→ Survey
  Note over Onboarding: again: SurveyLate —surveyLate→ ChaseSurvey
  Note over Onboarding: again: ScheduleFollowUp —followUpSet→ FollowUp
  Note over Onboarding: again: ScheduleFollowUp —followUpUnset→ FollowUp
  Note over Onboarding: again: Preparation —cancelAsked→ WorkStarted
  Note over Onboarding: again: Preparation —notMoved→ UndoTeams
  Note over Onboarding: again: Welcome —withdrawn→ UndoTeams
  Note over Onboarding: again: Welcome —cancelAsked→ WorkStarted
  Note over Onboarding: again: Welcome —told→ DayOne
  Note over Onboarding: again: DayOne —withdrawn→ UndoTeams
  Note over Onboarding: again: DayOne —cancelAsked→ WorkStarted
```

