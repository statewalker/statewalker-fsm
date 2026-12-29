# RESULT

Verified with stand-ins, no real agent tried: 3 process(es) compiled by the Formalize3 compiler from `model.json` (4274 lines) into 68 files (25126 lines). 58 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: MajorIncident, StandDown, Task
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/MajorIncident/process.fsm.json: Join.icPresent "The person joined and found an IC on the call." joins two facts ("and found"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/MajorIncident/process.fsm.json: Join.icMissing "The person joined and found no IC on the call." joins two facts ("and found"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/MajorIncident/process.fsm.json: OpenRoom.roomReady "The scribe posted the roles and started the bot." joins two facts ("and started"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (MajorIncident 113 pairs, 52 covering routes; StandDown 9 pairs, 5 covering routes; Task 13 pairs, 6 covering routes; 28 ms)
cases: ok (54 table leaves, 11723 cases, 47 from cases.json; 666 ms)
  paths-needed: 54 crossings, 48 covered, 6 no path checks; keep 1 of 41 paths: stand-down-confirm-confirmed-later-3
  NEEDED      MajorIncident: parameter incident of StandDown (StopDropped → StandDown/Confirm): no path checks it where it is used
  NEEDED      MajorIncident: parameter change of StandDown (StopDropped → StandDown/Confirm): no path checks it where it is used
  NEEDED      MajorIncident: parameter icNote of StandDown (StopDropped → StandDown/Confirm): no path checks it where it is used
  NEEDED      MajorIncident: parameter incident of StandDown (StopOpen → StandDown/Confirm): no path checks it where it is used
  NEEDED      MajorIncident: parameter change of StandDown (StopOpen → StandDown/Confirm): no path checks it where it is used
  NEEDED      MajorIncident: parameter icNote of StandDown (StopOpen → StandDown/Confirm): no path checks it where it is used
  branches: 14 decision branches, 10 taken by a path
  BRANCH      MajorIncident/ReturnCheck:returnedAfterClosing: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      StandDown/HasStopped:stopped: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      StandDown/HasStopped:mayStillRun: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Task/IsDone:done: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       announce-announcement-missing (incidentOver)
PASS       collect-collected (incidentOver)
PASS       command-public-asked-sets (incidentOver)
PASS       command-public-asked (incidentOver)
PASS       command-work-asked-sets-2 (incidentOver)
PASS       command-work-asked-sets (incidentOver)
PASS       confirm-end-commander-left (incidentOver)
PASS       decide-public-nothing-posted-sets (incidentOver)
PASS       decide-public-post-asked-asked-again (incidentOver)
PASS       decide-public-post-asked-sets-2 (incidentOver)
PASS       decide-public-post-asked-sets (incidentOver)
PASS       decide-public-post-asked (incidentOver)
PASS       declare-over-commander-left (incidentOver)
PASS       delegate-nothing-delegated (incidentOver)
PASS       escalation-severity-rose-asked-again (incidentOver)
PASS       escalation-severity-rose (incidentOver)
PASS       hold-changed (incidentOver)
PASS       hold-watch-stopped (incidentOver)
PASS       incident-over (incidentOver)
PASS       inform-internal-not-informed (incidentOver)
PASS       join-ic-missing-sets-2 (incidentOver)
PASS       join-ic-missing-sets (incidentOver)
PASS       join-ic-present-sets-2 (incidentOver)
PASS       join-ic-present-sets (incidentOver)
PASS       not-joined (notJoined)
PASS       open-room-room-not-ready (incidentOver)
PASS       page-ic-page-skipped (incidentOver)
PASS       page-nobody-paged (incidentOver)
PASS       post-public-not-posted (incidentOver)
PASS       return-check-returned (incidentOver)
PASS       run-tasks-some-open-work-open (incidentOver)
PASS       stand-down-confirm-confirmed-later-3 (incidentOver)
PASS       stand-down-confirm-confirmed-later (incidentOver)
PASS       take-command-command-refused (incidentOver)
PASS       take-command-command-taken-asked-again (incidentOver)
PASS       take-command-command-taken (incidentOver)
PASS       take-notes-not-noted (incidentOver)
PASS       take-over-nobody-took-over (incidentOver)
PASS       take-over-took-over (incidentOver)
PASS       task-do-refused-elsewhere-work-open (incidentOver)
PASS       watch-not-checked (incidentOver)
  unproved  MajorIncident: 46 of 113 pair(s) no path's trace takes, each on a covering route: Join:reask, SetUp/OpenRoom:deadlinePassed, Muster/TakeCommand:deadlinePassed, Public/DecidePublic:reask, SetUp/OpenRoomLate:roomLate, Muster/TakeCommandLate:noAnswer, Public/PostPublic:deadlinePassed, Public/PostPublicLate:postLate, Support/Watch:deadlinePassed, Command:deadlinePassed, Support/InformInternal:deadlinePassed, Support/WatchLate:checkLate …
  unproved  Task: 8 of 13 pair(s) no path's trace takes, each on a covering route: Do:deadlinePassed, Do:reask, DoLate:noUpdate, AskAgain:reported, AskAgain:refused, AskAgain:deadlinePassed, AskAgain:reask, AskAgainLate:stillSilent
(the paths a deadline ends, the timers shortened:)
PASS       command-late-commander-silent (incidentOver)
PASS       command-take-over-both-late (incidentOver)
PASS       hold-late-half-hour-passed (incidentOver)
PASS       hold-watch-both-late (incidentOver)
PASS       inform-internal-late-inform-late (incidentOver)
PASS       inform-internal-take-notes-both-late (incidentOver)
PASS       open-room-late-room-late (incidentOver)
PASS       page-late (incidentOver)
PASS       page-watch-both-late (incidentOver)
PASS       post-public-late-post-late (incidentOver)
PASS       take-command-late-no-answer (incidentOver)
PASS       take-notes-command-both-late (incidentOver)
PASS       take-notes-late-notes-late (incidentOver)
PASS       take-over-take-over-late (incidentOver)
PASS       task-do-deadline-passed-late (incidentOver)
PASS       watch-inform-internal-both-late (incidentOver)
PASS       watch-late-check-late (incidentOver)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `take-over-take-over-late`, `take-command-late-no-answer`, `open-room-late-room-late`, `post-public-late-post-late`, `command-late-commander-silent`, `hold-late-half-hour-passed`, `watch-late-check-late`, `inform-internal-late-inform-late`, `take-notes-late-notes-late`, `page-late`, `command-take-over-both-late`, `hold-watch-both-late`, `watch-inform-internal-both-late`, `inform-internal-take-notes-both-late`, `take-notes-command-both-late`, `page-watch-both-late`, `task-do-deadline-passed-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   MajorIncident/SettleOpen: no generated path sends stopAsked, waitAsked (a path made for it stops: OpenCheck sends nothingOpen, not workOpen): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 3 more: StandDown/Confirm (no generated path sends confirmed, stillRuns); StandDown/HasStopped (no generated path sends stopped, mayStillRun); StandDown/ConfirmLate (no generated path sends noConfirmation)
COVER   MajorIncident/FollowUpPublic: no generated path sends askedAgain, returnedBeforeClosing (a path made for it stops: PublicCheck sends noPublicToClose, not publicToClose): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   MajorIncident/ReturnCheck: no generated path sends returnedAfterClosing (a path made for it stops: ReturnCheck sends returned, not returnedAfterClosing): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   MajorIncident/StopDroppedChildFailed: no generated path sends stopDroppedChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   MajorIncident/RunTasksChildFailed: no generated path sends runTasksChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   MajorIncident/StopOpenChildFailed: no generated path sends stopOpenChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Task/AskAgainLate: no generated path sends stillSilent (a path made for it stops: RunTasks: Task never sends AskAgainLate:stillSilent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
PHASE   MajorIncident/WindUp: dissolved into its parent: it shares 2 cell(s) inside while 7 cross it (a composite groups states that share cells)
EVENT   MajorIncident/Record: recorded → the end incidentOver: sent as incidentOver
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 3 | 3 | 0 |
| 1 | results | 1 | 5 | 0 |
| 1 | words | 4 | 4 | 0 |
| 2 | bounds | 1 | 1 | 0 |
| 2 | results | 3 | 3 | 0 |
| 2 | words | 5 | 0 | 0 |

Sent to the writer:

- high `MajorIncident/Work`: The executive summary and the deputy's severity check run only in Support, reached after Work collects or after Hold. RunTasks waits for every task (up to 40 minutes each with AskAgain) before Support and Command (up to 15 minutes), and Command→page→Command or Command→public→Command never passes Support. Summaries can then be over an hour apart or never sent, and an escalation or an expert's objection waits for the slowest task. (it says: "Provide regular status updates in Slack (roughly every 30mins) to the executive team, giving an executive summary of the current status.") Suggested: Run the deputy's watch and the liaison's summary on their own 30-minute clock alongside Command, Work, Page and Hold, or at least route every return to Command through Support when 30 minutes have passed since the last summary.
- medium `MajorIncident/DecidePublic`: When the problem returns after the closing message (EndCall→returnedAfterClosing→Public), notNow is refused while publicState is closed, and only a successful post changes that state. If the customer liaison declines or stays silent, DecidePublic and PostPublic repeat and the IC cannot reach Command, so no investigation or repair is delegated until a correction is posted. (it says: "the IC withdraws the announcement and returns to investigation and repair, and any public closing message already posted is corrected.") Suggested: Accept notNow while closed once a post has failed (postProblem not empty), keeping publicState closed so the correction is still asked for later.
- medium `MajorIncident/Work`: If one Task child fails, `childFailed` leaves Work and then the whole process. The incident has not recovered, the call is not closed, no incident-record.md is written, and neither declared end applies. (it says: "Once the incident has recovered or is actively recovering, you can announce that the incident is over and that the call is ending.") Suggested: Route childFailed back to Command, keeping the round's tasks in openWork and noting the failure in findings.
- medium `MajorIncident/Hold`: The change the deputy reports goes only into `statusNote`, which the Watch that follows overwrites. If Watch is declined or times out, it becomes "No status from the deputy.", so the change that ended the hold never reaches the IC, the scribe or the record. (it says: "You should add notes to Slack when significant actions are taken, or findings are determined.") Suggested: On `changed`, also append the reported change to `findings`.
- high `MajorIncident/Clear (SettleOpen) and MajorIncident/Work (Delegate)`: When the IC calls work off in SettleOpen, or removes an open line in Delegate to drop it, the decision only changes followUp or openWork. The Task of an expert who answered "working" or "objecting" has already ended and no later state asks that expert anything, so they are never told to stop and may still carry out the repair, even after the call ends. (it says: "do not follow any actions unless told to do so!") Suggested: Before going on, have each expert or sub-team leader whose open task is called off or dropped told so, and have them confirm that they have stopped.
- medium `MajorIncident/Hold`: The change the deputy reports goes only into statusNote, which the next state, Watch, overwrites. If Watch is declined or times out, statusNote becomes "No status from the deputy." and the change never reaches the IC, the notes or the record; even when Watch is answered it survives only if the deputy types it again. (it says: "Monitor the status of the incident, and notify the IC if/when the incident escalates in severity level.") Suggested: On `changed`, also append the change to findings.
- medium `MajorIncident/DeclareOver`: If the problem returns at ConfirmEnd after a first DeclareOver, the second DeclareOver overwrites cleanup and debrief without showing the earlier answers. An IC who writes "none" and false for the second round erases the clean-up work and the debriefing identified in the first from incident-record.md. (it says: "Identify any post-incident clean-up work.") Suggested: Show the earlier cleanup and debrief in DeclareOver and keep them, by appending the new clean-up and keeping debrief true once it was set.
- low `MajorIncident/Join`: The proxy named for someone who cannot join the call is stored in proxy, but no later state, message or record reads it. The IC and the others never learn who speaks for that person on the call. (it says: "If you can't join the call for some reason, you should have a dedicated proxy for the call.") Suggested: Append the proxy's name to findings or the log when joinMode is chatWithProxy.
- medium `MajorIncident/PublicCheck`: The new way to answer notNow while closed (after a correction failed) leaves publicState "closed", and PublicCheck sends only "announced" to ClosePublic. When the IC takes that way, repairs, and ends the call again, the run goes PublicCheck, EndCall, Record, and nobody is asked again for the correction, so the closing message that was wrong is never corrected. (it says: "If the incident was announced publicly, the IC confirms the liaison has posted the closing message before the call is over") Suggested: Have PublicCheck read postProblem and also take publicToClose when publicState is "closed" and postProblem is not empty, so the closing or corrected message is posted before the call ends.
- medium `Task/AskAgain`: The changed message tells the expert to "Report within fifteen minutes", but the ask expires after five (`after: 5m`). An expert who reports at minute eight, as told, is no longer taken: the report is lost, the task comes back as unanswered and the IC may give it to someone else while the first expert is still on it. Suggested: Have AskAgain's message say five minutes, or give the state the deadline the message names.
- medium `MajorIncident/Command`: The new text says "the closing message is out and wrong" whenever `publicState` is closed. If the IC drops off at ConfirmEnd after the closing message was posted, the deputy takes over and reaches Command with no return of the problem, is told to have a correct message corrected, and choosing `public` then refuses `notNow`, so a false correction goes out. Suggested: Say the message is wrong only when the problem has returned ("if the problem is back, have it corrected"), and let `notNow` pass when it has not.
- medium `MajorIncident/RunTasksChildFailed`: When one Task child fails, Collect is skipped and RunTasksChildFailed reads none of the reports the other experts already published. Their findings and completed repairs reach neither the IC, the scribe nor the record, and all tasks are listed as open, so the IC may order a finished repair again. (it says: "Announce all findings to the incident commander.") Suggested: Have RunTasksChildFailed append the reports that exist in shared data to `findings` and count only tasks without a Done report as open.
- high `MajorIncident/Delegate`: A dropped or reassigned task whose expert does not confirm the stop goes back into `openWork`, and the next Delegate form pre-fills `tasks` with all of `openWork`, unmarked. An IC who keeps the pre-filled lines and adds work sends the dropped task to the old expert again through RunTasks, possibly alongside the replacement (two people on one rollback). A silent expert, the usual reason to reassign, takes this route. (it says: "do not follow any actions unless told to do so!") Suggested: Keep unconfirmed dropped tasks in their own list, leave them out of the `tasks` default, and show them to the IC marked as told to stop but not confirmed, so that they run again only if the IC enters them.
- medium `StandDown/Confirm`: The stop form asks only for free text on the state things are left in, so any answer, such as "the rollback is still running, I cannot abort it", is recorded as Stopped and taken off `openWork`. The only other way to answer is to decline, which loses the reason. Suggested: Ask an explicit stopped yes/no along with the state or reason, record Stopped only on yes, and keep the reason on no.
- medium `MajorIncident/DeclareOver`: On the call-off or follow-up route, NoteSettled puts each expert's account of the state they left things in only into `findings`. When all confirm, neither DeclareOver nor ConfirmEnd shows `findings` or `stops.md`, so the IC can end the call without seeing, for example, that a rollback was stopped half-way. (it says: "Identify any post-incident clean-up work.") Suggested: Give DeclareOver the confirmations in `stops.md` (or `findings`) and show them in its message before the IC names the clean-up work.
- medium `MajorIncident/SettleOpen`: If the IC moves work to follow-up and an expert does not confirm, NoteSettled leaves that task out of `followUp`. When the IC then answers `nobodyWorks`, it is recorded only as "Stopped, as the IC checked", so the record loses that it was slated for follow-up. (it says: "follow-ups slated for later") Suggested: Write the task into `followUp` as soon as the IC chooses followUp, or have the `nobodyWorks` answer keep an earlier followUp choice for those tasks.
- low `StandDown/Confirm`: An expert whose work the IC moved to follow-up is told only that "the IC no longer wants you to do this". Neither that it is to be done later nor the IC's comment reaches them, so they are likely to take it as cancelled. (it says: "Move the remaining, non-time-critical discussion to Slack.") Suggested: Pass the IC's choice and comment to StandDown and say in its message when the task is moved to follow-up rather than dropped.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `MajorIncident/DecidePublic`: A closed publicState is taken to mean the problem has returned. If the IC drops off at ConfirmEnd after the closing message and nobody takes over, the run goes Muster→SetUp→Public, where the new IC is told the problem is back and cannot choose notNow. A correction to an accurate closing message is then forced out. (it says: "Announcing publicly is at your discretion as IC.") Suggested: Record that the problem returned (set only by problemBack and returnedBeforeClosing) and require a correction only then.
- medium `MajorIncident/Command`: Only Command treats a silent IC as gone (15 minutes, then TakeOver). Delegate, DecidePublic, SettleOpen, DeclareOver, FollowUpPublic and ConfirmEnd have no time limit, so an IC who drops off without declining while one of these is open leaves the response waiting forever and the deputy is never asked. (it says: "The deputy becomes IC, announces it on the call and in Slack, and names a new deputy.") Suggested: Give each of the IC's steps a time limit that leads to TakeOver, as Command has.
- medium `MajorIncident/DecidePublic`: A declined DecidePublic, which is how an IC dropping off shows elsewhere, is taken as 'unsure': the customer liaison is told to announce publicly although no IC decided it. The deputy is not asked to take over at that point. (it says: "Announcing publicly is at your discretion as IC.") Suggested: On a declined DecidePublic go to TakeOver and let the new IC make the public decision.
- medium `MajorIncident/OpenRoom`: If the scribe declines OpenRoom or lets its five minutes pass, the only trace is a line in `log`. No later ask shows the IC `log`, and nobody is asked again, so the call runs on with the status bot possibly never started and the roles not posted in the room. The run still ends as a success, with the gap noted only in its own record. (it says: "Start our status monitoring bot so that all responders can see the current state without needing to ask.") Suggested: Ask the scribe again, or show the missing setup to the IC in Command so that they can have somebody else post the roles and start the bot.
- medium `MajorIncident/DecidePublic`: `publicState == "closed"` is taken to mean the problem is back. Take this route: the closing message is posted, the IC drops off at ConfirmEnd, the deputy does not take over, and a paged IC passes through SetUp into Public. There `notNow` is refused, so a correction of a correct closing message is demanded from the customer liaison although nothing returned. (it says: "Follow up to ensure the customer liaison wraps up the incident publicly.") Suggested: Record that the problem returned when it is reported, and require a correction only then; otherwise let the IC post nothing and leave the state closed.
- medium `MajorIncident/DecidePublic`: A declined decidePublic, which every other IC ask treats as the IC dropping off, raises `postAsked`. The customer liaison is told to post publicly although no IC decided it or was unsure, and nobody takes over command at that point. (it says: "Announcing publicly is at your discretion as IC. If you are unsure, then announce publicly") Suggested: Route a declined decision to TakeOver as `commanderLeft`, and let the acting IC decide on the announcement.
- low `MajorIncident/TakeNotes`: Pages made or missed (`pageNote`), public messages (`publicNote`) and a change of IC after TakeOver are not added to `findings` or `log`, and the scribe is not shown them. incident-record.md keeps no paging, no handover and only the last public message. (it says: "You should add notes to Slack when significant actions are taken, or findings are determined.") Suggested: Append each page, public post and handover to `findings` or `log` when it happens.
- low `MajorIncident/SettleOpen`: On `callOff` the record says "Called off", but neither this ask nor any later one says to tell the expert or sub-team to stop. A line removed in Delegate to drop it also vanishes from `openWork` without entering `followUp`, so a repair still running can be left out of the record and the end check. (it says: "Follow instructions from the Incident Commander.") Suggested: Tell the IC in the SettleOpen and Delegate asks to tell those experts to stop, and add lines dropped in Delegate to `followUp`.
- medium `MajorIncident/Public (DecidePublic)`: Declining DecidePublic, as an IC who has dropped off would, raises postAsked, so the customer liaison is told to post publicly although no IC decided it. Nor does the deputy take over, as happens when Command is declined. (it says: "Announcing publicly is at your discretion as IC.") Suggested: Treat a declined DecidePublic as the IC having left and go to TakeOver, keeping the "announce" answer for an IC who says they are unsure.
- low `MajorIncident/Public (DecidePublic)`: If the IC drops off at ConfirmEnd after the closing message is out and the deputy does not take over, Muster leads through SetUp to DecidePublic with publicState "closed". It refuses "notNow" and states that the problem has returned, so the new IC must post a correction although nothing returned. Choosing "public" at Command after a takeover from EndCall does the same. Suggested: Require the correction only when the problem was actually reported back, using a flag set on that route, and not merely because publicState is "closed".
- low `MajorIncident/Command`: The IC's comment is dropped on two choices. With "public", DecidePublic never reads instruction, so what the IC wanted said does not reach the customer liaison unless typed again. With "recovered" or "recovering", no later state and not the record reads it. (it says: "instruct Customer Liaison accordingly") Suggested: Show instruction in DecidePublic, and append the comment given with the ending choice to findings.
- low `MajorIncident/Clear (SettleOpen)`: The comment given with "Wait for it" is not shown in Delegate, where the run goes next; Delegate shows the older Command note instead. It stays in openNote and appears at a later DeclareOver, even when that round had no open work to settle. Suggested: Pass the wait comment into Delegate's instruction, and clear openNote when OpenCheck finds nothing open.
- medium `MajorIncident/Delegate`: A dropped or reassigned task whose expert does not confirm stopping (the usual case for a silent expert) is added back to openWork by Collect. The next Delegate pre-fills its tasks with all of openWork, unmarked, so an IC who keeps the list gives the task they took away back to that expert, possibly beside the replacement doing the same repair. (it says: "do not follow any actions unless told to do so!") Suggested: Keep unconfirmed dropped tasks in their own list: show them to the IC as "told to stop, not confirmed", leave them out of the pre-filled tasks, and keep them open for Clear to settle.
- medium `MajorIncident/PublicCheck`: After a return of the problem, a correction of the closing message that is declined or late may now be passed over with `notNow`. At the end PublicCheck reads only `publicState == "closed"`, so no decision reads `postProblem`: the call ends as done, the public was never told of the return, and the record shows the old closing message as the last one without saying the correction failed. (it says: "any public closing message already posted is corrected") Suggested: When the state is closed and `postProblem` is not empty, route the end through posting the correction or an updated closing message, and name a correction that never went out in the record.
- medium `MajorIncident/Delegate`: A dropped or called-off task whose expert did not confirm stopping is put back into `openWork`, and Delegate prefills it like live work, saying "keep a line to go on with it". An IC who leaves the prefilled list and adds a task (also after choosing `wait` in Clear) spawns a Task that tells the expert to carry out the very action the IC had dropped; removing the line instead is the only way not to. (it says: "do not follow any actions unless told to do so!") Suggested: Keep unconfirmed stops apart from the open work (or mark them), leave them out of the prefilled tasks, and keep them open for Clear.
- low `MajorIncident/SettleOpen`: Work the IC moved to follow-up whose expert does not confirm stopping comes back to SettleOpen. If the IC then answers `nobodyWorks`, it is recorded only as "Stopped, as the IC checked", so the follow-up the IC had decided on is missing from what is left to do. (it says: "You should also add `TODO` notes to the Slack room that indicate follow-ups slated for later.") Suggested: Keep the earlier `followUp` decision for those tasks, so that the record still lists them under "Follow up" along with the IC's check.

## Findings

- untested `cover:MajorIncident/SettleOpen`: no generated path sends stopAsked, waitAsked (a path made for it stops: OpenCheck sends nothingOpen, not workOpen): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 3 more: StandDown/Confirm (no generated path sends confirmed, stillRuns); StandDown/HasStopped (no generated path sends stopped, mayStillRun); StandDown/ConfirmLate (no generated path sends noConfirmation)
- untested `cover:MajorIncident/FollowUpPublic`: no generated path sends askedAgain, returnedBeforeClosing (a path made for it stops: PublicCheck sends noPublicToClose, not publicToClose): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:MajorIncident/ReturnCheck`: no generated path sends returnedAfterClosing (a path made for it stops: ReturnCheck sends returned, not returnedAfterClosing): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:MajorIncident/StopDroppedChildFailed`: no generated path sends stopDroppedChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:MajorIncident/RunTasksChildFailed`: no generated path sends runTasksChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:MajorIncident/StopOpenChildFailed`: no generated path sends stopOpenChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Task/AskAgainLate`: no generated path sends stillSilent (a path made for it stops: RunTasks: Task never sends AskAgainLate:stillSilent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- unchecked `needed:MajorIncident`: parameter incident of StandDown (StopDropped → StandDown/Confirm): no path checks it where it is used
- unchecked `needed:MajorIncident`: parameter change of StandDown (StopDropped → StandDown/Confirm): no path checks it where it is used
- unchecked `needed:MajorIncident`: parameter icNote of StandDown (StopDropped → StandDown/Confirm): no path checks it where it is used
- unchecked `needed:MajorIncident`: parameter incident of StandDown (StopOpen → StandDown/Confirm): no path checks it where it is used
- unchecked `needed:MajorIncident`: parameter change of StandDown (StopOpen → StandDown/Confirm): no path checks it where it is used
- unchecked `needed:MajorIncident`: parameter icNote of StandDown (StopOpen → StandDown/Confirm): no path checks it where it is used
- contested `items-alike:MajorIncident/StopDropped.spawn.itemKey`: two items of StopDropped that read alike ("Scratched door!" and "scratched door", two people of one name) would both write stops/${string(params.round)}-${slug(params.task)}.md, so the run stops there: refuse them where the list is made (a check that each item's name occurs once, `vars.items.filter(x, slug(x.name) == slug(i.name)).size() == 1`, with a message that asks to tell them apart), or give each child its place as a parameter (`"id": "string(index + 1)"`) and name the file by it The writer's reason: They cannot. Delegate refuses two lines with the same slug; openWork is only ever tasks of that checked list, and Delegate takes out of unstopped every task whose slug a new line has. A second check would have nothing to refuse and nobody to ask.
- contested `items-alike:MajorIncident/StopOpen.spawn.itemKey`: two items of StopOpen that read alike ("Scratched door!" and "scratched door", two people of one name) would both write stops/${string(params.round)}-${slug(params.task)}.md, so the run stops there: refuse them where the list is made (a check that each item's name occurs once, `vars.items.filter(x, slug(x.name) == slug(i.name)).size() == 1`, with a message that asks to tell them apart), or give each child its place as a parameter (`"id": "string(index + 1)"`) and name the file by it The writer's reason: They cannot. Delegate refuses two lines with the same slug; openWork is only ever tasks of that checked list, and Delegate takes out of unstopped every task whose slug a new line has. A second check would have nothing to refuse and nobody to ask.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `incident-over` | `incidentOver` | the shortest route to the end `incidentOver` |
| `not-joined` | `notJoined` | the shortest route to the end `notJoined` |
| `take-command-command-taken` | `incidentOver` | `TakeCommand` sends `commandTaken` back to `Announce` once |
| `take-command-command-refused` | `incidentOver` | `TakeCommand` sends `commandRefused` back to `PageIc` twice, the second round with the same answers |
| `post-public-not-posted` | `incidentOver` | `PostPublic` sends `notPosted` back to `DecidePublic` twice, the second round with the same answers |
| `command-public-asked` | `incidentOver` | `Command` sends `publicAsked` back to `DecidePublic` once |
| `delegate-nothing-delegated` | `incidentOver` | `Delegate` sends `nothingDelegated` back to `Command` twice, the second round with the same answers |
| `collect-collected` | `incidentOver` | `Collect` sends `collected` back to `Watch` once |
| `hold-changed` | `incidentOver` | `Hold` sends `changed` back to `Watch` once |
| `hold-watch-stopped` | `incidentOver` | `Hold` sends `watchStopped` back to `Watch` once |
| `escalation-severity-rose` | `incidentOver` | `Escalation` sends `severityRose` back to `DecidePublic` twice, the second round with the same answers |
| `page-nobody-paged` | `incidentOver` | `Page` sends `nobodyPaged` back to `Watch` once |
| `take-over-took-over` | `incidentOver` | `TakeOver` sends `tookOver` back to `Command` twice, the second round with the same answers |
| `take-over-nobody-took-over` | `incidentOver` | `TakeOver` sends `nobodyTookOver` back to `PageIc` once |
| `take-over-take-over-late` | `incidentOver` | `TakeOver` sends `takeOverLate` back to `PageIc` once |
| `declare-over-commander-left` | `incidentOver` | `DeclareOver` sends `commanderLeft` back to `TakeOver` once |
| `confirm-end-commander-left` | `incidentOver` | `ConfirmEnd` sends `commanderLeft` back to `TakeOver` once |
| `return-check-returned` | `incidentOver` | `ReturnCheck` sends `returned` back to `Command` twice, the second round with the same answers |
| `take-command-late-no-answer` | `incidentOver` | `TakeCommandLate` sends `noAnswer` back to `PageIc` twice, the second round with the same answers |
| `open-room-late-room-late` | `incidentOver` | `OpenRoomLate` sends `roomLate` back to `DecidePublic` once |
| `post-public-late-post-late` | `incidentOver` | `PostPublicLate` sends `postLate` back to `DecidePublic` twice, the second round with the same answers |
| `command-late-commander-silent` | `incidentOver` | `CommandLate` sends `commanderSilent` back to `TakeOver` once |
| `hold-late-half-hour-passed` | `incidentOver` | `HoldLate` sends `halfHourPassed` back to `Watch` once |
| `watch-late-check-late` | `incidentOver` | `WatchLate` sends `checkLate` back to `InformInternal` once |
| `inform-internal-late-inform-late` | `incidentOver` | `InformInternalLate` sends `informLate` back to `TakeNotes` once |
| `take-notes-late-notes-late` | `incidentOver` | `TakeNotesLate` sends `notesLate` back to `Escalation` once |
| `page-late` | `incidentOver` | `PageLate` sends `pageLate` back to `Watch` once |
| `command-take-over-both-late` | `incidentOver` | the deadlines of `Command` and `TakeOver` both pass |
| `hold-watch-both-late` | `incidentOver` | the deadlines of `Hold` and `Watch` both pass |
| `watch-inform-internal-both-late` | `incidentOver` | the deadlines of `Watch` and `InformInternal` both pass |
| `inform-internal-take-notes-both-late` | `incidentOver` | the deadlines of `InformInternal` and `TakeNotes` both pass |
| `take-notes-command-both-late` | `incidentOver` | the deadlines of `TakeNotes` and `Command` both pass |
| `page-watch-both-late` | `incidentOver` | the deadlines of `Page` and `Watch` both pass |
| `page-ic-page-skipped` | `incidentOver` | `PageIc` sends `pageSkipped`, declined |
| `announce-announcement-missing` | `incidentOver` | `Announce` sends `announcementMissing`, declined |
| `open-room-room-not-ready` | `incidentOver` | `OpenRoom` sends `roomNotReady`, declined |
| `decide-public-post-asked` | `incidentOver` | `DecidePublic` sends `postAsked`, declined |
| `watch-not-checked` | `incidentOver` | `Watch` sends `notChecked`, declined |
| `inform-internal-not-informed` | `incidentOver` | `InformInternal` sends `notInformed`, declined |
| `take-notes-not-noted` | `incidentOver` | `TakeNotes` sends `notNoted`, declined |
| `join-ic-present-sets` | `incidentOver` | `Join` sets `proxy` where `has(answer.proxy)`, `findings` where `answer.mode == "chatWithProxy"` |
| `join-ic-present-sets-2` | `incidentOver` | `Join` sets `proxy` where not `has(answer.proxy)`, `findings` where not `answer.mode == "chatWithProxy"` |
| `join-ic-missing-sets` | `incidentOver` | `Join` sets `proxy` where `has(answer.proxy)`, `findings` where `answer.mode == "chatWithProxy"` |
| `join-ic-missing-sets-2` | `incidentOver` | `Join` sets `proxy` where not `has(answer.proxy)`, `findings` where not `answer.mode == "chatWithProxy"` |
| `decide-public-post-asked-sets` | `incidentOver` | `DecidePublic` sets `publicInstruction` where `has(answer.comment)` |
| `decide-public-post-asked-sets-2` | `incidentOver` | `DecidePublic` sets `publicInstruction` where not `has(answer.comment)` |
| `decide-public-nothing-posted-sets` | `incidentOver` | `DecidePublic` sets `publicInstruction` where `has(answer.comment)`, `publicState` where `vars.publicState == "undecided"` |
| `command-work-asked-sets` | `incidentOver` | `Command` sets `instruction` where `has(answer.comment)` |
| `command-work-asked-sets-2` | `incidentOver` | `Command` sets `instruction` where not `has(answer.comment)` |
| `command-public-asked-sets` | `incidentOver` | `Command` sets `instruction` where `has(answer.comment)` |
| `task-do-deadline-passed-late` | `incidentOver` | one Task: `Do`'s deadline passes, on the route of `collect-collected` |
| `run-tasks-some-open-work-open` | `incidentOver` | `RunTasks` sends `someOpen`; there `OpenCheck` sends `workOpen` |
| `task-do-refused-elsewhere-work-open` | `incidentOver` | one Task: `Do` sends `refused`, on the route of `run-tasks-some-open`; there `OpenCheck` sends `workOpen` |
| `stand-down-confirm-confirmed-later` | `incidentOver` | one StandDown: `Confirm` sends `confirmed`, on the route of `collect-collected`, once the data leads there |
| `stand-down-confirm-confirmed-later-3` | `incidentOver` | one StandDown: `Confirm` sends `confirmed`, on the route of `collect-collected`, once the data leads there |
| `escalation-severity-rose-asked-again` | `incidentOver` | `Escalation` sends `severityRose` back to `DecidePublic` twice, the second round with the same answers; asked again first (a needed answer left blank): `Announce`, `Command`, `Page`, `Watch`, `InformInternal`, `TakeNotes`, `DeclareOver` (speculative) |
| `decide-public-post-asked-asked-again` | `incidentOver` | `DecidePublic` sends `postAsked`, declined; asked again first (a needed answer left blank): `PostPublic`, `PostClosing` (speculative) |
| `take-command-command-taken-asked-again` | `incidentOver` | `TakeCommand` sends `commandTaken` back to `Announce` once; asked again first (a needed answer left blank): `TakeCommand` (speculative) |

Notes:
- no writer of openWork before it is read
- no writer of unstopped before it is read
- no writer of publicState before it is read
- no writer of closingWrong before it is read
- no writer of supportDue before it is read
- no writer of escalated before it is read
- path settle-open-wait-asked dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path settle-open-commander-left dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path note-settled-settled-noted dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path note-settled-settled-noted-once dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path follow-up-public-asked-again dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path follow-up-public-asked-again-once dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path follow-up-public-returned-before-closing dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path follow-up-public-returned-before-closing-once dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path follow-up-public-commander-left dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path return-check-returned-after-closing dropped: not realizable by the generated data (ReturnCheck sends returned, not returnedAfterClosing)
- path return-check-returned-after-closing-once dropped: not realizable by the generated data (ReturnCheck sends returned, not returnedAfterClosing)
- path post-closing-closing-late dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path stop-dropped-not-all-stopped dropped: not realizable by the generated data (StopDropped sends allStopped, not notAllStopped)
- path settle-open-open-settled dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stop-open-not-all-stopped dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path public-check-public-to-close-return-check-returned-after-closing dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path public-check-public-to-close-return-check-returned dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path return-check-returned-after-closing-public-check-public-to-close dropped: not realizable by the generated data (ReturnCheck sends returned, not returnedAfterClosing)
- path return-check-returned-public-check-public-to-close dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path stand-down-confirm-confirmed-elsewhere dropped: not realizable by the generated data (StopDropped: a child never sends Confirm:confirmed)
- path stand-down-confirm-still-runs dropped: not realizable by the generated data (StopDropped: a child never sends Confirm:stillRuns)
- path stand-down-confirm-still-runs-elsewhere dropped: not realizable by the generated data (StopDropped: a child never sends Confirm:stillRuns)
- path stand-down-confirm-not-confirmed dropped: not realizable by the generated data (StopDropped: a child never sends Confirm:notConfirmed)
- path stand-down-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (StopDropped: a child never sends Confirm:notConfirmed)
- path stand-down-confirm-deadline-passed-late dropped: not realizable by the generated data (StopDropped: a child never sends Confirm:deadlinePassed)
- path stand-down-confirm-deadline-passed-late-elsewhere dropped: not realizable by the generated data (StopDropped: a child never sends Confirm:deadlinePassed)
- path stand-down-has-stopped-stopped dropped: not realizable by the generated data (StopDropped: a child never sends HasStopped:stopped)
- path stand-down-has-stopped-stopped-elsewhere dropped: not realizable by the generated data (StopDropped: a child never sends HasStopped:stopped)
- path stand-down-has-stopped-may-still-run dropped: not realizable by the generated data (StopDropped: a child never sends HasStopped:mayStillRun)
- path stand-down-has-stopped-may-still-run-elsewhere dropped: not realizable by the generated data (StopDropped: a child never sends HasStopped:mayStillRun)
- path stand-down-confirm-late-no-confirmation dropped: not realizable by the generated data (StopDropped: a child never sends ConfirmLate:noConfirmation)
- path stand-down-confirm-late-no-confirmation-elsewhere dropped: not realizable by the generated data (StopDropped: a child never sends ConfirmLate:noConfirmation)
- path task-do-refused dropped: not realizable by the generated data (RunTasks: Task never sends Do:refused (Do:refused > Publish:published > IsDone ends stillOpen))
- path task-ask-again-refused dropped: not realizable by the generated data (RunTasks: Task never sends AskAgain:refused)
- path task-ask-again-refused-elsewhere dropped: not realizable by the generated data (RunTasks: Task never sends AskAgain:refused)
- path task-ask-again-deadline-passed-late dropped: not realizable by the generated data (RunTasks: Task never sends AskAgain:deadlinePassed)
- path task-ask-again-deadline-passed-late-elsewhere dropped: not realizable by the generated data (RunTasks: Task never sends AskAgain:deadlinePassed)
- path task-is-done-still-open dropped: not realizable by the generated data (RunTasks: Task never sends IsDone:stillOpen (Do:reported > Publish:published > IsDone ends done))
- path task-is-done-still-open-elsewhere dropped: not realizable by the generated data (OpenCheck sends workOpen, not nothingOpen)
- path task-ask-again-late-still-silent dropped: not realizable by the generated data (RunTasks: Task never sends AskAgainLate:stillSilent)
- path task-ask-again-late-still-silent-elsewhere dropped: not realizable by the generated data (RunTasks: Task never sends AskAgainLate:stillSilent)
- path stand-down-confirm-confirmed-elsewhere dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-confirm-still-runs dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-confirm-still-runs-elsewhere dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-confirm-not-confirmed dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-confirm-not-confirmed-elsewhere dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-confirm-deadline-passed-late dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-confirm-deadline-passed-late-elsewhere dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-has-stopped-stopped dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-has-stopped-stopped-elsewhere dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-has-stopped-may-still-run dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-has-stopped-may-still-run-elsewhere dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-confirm-late-no-confirmation dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stand-down-confirm-late-no-confirmation-elsewhere dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path stop-dropped-not-all-stopped-none dropped: not realizable by the generated data (StopDropped sends allStopped, not notAllStopped)
- path run-tasks-some-open-none dropped: not realizable by the generated data (OpenCheck sends workOpen, not nothingOpen)
- path stop-open-not-all-stopped-none dropped: not realizable by the generated data (OpenCheck sends nothingOpen, not workOpen)
- path return-check-returned-after-closing-later dropped: not realizable by the generated data (ReturnCheck sends returned, not returnedAfterClosing)
- path return-check-returned-after-closing-later-2 dropped: not realizable by the generated data (PublicCheck sends publicToClose, not noPublicToClose)
- path return-check-returned-after-closing-later-3 dropped: not realizable by the generated data (PublicCheck sends noPublicToClose, not publicToClose)
- path stand-down-confirm-confirmed-later-2 dropped: not realizable by the generated data (PublicCheck sends publicToClose, not noPublicToClose)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | Someone joins the call, finds no IC and pages the primary and backup ICs, but neither answers. What happens next? | Accept the default, with one addition: they page again and also try any other trained IC, and a qualified person who takes the role announces it and is IC. Until there is an IC, people may investigate and share findings but take no repair action. The response does not end for lack of an IC. Practice, not text: the text says only to page the primary and backup ICs and never to hesitate. | assume | Phase Muster: PageIc and TakeCommand repeat until somebody takes command; no repair can be delegated before. |
| `i2` | The IC is on the call, but nobody is available yet as deputy, scribe or one of the liaisons. Must investigation wait until every role is filled? | No, investigation does not wait for every role. The IC announces themselves and names a deputy and scribe, giving a missing role to another person on the call or covering it until someone joins. Liaisons may join later. This is practice; the text lists the announcement first but does not make filled roles a condition for investigating. | fact | Announce: the IC may name anybody, themselves included; the scribe's and liaisons' forms have deadlines, so none holds the work up. |
| `i3` | The IC has to leave or drops off in the middle of the incident. Who commands from then on? | The deputy becomes IC, announces it on the call and in Slack, and names a new deputy. Work already delegated continues. Practice, not text: the deputy is usually the backup IC. | fact | TakeOver, reached from every form of the running response the IC leaves; openWork is kept. |
| `i4` | The IC delegates an investigation or repair to an expert, who then goes silent or says they cannot do it. What happens to the task? | The IC asks again for an update. If there is still no answer, or the expert cannot do it, the IC gives the task to another expert, having the internal liaison page one if needed. Practice, supported by 'Delegate any tasks to relevant experts at your discretion' and 'Be prepared to page other people as directed by the Incident Commander.' | fact | Task: AskAgain, then the task comes back open; Command pages (Page) and Delegate gives it to another. |
| `i5` | The IC orders a rollback, and the expert who is to do it objects that it is unsafe. Can the expert stop it? | No. The expert states the objection, and the IC confirms, changes or drops the action. The text says of resolution suggestions that 'it is their decision on how to proceed, do not follow any actions unless told to do so!', and to 'Follow instructions from the Incident Commander.' Hearing the objection first is practice. | fact | Task: status objecting brings the task back open; Delegate confirms, changes or removes the line, and StandDown tells whoever loses it to stop. |
| `i6` | A repair has been carried out, but the service has not recovered. Where does the response go, and is there a limit on attempts? | Back to the IC, who chooses another repair action or more investigation. There is no fixed limit on attempts; this repeats until the incident has recovered or is actively recovering. Practice, consistent with 'Resolve the incident as quickly and as safely as possible'. | fact | Work and Support lead back to Command, without a bound. |
| `i7` | The deputy never reports a severity escalation. Does the IC still decide whether to announce publicly, and can a decision not to announce be changed later? | Yes to both. The IC decides early in the response whether or not severity rises, again at each escalation the deputy reports, and may change a decision not to announce at any time. If unsure, announce ('If in doubt, post it out'). Once announced, later decisions concern only updates. The public decision should not depend on an escalation happening. | assume | Public comes before the first Command, after each severityRose, and on publicAsked; unsure posts. |
| `i8` | The incident grows and the IC splits off a sub-team. Who leads it, and can the call end while it is still working? | The IC names a leader for each sub-team, who reports to the IC. The IC keeps the decisions on repair actions and on ending the call. Before ending, the IC gets each sub-team's report and closes it or moves its non-time-critical work to follow-up. Practice; the text only says to consider splitting off sub-teams. | fact | Delegate.subTeams, run as Task by the sub-team leader; Clear settles what is open. |
| `i9` | The service is actively recovering but not yet back to normal, and a delegated repair is still running. May the IC declare the incident over? | Active recovery is enough, on the IC's judgment, but no time-critical repair may still be open: the IC waits for it or calls it off. Only 'non-time-critical discussion' is moved to Slack, and ending with a critical repair running would go against resolving the incident safely. | assume | Command.overAsked, then phase Clear: the IC waits, or calls off, and the call goes on to its end only once the stop is confirmed or the IC checked it. |
| `i10` | The service has not recovered, but nothing more can usefully be done now, for example while waiting on an outside provider. May the IC end the call? | No. The call ends only once the incident has recovered or is actively recovering. Until then it stays open with monitoring and regular updates, and the IC resumes work when something changes. The text permits ending only on recovery, and its purpose is to resolve the incident. | assume | Command has no way to end without recovery; holdAsked leads to Hold and Support. |
| `i11` | The incident was announced publicly and has now recovered, but the customer liaison has not yet posted the closing message. Can the call be over before that is done? | Accept the default. If the incident was announced publicly, the IC confirms the liaison has posted the closing message before the call is over; people with nothing left to do may drop off. If nothing was announced, no closing message is needed. Clean-up work only has to be identified, not done. This ensures the follow-up cannot be lost. | assume | PublicCheck, phase ClosePublic, DeclareOver.cleanup. |
| `i12` | The IC has announced that the incident is over, and the problem returns while people are still wrapping up on the call. Is it the same incident? | Yes, while the call is still open: the IC withdraws the announcement and returns to investigation and repair, and any public closing message already posted is corrected. After the call is over, a recurrence gets a new response; whether it is recorded as the same incident is left to the post-incident review. Practice, not text. | fact | FollowUpPublic.returnedBeforeClosing and ConfirmEnd.problemBack; ReturnCheck leads to Public when the closing message is out. A correction that does not go out never holds up the repair. |
| `cancel-anytime:MajorIncident.ends.notJoined` | the source allows notJoined at any point, but 22 waiting steps cannot end the run there (MajorIncident/PageIc, MajorIncident/TakeCommand, MajorIncident/Announce, MajorIncident/OpenRoom, MajorIncident/DecidePublic, MajorIncident/PostPublic, …): may it happen while they wait, and what happens to the work in progress? | No, it should not happen while those steps wait. Not joining concerns one person at the point of joining; it does not cancel the incident response. Allow notJoined only at the joining step, before that person has taken on any duties, so there is no work in progress to discard. Once the response is under way, someone only observing or dropping off does not end the run: a missing IC is paged, a participant who cannot be on the call has a proxy, and the call ends when the IC announces that the incident is over. The text runs the response 'from the moment somebody joins the call until the call is over', and says that 'Once the incident has recovered or is actively recovering, you can announce that the incident is over and that the call is ending.' Limiting notJoined to the point of entry is practitioner judgement, as the text names no such ending. | fact | Only Join leads to the end notJoined, and the process has no cancel; an IC who drops off is replaced through TakeOver or Muster, an observer or a proxy goes on from Join, and every later route ends at incidentOver. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The standing duties of the deputy, the scribe and the internal liaison are turns after each round of work or watching, not duties running beside it: Shortened, not removed: an expert now reports within fifteen minutes, twenty when asked twice, and paging or a renewed public decision comes back through Support, so the severity check and the summary have a turn on each of these ways. A clock running beside the IC's own steps is not expressible: a child cannot hand news to its parent before it ends, and one spawn starts one kind of child for a list. So when several people stay silent to their deadlines two summaries can still lie more than half an hour apart, and an escalation or an objection waits for the end of a round. (source: "Provide regular status updates in Slack (roughly every 30mins)")
- A form goes to a role, not to the named person: a new IC answers as incident commander, an expert is named in the task: The model addresses roles only; the names stand in the messages. (source: "delegate actions to relevant service experts")
- StopDropped takes its list from open and unconfirmed tasks without checking again that no two read alike: They cannot. Delegate refuses two lines with the same slug; openWork is only ever tasks of that checked list, and Delegate takes out of unstopped every task whose slug a new line has. A second check would have nothing to refuse and nobody to ask.
- StopOpen takes its list from open and unconfirmed tasks without checking again that no two read alike: They cannot. Delegate refuses two lines with the same slug; openWork is only ever tasks of that checked list, and Delegate takes out of unstopped every task whose slug a new line has. A second check would have nothing to refuse and nobody to ask.

## Assumptions and ambiguities

- Deadlines: five minutes for a paged IC, a new IC, the room, the severity, the summary and the notes; ten for posts and pages; fifteen for the IC's next move; fifteen for an expert's update and five when asked again or told to stop; thirty for holding the call: The source gives only the half hour of the executive updates; without deadlines a silent person would hold up the response. (source: "Provide regular status updates in Slack (roughly every 30mins)")
- The IC leaving the public decision open counts as being unsure, so it is announced: The text says what doubt leads to. (source: "If in doubt, post it out")

## Out of scope

- The steps of "After an Incident": They follow the end of this process; the record is what they start from. (source: "Once the call is over, you can start to follow the steps from [After an Incident].")
- Everybody else who joins the call later to observe or comment: They change no route; the etiquette stands in the message of Join. (source: "Follow along with the call/chat and add any comments you feel are appropriate")

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 4274 lines of JSON; 3 process(es), 54 leaves (0 agent), 65 states with composites;
- library: 68 generated files, 25126 lines; 58 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% MajorIncident
sequenceDiagram
  participant MajorIncident as MajorIncident
  actor role_responder as responder
  actor role_incident_commander as incident commander
  actor role_scribe as scribe
  actor role_backup_ic as backup ic
  actor role_trained_ic as trained ic
  actor role_customer_liaison as customer liaison
  actor role_deputy as deputy
  actor role_internal_liaison as internal liaison
  participant StandDown as StandDown
  actor role_subject_matter_expert as subject matter expert
  actor role_sub_team_leader as sub-team leader
  participant Shared as Run's shared data
  participant Task as Task
  MajorIncident->>role_responder: Join: asks join
  role_responder-->>MajorIncident: answers join
  Note over MajorIncident: SetUp
  MajorIncident->>role_incident_commander: Announce: asks announce
  role_incident_commander-->>MajorIncident: answers announce
  MajorIncident->>role_scribe: OpenRoom: asks openRoom
  role_scribe-->>MajorIncident: answers openRoom
  Note over MajorIncident: Muster
  MajorIncident->>role_responder: PageIc: asks pageIc
  role_responder-->>MajorIncident: answers pageIc
  MajorIncident->>role_incident_commander: TakeCommand: asks takeCommand (or backup ic, trained ic)
  role_incident_commander-->>MajorIncident: answers takeCommand
  Note over MajorIncident: again: PageIc —pageSkipped→ TakeCommand
  Note over MajorIncident: again: TakeCommand —commandRefused→ PageIc
  Note over MajorIncident: again: TakeCommandLate —noAnswer→ PageIc
  Note over MajorIncident: Public
  MajorIncident->>role_incident_commander: DecidePublic: asks decidePublic
  role_incident_commander-->>MajorIncident: answers decidePublic
  MajorIncident->>role_customer_liaison: PostPublic: asks postPublic
  role_customer_liaison-->>MajorIncident: answers postPublic
  Note over MajorIncident: again: PostPublic —posted→ AfterPublic
  Note over MajorIncident: again: PostPublic —notPosted→ DecidePublic
  Note over MajorIncident: again: PostPublicLate —postLate→ DecidePublic
  Note over MajorIncident: Support
  MajorIncident->>role_deputy: Watch: asks watch
  role_deputy-->>MajorIncident: answers watch
  MajorIncident->>role_internal_liaison: InformInternal: asks informInternal
  role_internal_liaison-->>MajorIncident: answers informInternal
  MajorIncident->>role_scribe: TakeNotes: asks takeNotes
  role_scribe-->>MajorIncident: answers takeNotes
  Note over MajorIncident: again: Watch —notChecked→ InformInternal
  Note over MajorIncident: again: InformInternal —notInformed→ TakeNotes
  Note over MajorIncident: again: WatchLate —checkLate→ InformInternal
  Note over MajorIncident: again: TakeNotes —notNoted→ Escalation
  Note over MajorIncident: again: InformInternalLate —informLate→ TakeNotes
  Note over MajorIncident: again: TakeNotesLate —notesLate→ Escalation
  MajorIncident->>role_incident_commander: Command: asks command
  role_incident_commander-->>MajorIncident: answers command
  Note over MajorIncident: Work
  MajorIncident->>role_incident_commander: Delegate: asks delegate
  role_incident_commander-->>MajorIncident: answers delegate
  loop each item of vars.dropped
    MajorIncident->>+StandDown: StopDropped spawns StandDown (task, incident, round, change, icNote)
      StandDown->>role_subject_matter_expert: Confirm: asks confirm (or sub-team leader)
      role_subject_matter_expert-->>StandDown: answers confirm
      StandDown->>Shared: Publish writes stops/*-*.md
      Note over StandDown: again: Confirm —stillRuns→ Publish
      Note over StandDown: again: Confirm —notConfirmed→ Publish
      Note over StandDown: again: ConfirmLate —noConfirmation→ Publish
    StandDown-->>-MajorIncident: stopped | mayStillRun (StopDropped joins)
  end
  Shared-->>MajorIncident: NoteStops reads stops/*-*.md
  loop each item of vars.tasks
    MajorIncident->>+Task: RunTasks spawns Task (task, workKind, cause, findings, incident, round)
      Task->>role_subject_matter_expert: Do: asks do (or sub-team leader)
      role_subject_matter_expert-->>Task: answers do
      Task->>Shared: Publish writes reports/*-*.md
      Task->>role_subject_matter_expert: AskAgain: asks askAgain (or sub-team leader)
      role_subject_matter_expert-->>Task: answers askAgain
      Note over Task: again: Do —refused→ Publish
      Note over Task: again: AskAgain —reported→ Publish
      Note over Task: again: AskAgain —refused→ Publish
      Note over Task: again: AskAgainLate —stillSilent→ Publish
    Task-->>-MajorIncident: done | stillOpen (RunTasks joins)
  end
  Shared-->>MajorIncident: Collect reads reports/*-*.md
  Note over MajorIncident: again: StopDropped —notAllStopped→ NoteStops
  Note over MajorIncident: again: StopDroppedChildFailed —stopDroppedChildFailed→ NoteStops
  Note over MajorIncident: again: RunTasks —someOpen→ Collect
  Note over MajorIncident: again: RunTasksChildFailed —runTasksChildFailed→ Collect
  MajorIncident->>role_internal_liaison: Page: asks page
  role_internal_liaison-->>MajorIncident: answers page
  MajorIncident->>role_deputy: Hold: asks hold
  role_deputy-->>MajorIncident: answers hold
  Note over MajorIncident: Clear
  MajorIncident->>role_incident_commander: SettleOpen: asks settleOpen
  role_incident_commander-->>MajorIncident: answers settleOpen
  loop each item of vars.dropped
    MajorIncident->>+StandDown: StopOpen spawns StandDown (task, incident, round, change, icNote)
      StandDown->>role_subject_matter_expert: Confirm: asks confirm (or sub-team leader)
      role_subject_matter_expert-->>StandDown: answers confirm
      StandDown->>Shared: Publish writes stops/*-*.md
      Note over StandDown: again: Confirm —stillRuns→ Publish
      Note over StandDown: again: Confirm —notConfirmed→ Publish
      Note over StandDown: again: ConfirmLate —noConfirmation→ Publish
    StandDown-->>-MajorIncident: stopped | mayStillRun (StopOpen joins)
  end
  Shared-->>MajorIncident: NoteSettled reads stops/*-*.md
  Note over MajorIncident: again: StopOpen —notAllStopped→ NoteSettled
  Note over MajorIncident: again: NoteSettled —settledNoted→ OpenCheck
  Note over MajorIncident: again: StopOpenChildFailed —stopOpenChildFailed→ NoteSettled
  MajorIncident->>role_deputy: TakeOver: asks takeOver
  role_deputy-->>MajorIncident: answers takeOver
  MajorIncident->>role_incident_commander: DeclareOver: asks declareOver
  role_incident_commander-->>MajorIncident: answers declareOver
  Note over MajorIncident: ClosePublic
  MajorIncident->>role_customer_liaison: PostClosing: asks postClosing
  role_customer_liaison-->>MajorIncident: answers postClosing
  MajorIncident->>role_incident_commander: FollowUpPublic: asks followUpPublic
  role_incident_commander-->>MajorIncident: answers followUpPublic
  Note over MajorIncident: again: PostClosing —closingLate→ FollowUpPublic
  Note over MajorIncident: again: FollowUpPublic —askedAgain→ PostClosing
  Note over MajorIncident: EndCall
  MajorIncident->>role_incident_commander: ConfirmEnd: asks confirmEnd
  role_incident_commander-->>MajorIncident: answers confirmEnd
  Note over MajorIncident: again: SetUp —announcementMissing→ Muster
  Note over MajorIncident: again: SetUp —roomNotReady→ Public
  Note over MajorIncident: again: SetUp —roomLate→ Public
  Note over MajorIncident: again: Muster —commandTaken→ SetUp
  Note over MajorIncident: again: Support —severityRose→ Public
  Note over MajorIncident: again: Support —severitySteady→ Command
  Note over MajorIncident: again: Command —publicAsked→ Public
  Note over MajorIncident: again: Work —nothingDelegated→ Command
  Note over MajorIncident: again: Work —collected→ Support
  Note over MajorIncident: again: Page —peoplePaged→ Support
  Note over MajorIncident: again: Page —nobodyPaged→ Support
  Note over MajorIncident: again: Hold —changed→ Support
  Note over MajorIncident: again: Hold —watchStopped→ Support
  Note over MajorIncident: again: Clear —openSettled→ DeclareOver
  Note over MajorIncident: again: Clear —waitAsked→ Work
  Note over MajorIncident: again: Clear —commanderLeft→ TakeOver
  Note over MajorIncident: again: TakeOver —tookOver→ Command
  Note over MajorIncident: again: TakeOver —nobodyTookOver→ Muster
  Note over MajorIncident: again: TakeOver —takeOverLate→ Muster
  Note over MajorIncident: again: CommandLate —commanderSilent→ TakeOver
  Note over MajorIncident: again: PageLate —pageLate→ Support
  Note over MajorIncident: again: HoldLate —halfHourPassed→ Support
  Note over MajorIncident: again: DeclareOver —commanderLeft→ TakeOver
  Note over MajorIncident: again: ClosePublic —closedPublicly→ EndCall
  Note over MajorIncident: again: ClosePublic —returnedBeforeClosing→ Command
  Note over MajorIncident: again: ClosePublic —commanderLeft→ TakeOver
  Note over MajorIncident: again: EndCall —commanderLeft→ TakeOver
  Note over MajorIncident: again: EndCall —returnedAfterClosing→ Public
  Note over MajorIncident: again: EndCall —returned→ Command
```

