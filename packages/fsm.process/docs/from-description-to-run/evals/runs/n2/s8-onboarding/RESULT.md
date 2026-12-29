# RESULT

Verified with stand-ins, no real agent tried: 4 process(es) compiled by the Formalize3 compiler from `model.json` (4163 lines) into 42 files (18756 lines). 30 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D5 Onboarding Onboarding/Sending: "Sending" shares 1 cells inside and 4 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/HeadDecision/process.fsm.json: Working.moveDecided "The Head of People decided to move the start date.": the Cast gives it to (join), so its subject is the join, not a role ("The check found …")
processes/Onboarding/process.fsm.json: Escalate.headDecided "The Head of People decided.": the Cast gives it to (join), so its subject is the join, not a role ("The check found …")
processes/Onboarding/process.fsm.json: Review.lastChangesAsked "The manager asked for the second and last round of changes.": the Cast gives it to (check), so its subject is the check, not a role ("The check found …")
routes: ok (HeadDecision 9 pairs, 4 covering routes; LateParts 5 pairs, 2 covering routes; Onboarding 92 pairs, 43 covering routes; TeamPart 32 pairs, 16 covering routes; 17 ms)
RULE  IMPURE      TeamPart/Laptop/PlanRetry: a rule reads the clock: [int(state.enteredAt) / 86400000].map(d, (d + ((d + 4) % 7 == 5 ? 3 : ((d + 4) % 7 == 6 ? 2 : 1))) *
cases: 1 finding(s) (52 table leaves, 13538 cases, 37 from cases.json; 924 ms)
  warning   NO CASE HeadDecision/NewDate: dateGiven: no case makes its rule hold (when forms.newDate.status == "answered" && (forms.newDate.value.newStartDate > params.startDate) && forms.newDate.value.newSt); it reads forms.newDate.value.newStartDate, params.startDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Onboarding/Teams: no child end makes its join take teamLate (a child: TeamPart/NextDay: the simulated data takes no event, not nextDayCame (the route's earlier inputs decide it)))
  warning   NO CASE Onboarding/DayOne/Meet: met: no case makes its rule hold (when forms.meet.status == "answered" && (forms.meet.value.firstDay >= vars.startDate) && forms.meet.value.firstDay.matches("^); it reads forms.meet.value.firstDay, vars.startDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Onboarding/Hold: no answer its form schema allows takes sendingDayCame)
  unreached HeadDecision/NewDate: rule 1 (dateGiven) never holds in 295 cases
  unreached Onboarding/DayOne/Meet: rule 1 (met) never holds in 44 cases
  paths-needed: 70 crossings, 35 covered, 35 no path checks; keep 2 of 8 paths: cancelled, ended-early
  NEEDED      HeadDecision: parameter hireName of LateParts (Working → LateParts/Finish, LateParts/TakeUp): no path checks it where it is used
  NEEDED      HeadDecision: parameter hireRole of LateParts (Working → LateParts/Finish): no path checks it where it is used
  NEEDED      HeadDecision: parameter team of LateParts (Working → LateParts/Finish): no path checks it where it is used
  NEEDED      HeadDecision: parameter startDate of LateParts (Working → LateParts/Finish, LateParts/TakeUp): no path checks it where it is used
  NEEDED      HeadDecision: parameter laptop of LateParts (Working → LateParts/Finish): no path checks it where it is used
  NEEDED      HeadDecision: parameter contractFile of LateParts (Working → LateParts/Finish): no path checks it where it is used
  NEEDED      HeadDecision: parameter assetTag of LateParts (Working → LateParts/Finish): no path checks it where it is used
  NEEDED      HeadDecision: parameter deskNumber of LateParts (Working → LateParts/Finish): no path checks it where it is used
  NEEDED      HeadDecision: parameter contractRecord of LateParts (Working → LateParts/Finish): no path checks it where it is used
  NEEDED      LateParts: parameter owner of TeamPart (Finish → TeamPart/Whose, TeamPart/KeepLaptop, TeamPart/KeepContract, TeamPart/Confirm): no path checks it where it is used
  NEEDED      LateParts: parameter hireName of TeamPart (Finish → TeamPart/Order, TeamPart/PickModel, TeamPart/PlanRetry, TeamPart/Desk, TeamPart/Register, TeamPart/GiveContract): no path checks it where it is used
  NEEDED      LateParts: parameter hireRole of TeamPart (Finish → TeamPart/Order): no path checks it where it is used
  NEEDED      LateParts: parameter team of TeamPart (Finish → TeamPart/Order, TeamPart/Desk): no path checks it where it is used
  NEEDED      LateParts: parameter startDate of TeamPart (Finish → TeamPart/Order, TeamPart/Desk, TeamPart/Register): no path checks it where it is used
  NEEDED      LateParts: parameter laptop of TeamPart (Finish → TeamPart/Whose): no path checks it where it is used
  NEEDED      LateParts: parameter contractFile of TeamPart (Finish → TeamPart/Whose): no path checks it where it is used
  NEEDED      LateParts: parameter escalateAt of TeamPart (Finish → TeamPart/PlanRetry): no path checks it where it is used
  NEEDED      Onboarding: var remindAt (Week, WeekLate → Survey): no path checks it where it is used
  NEEDED      Onboarding: var closeAt (Week, WeekLate → Reminder): no path checks it where it is used
  NEEDED      Onboarding: var rating (Survey, Reminder → Rating, FollowUp): no path checks it where it is used
  NEEDED      Onboarding: var surveyComment (Survey, Reminder → FollowUp): no path checks it where it is used
  NEEDED      Onboarding: file head-notice.md (TellHead → PassHeadNotice): no path checks it where it is used
  NEEDED      Onboarding: file manager-notice.md (TellManager → PassManagerNotice): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of TeamPart (Teams → TeamPart/Whose): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamPart (Teams → TeamPart/Whose): no path checks it where it is used
  NEEDED      Onboarding: parameter escalateAt of TeamPart (Teams → TeamPart/PlanRetry): no path checks it where it is used
  NEEDED      Onboarding: parameter hireName of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
  NEEDED      Onboarding: parameter hireRole of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
  NEEDED      Onboarding: parameter team of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of HeadDecision (Escalate → HeadDecision/Working): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of HeadDecision (Escalate → HeadDecision/Working): no path checks it where it is used
  NEEDED      Onboarding: parameter assetTag of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
  NEEDED      Onboarding: parameter deskNumber of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
  NEEDED      Onboarding: parameter contractRecord of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
  NEEDED      TeamPart: var retryAt (PlanRetry → NextDay): no path checks it where it is used
  branches: 13 decision branches, 4 taken by a path
  BRANCH      Onboarding/Decided:dateMoved: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Onboarding/Decided:headCancelled: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Onboarding/Standing:asItStood: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Onboarding/BuddyNamed:unnamed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Onboarding/Rating:ratedLow: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Onboarding/Rating:completed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      TeamPart/Whose:forIt: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      TeamPart/Whose:forFacilities: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      TeamPart/Whose:forPayroll: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
(the paths, run all the same with CHECK_LAYERS=0:)
PASS       absent-not-joining (endedEarly)
PASS       cancelled (cancelled)
PASS       ended-early (endedEarly)
PASS       fill-in-submitted-sets-returned (cancelled)
PASS       hold-offer-withdrawn-asked-again (cancelled)
PASS       hold-offer-withdrawn (cancelled)
PASS       pass-cancel-notice-not-passed-on (cancelled)
PASS       teams-offer-withdrawn (cancelled)
(the paths a deadline ends, the timers shortened:)
PASS       absent-delayed-2 (completed)
PASS       absent-delayed (completed)
PASS       completed (completed)
PASS       email-rounds-bound (completed)
PASS       ended-without-survey (endedWithoutSurvey)
PASS       follow-up-not-held (completed)
PASS       last-changes-not-written (completed)
PASS       pass-manager-notice-not-passed-on (completed)
PASS       reminder-answered (completed)
PASS       reminder-survey-not-now (completed)
PASS       review-late-not-reviewed-as-it-stood (endedEarly)
PASS       review-late-not-reviewed-order-as-it-stood (endedEarly)
PASS       send-not-sent (completed)
PASS       survey-survey-not-now (completed)
PASS       team-part-desk-not-yet-twice (completed)
PASS       team-part-give-contract-not-yet-twice (completed)
PASS       team-part-order-not-yet-twice (completed)
PASS       team-part-pick-model-not-yet-twice (completed)
PASS       team-part-pick-model-wait-chosen (completed)
PASS       team-part-register-not-yet-twice (completed)
PASS       week-nothing-to-report (completed)
PASS       write-email-not-written (completed)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `completed`, `ended-without-survey`, `email-rounds-bound`, `write-email-not-written`, `last-changes-not-written`, `send-not-sent`, `pass-manager-notice-not-passed-on`, `absent-delayed`, `week-nothing-to-report`, `survey-survey-not-now`, `reminder-answered`, `reminder-survey-not-now`, `follow-up-not-held`, `absent-delayed-2`, `team-part-order-not-yet-twice`, `team-part-pick-model-not-yet-twice`, `team-part-desk-not-yet-twice`, `team-part-register-not-yet-twice`, `team-part-give-contract-not-yet-twice`, `team-part-pick-model-wait-chosen` and 2 more.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Onboarding/Decided: no generated path sends dateMoved, headCancelled (a path made for it stops: Teams: TeamPart has no end outside the join): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: Onboarding/PassHeadNotice (no generated path sends headTold); HeadDecision/NewDate (no generated path sends dateGiven)
COVER   Onboarding/BuddyNamed: no generated path sends unnamed (a path made for it stops: BuddyNamed sends named, not unnamed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Onboarding/AssignBuddy (no generated path sends assigned)
COVER   TeamPart/PickModelLate: no generated path sends late (a path made for it stops: Teams: TeamPart never sends PickModelLate:late): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   Onboarding/Absent: notJoining → the end endedEarly: sent as endedEarly
EVENT   Onboarding/Week: left → the end endedEarly: sent as endedEarly
EVENT   Onboarding/Reminder: noSurvey → the end endedWithoutSurvey: sent as endedWithoutSurvey
EVENT   Onboarding/Rating: ratedWell → the end completed: sent as completed
EVENT   Onboarding/FollowUp: followUpHeld → the end completed: sent as completed
EVENT   Onboarding/PassCancelNotice: teamsTold → the end cancelled: sent as cancelled
EVENT   HeadDecision/Working: teamsFirst → the end confirmed: sent as confirmed
EVENT   LateParts/Finish: allFinished → the end confirmed: sent as confirmed
EVENT   TeamPart/Order: checkDateCame → the end late: sent as late
EVENT   TeamPart/Desk: checkDateCame → the end late: sent as late
EVENT   TeamPart/Register: checkDateCame → the end late: sent as late
EVENT   TeamPart/GiveContract: checkDateCame → the end late: sent as late
EVENT   TeamPart/PickModelLate: checkDateCame → the end late: sent as late
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 6 | 3 | 0 |
| 1 | results | 6 | 2 | 0 |
| 1 | words | 4 | 4 | 0 |
| 2 | bounds | 3 | 2 | 0 |
| 2 | results | 1 | 0 | 0 |
| 2 | words | 1 | 1 | 0 |

Sent to the writer:

- high `Onboarding/Escalate`: The single `escalate` form goes to head of people, it, facilities and payroll, and its `decision` offers move, cancel and confirm to all of them; `dateMoved` and `headCancelled` never test who answered. A late team can therefore move the start date or cancel the onboarding, and cancellation.md then says the Head of People cancelled it. (it says: "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding.") Suggested: Give the Head of People their own ask (move or cancel only) and give the late teams a separate confirm ask.
- high `TeamPart/Laptop, TeamPart/Contract`: `turnedDown` (IT, Facilities, Payroll, the manager at PickModel or People Ops at GiveContract declining a form) goes straight to `Late`, even weeks before `escalateAt`. Once the other teams are done, Onboarding escalates at once, telling the Head of People the preparations are late, and they may cancel or move a date that was in no danger. (it says: "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People") Suggested: On a declined form ask again (or wait) until the check date, and reach `Late` only when `escalateAt` has come.
- high `Onboarding/Escalate`: After the check date the late TeamPart has ended, and its team can only type a reference in the `escalate` form: IT cannot report out of stock for the manager to choose, and Payroll can confirm a registration with no signed contract and cannot ask People Ops for it. A complete request arriving inside five days expires every team form at once, so those teams never get these steps at all. (it says: "Payroll needs the signed contract file; if it is not attached, Payroll asks People Ops for it.") Suggested: Keep each late team's own steps (out of stock, contract request and file check) running alongside the Head of People's decision, with no expiry that ends the team's work.
- high `Onboarding/FillIn`: The `fillIn` form has no defaults, and `submitted` overwrites every field with the new answer or "". A manager who completes a returned request by giving only what was missing wipes the rest and gets it returned again; a previously named buddy left blank is silently dropped, and People Ops then assigns another. (it says: "People Ops returns the request with a note saying what is missing, and the manager completes it.") Suggested: Give the form defaults from hireName, hireRole, team, startDate, laptop and buddy (or keep the old value when a field is not answered).
- medium `Onboarding/Reminder`: Declining the reminder form fires `endedWithoutSurvey` at once. The onboarding closes on the spot, and the new hire loses the five working days in which they could still answer. (it says: "If there is still no answer five working days later, People Ops closes the onboarding as ended without a survey, not as complete.") Suggested: On a declined reminder keep waiting, and end without a survey only when the five working days have passed.
- low `Onboarding/Meet`: `weekEndAt` is the first Friday on or after `firstDay` at 09:00, so for a Friday first day it has already passed, or passes that morning. `Week` expires and the new hire is surveyed about their first week on day one. (it says: "At the end of the week, the new hire answers a short survey") Suggested: When the first day is a Friday (or late in the week), set `weekEndAt` to the following Friday.
- high `Onboarding/Cancellation`: Cancellation only has code write cancellation.md, and no state shows or sends it to anyone. A team that already confirmed (laptop and accounts, badge and desk, contract) hears nothing, yet the run ends cancelled and says the three teams were told. (it says: "All open work stops, People Ops tells IT, Facilities and Payroll, and the onboarding is cancelled at once.") Suggested: Add a People Ops ask after the file is written that shows cancellation.md and has them confirm it was passed to IT, Facilities and Payroll (or a send that really delivers it) before the run ends.
- high `Onboarding/Escalate`: Once the check date passes, Payroll's TeamPart ends late, and Payroll can only confirm on the Escalate form. That form neither shows the signed contract file nor says it is missing, asks People Ops for nothing, and accepts any reference. A contract that was never attached can be recorded as registered; with a request arriving inside five working days, TeamPart's own asks expire at once, so this is the only way Payroll is asked. (it says: "Payroll needs the signed contract file; if it is not attached, Payroll asks People Ops for it.") Suggested: Keep the late Payroll work running through its own Register and GiveContract states while the Head of People decides, or give Escalation the same file check and People Ops request.
- high `Onboarding/Escalate`: A late IT is asked only to 'order the laptop': the message gives no Mac or Linux choice, and the form has no out-of-stock answer, so the manager is never asked and a pending choice or wait is dropped. When the request arrives inside five working days, IT's Order ask expires at once, so IT is never told which model to order. (it says: "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait; waiting means IT tries again the next working day.") Suggested: Keep IT's TeamPart work (model, out-of-stock choice, retry) running while the escalation is open; at the least, show the current laptop model in Escalation and give IT an out-of-stock route to the manager.
- high `Onboarding/FillIn`: The fillIn form has no defaults, and `submitted` sets every field that was not given to "". A manager who answers a return with only the missing start date wipes the name, role, team, laptop and buddy already given, so the request is returned again for them, or a named buddy is silently lost. (it says: "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it.") Suggested: Give the fillIn ask defaults from the current cells, or keep the existing value in `set` when a field is not given.
- high `Onboarding/TellManager`: TellManager only writes manager-notice.md, which no ask shows to the manager or to People Ops to pass on, and which is not a process result. After an unapproved email the run records `managerTold` and finishes, though the manager was never told. (it says: "after that People Ops sends it as it stands and tells the manager") Suggested: Have People Ops (or a real message to the manager) deliver the notice and confirm it before `managerTold`.
- low `Onboarding/TellManager`: Every `notReviewed` email is reported as 'without your review, because it was due'. That is false when the manager declined the review (it was not due), or when they asked for a first round of changes and did not answer the second review. Suggested: Word the notice as 'without your approval', or record declined and expired-after-changes separately and state the right reason.
- high `Onboarding/FillIn`: The returned form has no defaults, and `submitted` overwrites every request cell with what this answer holds, or "" when a field is absent. A manager who completes only what the note says is missing (say, the start date) wipes name, role, team, laptop and buddy, gets the request returned again, and a lost buddy is later replaced by one People Ops assigns. (it says: "People Ops returns the request with a note saying what is missing, and the manager completes it.") Suggested: Give `fillIn` defaults from hireName, hireRole, team, startDate, laptop and buddy, or keep the held value when a field comes back blank.
- high `Onboarding/Escalate`: After the check date the team forms close, and the only way to confirm is `escalate`. It shows no laptop model (not even one the manager switched to) and no contract file, and offers no 'out of stock' or 'not attached' answer. So the manager is never asked about stock, People Ops is never asked for the file, and Payroll can confirm without it. A request arriving inside five working days expires every team form at once, so the teams only ever get this one. (it says: "Payroll needs the signed contract file; if it is not attached, Payroll asks People Ops for it.") Suggested: Keep each team's own forms open while the Head of People is asked separately, so the laptop choice, the stock question and the contract request still work after the check date.
- high `Onboarding/TellManager, Onboarding/TellHead, Onboarding/Cancellation`: Each 'tell' is only a file written by code, and no form or later step shows it to anyone. manager-notice.md and head-notice.md are not even process results, and cancellation.md is never handed to IT, Facilities or Payroll. The manager does not learn the email went unapproved, the Head of People's question just disappears, and the teams are not told to undo their work or disable accounts. (it says: "after that People Ops sends it as it stands and tells the manager") Suggested: Have each notice delivered to its addressee, for example by a People Ops form that shows the file and confirms it was passed on, or by a notification to the role.
- medium `TeamPart/NextDay`: When the manager chooses to wait, IT is asked again after one calendar day (`after 1d`). A choice made on Friday brings the retry on Saturday. (it says: "waiting means IT tries again the next working day") Suggested: Wait until the next working day, skipping Saturday and Sunday.
- high `LateParts/Finish`: The Head of People's first answer (`withdrawFinish`, only a take-up with no decision) leaves Finish, which stops every late TeamPart, and the real choice is asked afterwards in Onboarding/Decide with no team work running. Until the Head decides, no team can confirm and the escalation can no longer lapse. An `undecided` answer restarts the parts from the beginning, so an open stock question or a chosen wait is lost. Suggested: Ask the Head of People for move or cancel (with the new date) in one form that stays open beside the late TeamParts, and stop them only when that decision is given. This follows the owner's words: "While a confirmation is missing it waits for the Head of People and nobody else decides; the teams keep working meanwhile."
- medium `TeamPart/PickModel`: On "wait", IT's retry day is whatever date the manager types: `waitChosen` checks only that it is a weekday, not that it is the next working day or even in the future. A past date asks IT again the same day. A far date leaves IT unasked until the check date, or for weeks in LateParts, where the check date is set in 2100. (it says: "waiting means IT tries again the next working day.") Suggested: Work out `retryAt` in code as 09:00 of the working day after the answer, and do not ask the manager for the date.
- low `Onboarding/Week`: The only departure report expires at `weekEndAt`, Friday 09:00. A new hire who leaves later on that Friday cannot be closed as ended early: they are surveyed and reminded, and the run ends without a survey, or completed. Suggested: Set `weekEndAt` to the end of Friday's working day, so that leaving during the first week can still be reported, as the owner's "leaves during the first week" requires.
- high `Onboarding/Escalate`: When the Head of People answers `withdrawFinish`, LateParts ends through TakeUp and Escalate leaves for RecordSoFar and Decide, which takes the late TeamPart children and their open asks with it (IT order, stock choice, desk, contract). While `decide` waits, which can be indefinitely, no team can confirm and any work in progress such as a chosen retry day is dropped, even though the Head was just told "The teams keep working". (it says: "While a confirmation is missing it waits for the Head of People and nobody else decides; the teams keep working meanwhile.") Suggested: Keep the late TeamPart children running while the decision form is open, for example by asking move or cancel in the state that spawns them, and record the confirmations only once the Head of People has decided or all have confirmed.
- high `LateParts/Finish`: When the Head of People answers `withdrawFinish`, `LateParts` goes to `TakeUp` and ends, which closes every open `TeamPart` form (order, stock choice, desk, contract) before `Onboarding/Escalation/Decide` has been answered. While that decision is pending, possibly for days, no team can confirm, so the escalation can no longer lapse, although the form just told the Head of People "The teams keep working"; the reason typed there is also not shown at `Decide`. (it says: "While a confirmation is missing it waits for the Head of People and nobody else decides; the teams keep working meanwhile.") Suggested: Let the Head of People give move or cancel in a form that stands beside the running team parts, and end those parts only once that decision is made or all three have confirmed.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Onboarding/TellManager, Onboarding/TellHead, Onboarding/Cancellation`: "Telling" is only code writing manager-notice.md, head-notice.md or cancellation.md: no state sends or shows any of them to anyone, and the first two are not even results of the process. The run goes on, or ends cancelled, as if the manager, the Head of People and the teams had been told, so IT may never learn to disable accounts. (it says: "after that People Ops sends it as it stands and tells the manager") Suggested: Have People Ops deliver each notice through an ask that shows it and confirms it was sent, or otherwise address it to its recipients.
- medium `TeamPart/NextDay`: `NextDay` waits `1d`, a calendar day, so a "wait" chosen on a Friday asks IT again on Saturday. It also does not watch `escalateAt`: if the check date falls during the wait, the team is not reported late, and the escalation is held back until the wait ends. (it says: "waiting means IT tries again the next working day") Suggested: Wait until a computed next-working-day time, and leave for the late route if `escalateAt` comes first.
- medium `Onboarding/Meet`: `Meet` asks only the buddy, with no deadline and nothing for People Ops. If the buddy is silent when the new hire does not turn up or leaves early, People Ops cannot close the onboarding as ended early, and the week and survey never start. Suggested: Give People Ops an ask in `Meet` (or a deadline leading to `Absent`) so a no-show or departure can be recorded without the buddy's answer.
- medium `Onboarding/TellHead`: When the last team confirms before the Head of People answers, TellHead only writes head-notice.md and nobody is shown it. The Head of People, who was asked to decide, is never told the escalation lapsed, while the run records `headTold`. (it says: "If all three confirm before the Head of People answers, the escalation lapses, People Ops tells the Head of People, and the onboarding continues with the original date.") Suggested: Deliver the notice to the Head of People through an ask or a real message before `headTold`.
- low `Onboarding/StillOpen`: A confirmation given on the Escalate form is put only in its variable, and preparations.md is not rewritten on the lapsed route. The run goes on to the welcome email and ends with preparations.md still showing the late team's confirmation as empty. Suggested: Rewrite preparations.md (pass through Record) after the last confirmation arrives at Escalate.
- medium `Onboarding/Escalate`: One `escalate` form goes to the Head of People, IT, Facilities and Payroll, with `move` and `cancel` among its choices, and no event checks who answered. A team member picking `cancel` or `move` cancels the onboarding or changes the start date, and cancellation.md says the Head of People did it. (it says: "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding.") Suggested: Ask the Head of People for the decision in a form of their own, and let the teams' form only confirm.
- medium `TeamPart/Order, TeamPart/Desk, TeamPart/Register, TeamPart/PickModel, TeamPart/GiveContract`: Declining any of these forms (`turnedDown`) ends the team as `late` even well before the check date. Once the other teams finish, the Head of People is escalated to early and may move or cancel. Elsewhere in the library, declining means 'left for later' and the form is asked again. (it says: "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People") Suggested: On a decline, ask the same form again and let only the check date make a team late.
- low `Onboarding/Cancellation`: The reason People Ops types in any withdraw form is only passed as the event's `reason`. cancellation.md never reads it and says just 'the offer was withdrawn', so the teams and the record lose the why. Suggested: Keep the withdrawal reason in a cell and include it in cancellation.md.
- low `Onboarding/TellManager`: Every `notReviewed` email is reported as sent 'without your review, because it was due'. That is wrong when the manager declined the review, and when they asked for first-round changes and the revision was ready only after the sending day. Suggested: Word the notice from what happened: review declined, revised version not reviewed in time, or no review at all.
- medium `Onboarding/Meet`: Only the buddy can leave Meet, and People Ops is asked whether the new hire is delayed or not joining only if the buddy declines the form. If the hire does not turn up, or leaves early, and the buddy says nothing, People Ops has no way to close the onboarding as ended early and it waits indefinitely. (it says: "At the end of the week, the new hire answers a short survey") Suggested: Give People Ops an ask beside the buddy's `meet` form to report that the new hire is not joining or has left. The owner settled that "People Ops closes it as ended early".
- low `Onboarding/DayOne`: When the new hire is delayed, the run sits in Meet or Absent before their actual first day, and neither offers a withdrawal. An offer withdrawn then can only be recorded as "not joining", which ends the run as ended early, with no cancellation notice to the teams. (it says: "The onboarding is cancelled if the offer is withdrawn at any point before day one.") Suggested: Offer the withdrawal in Absent and beside Meet while the new hire has not been met, leading to Cancellation.
- medium `TeamPart/PickModel`: The retry day is whatever weekday the manager types in `tryAgainOn`; nothing checks that it is the next working day or even in the future. A past date or today's date sends IT the order again at once, and a date weeks ahead holds IT that long, with no cap at all in a part started by `LateParts`, where `escalateAt` is set beyond reach. (it says: "waiting means IT tries again the next working day") Suggested: Have code work out the next working day from the time the manager chose to wait, without asking the manager for a date.

## Findings

- contested `D5:Onboarding/Sending`: "Sending" shares 1 cells inside and 4 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells The writer's reason: the phase holds a loop of the source, whose steps belong together
- untested `cover:Onboarding/Decided`: no generated path sends dateMoved, headCancelled (a path made for it stops: Teams: TeamPart has no end outside the join): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: Onboarding/PassHeadNotice (no generated path sends headTold); HeadDecision/NewDate (no generated path sends dateGiven)
- untested `cover:Onboarding/BuddyNamed`: no generated path sends unnamed (a path made for it stops: BuddyNamed sends named, not unnamed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Onboarding/AssignBuddy (no generated path sends assigned)
- untested `cover:TeamPart/PickModelLate`: no generated path sends late (a path made for it stops: Teams: TeamPart never sends PickModelLate:late): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- contested `rule-impure:TeamPart/Laptop/PlanRetry`: a rule reads the clock: [int(state.enteredAt) / 86400000].map(d, (d + ((d + 4) % 7 == 5 ? 3 : ((d + 4) % 7 == 6 ? 2 : 1))) * The writer's reason: state.enteredAt is recorded with the run, so a replay reads the same time; no other way gives the day after the manager's answer.
- unchecked `needed:HeadDecision`: parameter hireName of LateParts (Working → LateParts/Finish, LateParts/TakeUp): no path checks it where it is used
- unchecked `needed:HeadDecision`: parameter hireRole of LateParts (Working → LateParts/Finish): no path checks it where it is used
- unchecked `needed:HeadDecision`: parameter team of LateParts (Working → LateParts/Finish): no path checks it where it is used
- unchecked `needed:HeadDecision`: parameter startDate of LateParts (Working → LateParts/Finish, LateParts/TakeUp): no path checks it where it is used
- unchecked `needed:HeadDecision`: parameter laptop of LateParts (Working → LateParts/Finish): no path checks it where it is used
- unchecked `needed:HeadDecision`: parameter contractFile of LateParts (Working → LateParts/Finish): no path checks it where it is used
- unchecked `needed:HeadDecision`: parameter assetTag of LateParts (Working → LateParts/Finish): no path checks it where it is used
- unchecked `needed:HeadDecision`: parameter deskNumber of LateParts (Working → LateParts/Finish): no path checks it where it is used
- unchecked `needed:HeadDecision`: parameter contractRecord of LateParts (Working → LateParts/Finish): no path checks it where it is used
- unchecked `needed:LateParts`: parameter owner of TeamPart (Finish → TeamPart/Whose, TeamPart/KeepLaptop, TeamPart/KeepContract, TeamPart/Confirm): no path checks it where it is used
- unchecked `needed:LateParts`: parameter hireName of TeamPart (Finish → TeamPart/Order, TeamPart/PickModel, TeamPart/PlanRetry, TeamPart/Desk, TeamPart/Register, TeamPart/GiveContract): no path checks it where it is used
- unchecked `needed:LateParts`: parameter hireRole of TeamPart (Finish → TeamPart/Order): no path checks it where it is used
- unchecked `needed:LateParts`: parameter team of TeamPart (Finish → TeamPart/Order, TeamPart/Desk): no path checks it where it is used
- unchecked `needed:LateParts`: parameter startDate of TeamPart (Finish → TeamPart/Order, TeamPart/Desk, TeamPart/Register): no path checks it where it is used
- unchecked `needed:LateParts`: parameter laptop of TeamPart (Finish → TeamPart/Whose): no path checks it where it is used
- unchecked `needed:LateParts`: parameter contractFile of TeamPart (Finish → TeamPart/Whose): no path checks it where it is used
- unchecked `needed:LateParts`: parameter escalateAt of TeamPart (Finish → TeamPart/PlanRetry): no path checks it where it is used
- unchecked `needed:Onboarding`: var remindAt (Week, WeekLate → Survey): no path checks it where it is used
- unchecked `needed:Onboarding`: var closeAt (Week, WeekLate → Reminder): no path checks it where it is used
- unchecked `needed:Onboarding`: var rating (Survey, Reminder → Rating, FollowUp): no path checks it where it is used
- unchecked `needed:Onboarding`: var surveyComment (Survey, Reminder → FollowUp): no path checks it where it is used
- unchecked `needed:Onboarding`: file head-notice.md (TellHead → PassHeadNotice): no path checks it where it is used
- unchecked `needed:Onboarding`: file manager-notice.md (TellManager → PassManagerNotice): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter laptop of TeamPart (Teams → TeamPart/Whose): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of TeamPart (Teams → TeamPart/Whose): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter escalateAt of TeamPart (Teams → TeamPart/PlanRetry): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter hireName of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter hireRole of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter team of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter laptop of HeadDecision (Escalate → HeadDecision/Working): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of HeadDecision (Escalate → HeadDecision/Working): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter assetTag of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter deskNumber of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractRecord of HeadDecision (Escalate → HeadDecision/Working, HeadDecision/NewDate): no path checks it where it is used
- unchecked `needed:TeamPart`: var retryAt (PlanRetry → NextDay): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `ended-early` | `endedEarly` | the shortest route to the end `endedEarly` |
| `ended-without-survey` | `endedWithoutSurvey` | the shortest route to the end `endedWithoutSurvey` |
| `email-rounds-bound` | `completed` | loop `emailRounds` taken 1 time(s), then `lastChangesAsked` |
| `write-email-not-written` | `completed` | `WriteEmail` sends `notWritten` back to `WriteEmail` twice, the second round with the same answers |
| `last-changes-not-written` | `completed` | `LastChanges` sends `notWritten` back to `LastChanges` twice, the second round with the same answers |
| `send-not-sent` | `completed` | `Send` sends `notSent` back to `Send` twice, the second round with the same answers |
| `pass-manager-notice-not-passed-on` | `completed` | `PassManagerNotice` sends `notPassedOn` back to `PassManagerNotice` twice, the second round with the same answers |
| `absent-delayed` | `completed` | `Absent` sends `delayed` back to `Meet` twice, the second round with the same answers |
| `week-nothing-to-report` | `completed` | `Week` sends `nothingToReport` back to `Week` twice, the second round with the same answers |
| `survey-survey-not-now` | `completed` | `Survey` sends `surveyNotNow` back to `Survey` twice, the second round with the same answers |
| `reminder-answered` | `completed` | `Reminder` sends `answered` back to `Rating` once |
| `reminder-survey-not-now` | `completed` | `Reminder` sends `surveyNotNow` back to `Reminder` twice, the second round with the same answers |
| `follow-up-not-held` | `completed` | `FollowUp` sends `notHeld` back to `FollowUp` twice, the second round with the same answers |
| `pass-cancel-notice-not-passed-on` | `cancelled` | `PassCancelNotice` sends `notPassedOn` back to `PassCancelNotice` twice, the second round with the same answers |
| `teams-offer-withdrawn` | `cancelled` | `Teams` is cancelled: `offerWithdrawn` (speculative) |
| `hold-offer-withdrawn` | `cancelled` | `Hold` is cancelled: `offerWithdrawn` |
| `absent-not-joining` | `endedEarly` | `Absent` sends `endedEarly` (`notJoining`) |
| `absent-delayed-2` | `completed` | `Absent` sends `delayed`, declined |
| `team-part-order-not-yet-twice` | `completed` | one TeamPart: `Order` sends `notYet` back to `Order` twice, on the route of `completed` |
| `team-part-pick-model-not-yet-twice` | `completed` | one TeamPart: `PickModel` sends `notYet` back to `PickModel` twice, on the route of `completed` |
| `team-part-desk-not-yet-twice` | `completed` | one TeamPart: `Desk` sends `notYet` back to `Desk` twice, on the route of `completed` |
| `team-part-register-not-yet-twice` | `completed` | one TeamPart: `Register` sends `notYet` back to `Register` twice, on the route of `completed` |
| `team-part-give-contract-not-yet-twice` | `completed` | one TeamPart: `GiveContract` sends `notYet` back to `GiveContract` twice, on the route of `completed` |
| `team-part-pick-model-wait-chosen` | `completed` | one TeamPart: `PickModel` sends `waitChosen`, on the route of `completed` |
| `review-late-not-reviewed-as-it-stood` | `endedEarly` | `ReviewLate` sends `notReviewed` back to `Hold` once; there `Standing` sends `asItStood` |
| `fill-in-submitted-sets-returned` | `cancelled` | `FillIn` sets `hireName` where not `has(answer.hireName) && trim(answer.hireName) != ""`, `has(vars.hireName)`, `hireRole` where not `has(answer.hireRole) && trim(answer.hireRole) != ""`, `has(vars.hireRole)`, `team` where not `has(answer.team) && trim(answer.team) != ""`, `has(vars.team)`, `startDate` where not `has(answer.startDate) && trim(answer.startDate) != ""`, `has(vars.startDate)` and 2 more; there `Completeness` sends `returned` |
| `review-late-not-reviewed-order-as-it-stood` | `endedEarly` | `ReviewLate` sends `notReviewed` back to `Hold` once; a child sends `notYet` at `Order`; there `Standing` sends `asItStood` |
| `hold-offer-withdrawn-asked-again` | `cancelled` | `Hold` is cancelled: `offerWithdrawn`; asked again first (a needed answer left blank): `WriteEmail` (speculative) |

Notes:
- no writer of hireName before it is read
- no writer of hireRole before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of headDecision before it is read
- no writer of newStartDate before it is read
- no writer of emailStanding before it is read
- path fill-in-not-filled-in dropped: not realizable by the generated data (Meet sends reask, not met)
- path fill-in-not-filled-in-once dropped: not realizable by the generated data (Meet sends reask, not met)
- path completeness-returned dropped: not realizable by the generated data (Completeness sends requestComplete, not returned)
- path completeness-returned-once dropped: not realizable by the generated data (Completeness sends requestComplete, not returned)
- path decided-date-moved dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path decided-date-moved-once dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path decided-head-cancelled dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path pass-head-notice-head-told dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path pass-head-notice-not-passed-on dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path pass-head-notice-not-passed-on-once dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path assign-buddy-assigned dropped: not realizable by the generated data (BuddyNamed sends named, not unnamed)
- path assign-buddy-not-assigned dropped: not realizable by the generated data (BuddyNamed sends named, not unnamed)
- path assign-buddy-not-assigned-once dropped: not realizable by the generated data (BuddyNamed sends named, not unnamed)
- path pass-head-notice-offer-withdrawn dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path team-part-order-late-late dropped: not realizable by the generated data (Teams: TeamPart never sends Order:late (Whose:forIt > Order:outOfStock > PickModel:waitChosen > PlanRetry:retryPlanned > NextDay:nextDayCame > Order:outOfStock > PickModel:otherPicked > KeepLaptop:laptopKept > Order ends late))
- path team-part-order-late-late-elsewhere dropped: not realizable by the generated data (Escalate: HeadDecision has no end outside the join (Working ends confirmed))
- path team-part-pick-model-deadline-passed-late dropped: not realizable by the generated data (Teams: TeamPart never sends PickModel:deadlinePassed)
- path team-part-pick-model-deadline-passed-late-elsewhere dropped: not realizable by the generated data (Escalate: HeadDecision has no end outside the join (Working ends confirmed))
- path team-part-desk-late-late dropped: not realizable by the generated data (Teams: TeamPart never sends Desk:late (Whose:forFacilities > Desk ends late))
- path team-part-desk-late-late-elsewhere dropped: not realizable by the generated data (Escalate: HeadDecision has no end outside the join (Working ends confirmed))
- path team-part-register-late-late dropped: not realizable by the generated data (Teams: TeamPart never sends Register:late (Whose:forPayroll > Register:notAttached > GiveContract:contractGiven > KeepContract:contractKept > Register ends late))
- path team-part-register-late-late-elsewhere dropped: not realizable by the generated data (Escalate: HeadDecision has no end outside the join (Working ends confirmed))
- path team-part-give-contract-late-late dropped: not realizable by the generated data (Teams: TeamPart never sends GiveContract:late (Whose:forPayroll > Register:notAttached > GiveContract:contractGiven > KeepContract:contractKept > Register:notAttached > GiveContract ends late))
- path team-part-give-contract-late-late-elsewhere dropped: not realizable by the generated data (Escalate: HeadDecision has no end outside the join (Working ends confirmed))
- path team-part-pick-model-late-late dropped: not realizable by the generated data (Teams: TeamPart never sends PickModelLate:late)
- path team-part-pick-model-late-late-elsewhere dropped: not realizable by the generated data (Teams: TeamPart never sends PickModelLate:late)
- path head-decision-new-date-date-kept-twice dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path head-decision-new-date-date-kept-twice-elsewhere dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path head-decision-new-date-date-given dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path head-decision-new-date-date-given-elsewhere dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path head-decision-new-date-date-kept dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path head-decision-new-date-date-kept-elsewhere dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path decided-date-moved-none dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path decided-date-moved-once-none dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path decided-head-cancelled-none dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path pass-head-notice-head-told-none dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path pass-head-notice-not-passed-on-none dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path pass-head-notice-not-passed-on-once-none dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)
- path pass-head-notice-offer-withdrawn-none dropped: not realizable by the generated data (Teams: TeamPart has no end outside the join)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | People Ops returns a request because the start date is missing, and the manager does not complete it. Does the onboarding wait indefinitely, or does it end or go to someone else at some point? | It waits until the manager completes the request, however many returns that takes, and ends only if the offer is withdrawn. | assume | FillIn and Completeness loop without a limit; only the cancel ends it. |
| `i2` | A complete request arrives only four working days before the start date, so the five-day point has already passed. Does it go straight to the Head of People, or do the three teams start first? | Both at once: the three teams start and People Ops escalates to the Head of People immediately. | fact | Teams starts the children with escalateAt already past, so Teams sends teamLate at once; Escalate restarts the late teams with no check date beside the Head of People. |
| `i3` | IT has not confirmed, but Facilities and Payroll have, and the Head of People moves the start date by two weeks. Do the two confirmations stand, and what happens if IT is late again for the new date? | Confirmations already given stand and only the outstanding team carries on. The five-working-day check applies to the new date, and a further miss is escalated again, with no fixed limit on moves. | assume | Teams.skipIf, HeadDecision/NewDate, Decided.dateMoved (new escalateAt), back to Preparations. |
| `i4` | People Ops escalates a missing confirmation, and the last team confirms before the Head of People has answered. Does the onboarding continue, or is the decision still needed? And what if the Head of People never answers? | If all three confirm before the Head of People answers, the escalation lapses, People Ops tells the Head of People, and the onboarding continues with the original date. While a confirmation is missing it waits for the Head of People and nobody else decides; the teams keep working meanwhile. | assume | Escalate runs HeadDecision: the teams' own parts (LateParts) run beside the Head of People's two asks, to move and to cancel, with no deadline; lastConfirmed leads to TellHead and PassHeadNotice. |
| `i5` | The manager asks for changes to the welcome email a second time. Does People Ops make those changes and send it without another review, or send it without the second set of changes? | People Ops makes the second set of changes, sends the email without a third review and tells the manager. It is still sent on the date in step 4. | fact | The loop emailRounds on Review, LastChanges, ComposeLast, Hold, Send, TellManager, PassManagerNotice. |
| `i6` | The manager has not answered the review of the welcome email, and it is now three working days before the start date. Does the email go out or wait for the manager? | It goes out on that day as it stands and People Ops tells the manager. An email approved earlier is held until that day; one that is ready later goes out as soon as it is ready. | assume | Review's deadline at sendAt, Hold, TellManager, PassManagerNotice. |
| `i7` | The offer is withdrawn, or the Head of People cancels, after the laptop is ordered, the badge prepared and the contract registered. Must the teams undo that work before the onboarding counts as cancelled? | No. All open work stops, People Ops tells IT, Facilities and Payroll, and the onboarding is cancelled at once. Each team undoes its own work outside this process (IT should disable any accounts promptly). | assume | Onboarding's cancel, and HeadDecision's cancel through Decided.headCancelled, lead to Cancellation (CancelNotice, PassCancelNotice), then the end cancelled. |
| `i8` | The new hire does not turn up on day one, or leaves during the first week. How does the onboarding end? | People Ops closes it as ended early, separate from complete and from cancelled, with no survey or follow-up. Only when People Ops confirms the person is not joining or has left; after a short delay the buddy meets them on their actual first day. | assume | Absent and Week, the end endedEarly; Meet.firstDay holds the actual first day. |
| `i9` | The week is over and the new hire has not answered the survey. Does the onboarding stay open until they do, or can it be closed without the survey? | People Ops reminds the new hire once. If there is still no answer five working days later, People Ops closes the onboarding as ended without a survey, not as complete. | assume | Survey, Reminder (open until closeAt, five working days after the reminder), the end endedWithoutSurvey. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- Working days are counted Monday to Friday, from 09:00 to 17:00 UTC; public holidays are not known.: The rules have no holiday calendar. (source: "five working days before the start date")
- The next working day is read from the time the step PlanRetry is entered.: state.enteredAt is recorded with the run, so a replay reads the same time; no other way gives the day after the manager's answer. (source: "waiting means IT tries again the next working day")
- The Head of People decides on two asks that stand beside the teams' running work, one to move the start date and one to cancel. The new date is asked right after they chose to move; the teams' open forms close only then.: An ask beside running work carries no fields. The teams start again with the new date, keeping what they confirmed or settled (laptop model, contract file). (source: "People Ops escalates to the Head of People")
- The buddy form goes to the role buddy and names the person.: The model addresses roles, not one particular person. (source: "the buddy (named by the manager in the request) meets the new hire")

## Assumptions and ambiguities

- A person turning a form down leaves it open, where the source names no other result.: The owner lets the onboarding end only by withdrawal, the Head of People or a confirmed departure. (source: "the manager completes it")
- The end of the week is 17:00 on the first Friday after the actual first day (a Friday starter is asked the Friday after); the reminder goes out on the following Monday.: The source gives no hour or day. (source: "At the end of the week")
- A missing buddy is assigned after the welcome email and before day one.: The buddy must be known when day one comes. (source: "If no buddy was named, People Ops assigns one from the team")
- A moved start date is later than the one it replaces.: It is moved because the preparations are late. (source: "moves the start date")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 4163 lines of JSON; 4 process(es), 52 leaves (0 agent), 67 states with composites;
- library: 42 generated files, 18756 lines; 30 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_manager as manager
  actor role_people_ops as people ops
  participant TeamPart as TeamPart
  actor role_it as it
  participant Shared as Run's shared data
  actor role_facilities as facilities
  actor role_payroll as payroll
  participant HeadDecision as HeadDecision
  actor role_head_of_people as head of people
  participant LateParts as LateParts
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Note over Onboarding: Request
  Onboarding->>role_manager: FillIn: asks fillIn
  role_manager-->>Onboarding: answers fillIn
  Onboarding->>role_people_ops: FillIn: asks withdrawFillIn
  role_people_ops-->>Onboarding: answers withdrawFillIn
  Note over Onboarding: again: Completeness —returned→ FillIn
  Note over Onboarding: Cancellation
  Onboarding->>role_people_ops: PassCancelNotice: asks passCancelNotice
  role_people_ops-->>Onboarding: answers passCancelNotice
  Note over Onboarding: Preparations
  Onboarding->>role_people_ops: Teams: asks withdrawTeams
  role_people_ops-->>Onboarding: answers withdrawTeams
  loop each item of ["IT", "Facilities", "Payroll"]
    Onboarding->>+TeamPart: Teams spawns TeamPart (owner, hireName, hireRole, team, startDate, laptop, contractFile, escalateAt)
      Note over TeamPart: Laptop
      TeamPart->>role_it: Order: asks order
      role_it-->>TeamPart: answers order
      TeamPart->>role_manager: PickModel: asks pickModel
      role_manager-->>TeamPart: answers pickModel
      TeamPart->>Shared: KeepLaptop writes held/*.md
      Note over TeamPart: again: KeepLaptop —laptopKept→ Order
      Note over TeamPart: again: NextDay —nextDayCame→ Order
      TeamPart->>role_facilities: Desk: asks desk
      role_facilities-->>TeamPart: answers desk
      Note over TeamPart: Contract
      TeamPart->>role_payroll: Register: asks register
      role_payroll-->>TeamPart: answers register
      TeamPart->>role_people_ops: GiveContract: asks giveContract
      role_people_ops-->>TeamPart: answers giveContract
      TeamPart->>Shared: KeepContract writes held/*.md
      Note over TeamPart: again: KeepContract —contractKept→ Register
      TeamPart->>Shared: Confirm writes confirmed/*.md
      Note over TeamPart: again: Desk —deskConfirmed→ Confirm
      Note over TeamPart: again: Contract —registered→ Confirm
    TeamPart-->>-Onboarding: late | confirmed (Teams joins)
  end
  Shared-->>Onboarding: Record reads confirmed/Facilities.md
  Shared-->>Onboarding: Record reads confirmed/IT.md
  Shared-->>Onboarding: Record reads confirmed/Payroll.md
  Shared-->>Onboarding: Record reads held/IT.md
  Shared-->>Onboarding: Record reads held/Payroll.md
  Shared-->>Onboarding: RecordLate reads confirmed/Facilities.md
  Shared-->>Onboarding: RecordLate reads confirmed/IT.md
  Shared-->>Onboarding: RecordLate reads confirmed/Payroll.md
  Shared-->>Onboarding: RecordLate reads held/IT.md
  Shared-->>Onboarding: RecordLate reads held/Payroll.md
  Note over Onboarding: Welcome
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Onboarding->>role_people_ops: WriteEmail: asks withdrawWriteEmail
  role_people_ops-->>Onboarding: answers withdrawWriteEmail
  Onboarding->>role_manager: Review: asks review
  role_manager-->>Onboarding: answers review
  Onboarding->>role_people_ops: Review: asks withdrawReview
  role_people_ops-->>Onboarding: answers withdrawReview
  Onboarding->>role_people_ops: LastChanges: asks lastChanges
  role_people_ops-->>Onboarding: answers lastChanges
  Onboarding->>role_people_ops: LastChanges: asks withdrawLastChanges
  role_people_ops-->>Onboarding: answers withdrawLastChanges
  Note over Onboarding: again: Review —changesAsked→ WriteEmail
  Note over Onboarding: Escalation
  Onboarding->>role_people_ops: Escalate: asks withdrawEscalate
  role_people_ops-->>Onboarding: answers withdrawEscalate
  loop each item of ["escalation"]
    Onboarding->>+HeadDecision: Escalate spawns HeadDecision (hireName, hireRole, team, startDate, laptop, contractFile, assetTag, deskNumber, contractRecord, matter)
      HeadDecision->>role_head_of_people: Working: asks withdrawWorking
      role_head_of_people-->>HeadDecision: answers withdrawWorking
      loop each item of [params.startDate]
        HeadDecision->>+LateParts: Working spawns LateParts (hireName, hireRole, team, startDate, laptop, contractFile, assetTag, deskNumber, contractRecord)
          LateParts->>role_head_of_people: Finish: asks withdrawFinish
          role_head_of_people-->>LateParts: answers withdrawFinish
          loop each item of ["IT", "Facilities", "Payroll"]
            LateParts->>+TeamPart: Finish spawns TeamPart (owner, hireName, hireRole, team, startDate, laptop, contractFile, escalateAt)
              Note over TeamPart: Laptop
              TeamPart->>role_it: Order: asks order
              role_it-->>TeamPart: answers order
              TeamPart->>role_manager: PickModel: asks pickModel
              role_manager-->>TeamPart: answers pickModel
              TeamPart->>Shared: KeepLaptop writes held/*.md
              Note over TeamPart: again: KeepLaptop —laptopKept→ Order
              Note over TeamPart: again: NextDay —nextDayCame→ Order
              TeamPart->>role_facilities: Desk: asks desk
              role_facilities-->>TeamPart: answers desk
              Note over TeamPart: Contract
              TeamPart->>role_payroll: Register: asks register
              role_payroll-->>TeamPart: answers register
              TeamPart->>role_people_ops: GiveContract: asks giveContract
              role_people_ops-->>TeamPart: answers giveContract
              TeamPart->>Shared: KeepContract writes held/*.md
              Note over TeamPart: again: KeepContract —contractKept→ Register
              TeamPart->>Shared: Confirm writes confirmed/*.md
              Note over TeamPart: again: Desk —deskConfirmed→ Confirm
              Note over TeamPart: again: Contract —registered→ Confirm
            TeamPart-->>-LateParts: late | confirmed (Finish joins)
          end
          LateParts->>Shared: TakeUp writes escalations/*.md
        LateParts-->>-HeadDecision: confirmed | childFailed | dateMoving (Working joins)
      end
      HeadDecision->>role_head_of_people: NewDate: asks newDate
      role_head_of_people-->>HeadDecision: answers newDate
      HeadDecision->>role_head_of_people: NewDate: asks withdrawNewDate
      role_head_of_people-->>HeadDecision: answers withdrawNewDate
      HeadDecision->>Shared: HandDate writes newdates/*.md
      Note over HeadDecision: again: NewDate —dateKept→ Working
    HeadDecision-->>-Onboarding: confirmed | childFailed | headCancelled | moved (Escalate joins)
  end
  Shared-->>Onboarding: RecordRest reads confirmed/Facilities.md
  Shared-->>Onboarding: RecordRest reads confirmed/IT.md
  Shared-->>Onboarding: RecordRest reads confirmed/Payroll.md
  Shared-->>Onboarding: RecordRest reads held/IT.md
  Shared-->>Onboarding: RecordRest reads held/Payroll.md
  Shared-->>Onboarding: RecordSoFar reads confirmed/Facilities.md
  Shared-->>Onboarding: RecordSoFar reads confirmed/IT.md
  Shared-->>Onboarding: RecordSoFar reads confirmed/Payroll.md
  Shared-->>Onboarding: RecordSoFar reads held/IT.md
  Shared-->>Onboarding: RecordSoFar reads held/Payroll.md
  Shared-->>Onboarding: RecordSoFar reads newdates/escalation.md
  Onboarding->>role_people_ops: PassHeadNotice: asks passHeadNotice
  role_people_ops-->>Onboarding: answers passHeadNotice
  Onboarding->>role_people_ops: PassHeadNotice: asks withdrawPassHeadNotice
  role_people_ops-->>Onboarding: answers withdrawPassHeadNotice
  Note over Onboarding: Sending
  Onboarding->>role_people_ops: Hold: asks withdrawHold
  role_people_ops-->>Onboarding: answers withdrawHold
  Onboarding->>role_people_ops: Send: asks send
  role_people_ops-->>Onboarding: answers send
  Onboarding->>role_people_ops: Send: asks withdrawSend
  role_people_ops-->>Onboarding: answers withdrawSend
  Onboarding->>role_people_ops: PassManagerNotice: asks passManagerNotice
  role_people_ops-->>Onboarding: answers passManagerNotice
  Onboarding->>role_people_ops: PassManagerNotice: asks withdrawPassManagerNotice
  role_people_ops-->>Onboarding: answers withdrawPassManagerNotice
  Note over Onboarding: BuddyReady
  Onboarding->>role_people_ops: UntilDayOne: asks withdrawUntilDayOne
  role_people_ops-->>Onboarding: answers withdrawUntilDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_people_ops: AssignBuddy: asks withdrawAssignBuddy
  role_people_ops-->>Onboarding: answers withdrawAssignBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ UntilDayOne
  Note over Onboarding: DayOne
  Onboarding->>role_buddy: Meet: asks meet
  role_buddy-->>Onboarding: answers meet
  Onboarding->>role_people_ops: Absent: asks absent
  role_people_ops-->>Onboarding: answers absent
  Note over Onboarding: again: Absent —delayed→ Meet
  Note over Onboarding: FirstWeek
  Onboarding->>role_people_ops: Week: asks week
  role_people_ops-->>Onboarding: answers week
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_new_hire: Reminder: asks reminder
  role_new_hire-->>Onboarding: answers reminder
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: Reminder —answered→ Rating
  Note over Onboarding: again: Preparations —offerWithdrawn→ Cancellation
  Note over Onboarding: again: Welcome —offerWithdrawn→ Cancellation
  Note over Onboarding: again: Welcome —reviewRefused→ Sending
  Note over Onboarding: again: Welcome —roundsSpent→ Sending
  Note over Onboarding: again: Welcome —notReviewed→ Sending
  Note over Onboarding: again: Escalation —offerWithdrawn→ Cancellation
  Note over Onboarding: again: Escalation —dateMoved→ Preparations
  Note over Onboarding: again: Escalation —headCancelled→ Cancellation
  Note over Onboarding: again: Escalation —headTold→ Welcome
  Note over Onboarding: again: Sending —offerWithdrawn→ Cancellation
  Note over Onboarding: again: Sending —managerTold→ BuddyReady
  Note over Onboarding: again: BuddyReady —offerWithdrawn→ Cancellation
```

