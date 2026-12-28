# RESULT

Verified with stand-ins, no real agent tried: 3 process(es) compiled by the Formalize3 compiler from `model.json` (5333 lines) into 60 files (25859 lines). 49 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
warning D5 Onboarding Onboarding/Prepare: "Prepare" shares 0 cells inside and declares 2 outputs and 8 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
warning D5 Onboarding Onboarding/Cancellation: "Cancellation" shares 1 cells inside and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Onboarding/process.fsm.json: ReviewEmail.deadlinePassed "The manager gave no review.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Onboarding/process.fsm.json: ReviewEmailLate.notReviewed "The manager gave no review.": the Cast gives it to (decision), so its subject is the decision, not a role ("The check found …")
routes: ok (LateWork 51 pairs, 21 covering routes; Onboarding 103 pairs, 47 covering routes; TeamWork 32 pairs, 16 covering routes; 27 ms)
cases: ok (69 table leaves, 18347 cases, 65 from cases.json; 2990 ms)
  warning   NO CASE LateWork/StillOpen: stopped: no case makes its rule hold (when "escalation/decision.md" in shared && shared["escalation/decision.md"].startsWith(params.startDate)); unproved: the witness route's data could not be built (the search for its data stopped after 1000 steps)
  warning   NO CASE LateWork/Escalation/HeadDecides: moved: no case makes its rule hold (when forms.headDecides.status == "answered" && (forms.headDecides.value.decision == "move" && has(forms.headDecides.value.new); it reads forms.headDecides.value.decision, forms.headDecides.value.newStartDate, params.startDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (the search for its data stopped after 1000 steps)
  warning   NO CASE Onboarding/DecideDate: moved: no case makes its rule hold (when forms.decideDate.status == "answered" && (forms.decideDate.value.decision == "move" && has(forms.decideDate.value.newSta); it reads forms.decideDate.value.decision, forms.decideDate.value.newStartDate, vars.startDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Onboarding/CompleteRequest: no answer its form schema allows takes deadlinePassed)
  unreached LateWork/StillOpen: rule 1 (stopped) never holds in 160 cases
  unreached LateWork/Escalation/HeadDecides: rule 1 (moved) never holds in 479 cases
  unreached Onboarding/DecideDate: rule 1 (moved) never holds in 2237 cases
  paths-needed: 58 crossings, 52 covered, 6 no path checks; keep 2 of 43 paths: await-send-day-offer-withdrawn, team-work-ask-contract-not-confirmed-twice
  NEEDED      LateWork: var quartersWaited (WhichTeam, OrderLaptop, ChooseLaptop, ChooseLaptopLate → StillOpen, ChooseLaptop, ChooseLaptopLate): no path checks it where it is used
  NEEDED      LateWork: var asking (OrderLaptop, ChooseLaptop, KeepModel, PrepareDesk, AskContract, KeepContract, RegisterContract, OrderLaptopLate, ChooseLaptopLate, PrepareDeskLate, AskContractLate, RegisterContractLate → StillOpen): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of TeamWork (Teams → TeamWork/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamWork (Teams → TeamWork/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of LateWork (LateTeams → LateWork/WhichTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of LateWork (LateTeams → LateWork/WhichTeam): no path checks it where it is used
  branches: 31 decision branches, 19 taken by a path
  BRANCH      LateWork/StillOpen:stopped: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      LateWork/StillOpen:nextDayCame: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      LateWork/StillOpen:choiceOpen: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      LateWork/StillOpen:laptopOpen: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      LateWork/StillOpen:deskOpen: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      LateWork/StillOpen:contractOpen: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      LateWork/StillOpen:registrationOpen: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      LateWork/AllIn:allIn: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      LateWork/AllIn:someMissing: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Onboarding/WhoMustKnow:newDateToTell: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Onboarding/WhatDecided:moved: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Onboarding/WhatDecided:escalationWithdrawn: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       as-given (completed)
PASS       assign-buddy-buddy-assigned (completed)
PASS       assign-buddy-not-assigned (completed)
PASS       await-send-day-offer-withdrawn (cancelled)
PASS       cancelled (cancelled)
PASS       check-request-incomplete-sets (completed)
PASS       complete-request-not-completed (completed)
PASS       complete-request-offer-withdrawn (cancelled)
PASS       complete-request-resubmitted-arm-1-incomplete (cancelled)
PASS       complete-request-resubmitted-arm-2-incomplete (cancelled)
PASS       complete-request-resubmitted-sets-2-incomplete (cancelled)
PASS       complete-request-resubmitted-sets (completed)
PASS       complete-request-resubmitted (completed)
PASS       completed (completed)
PASS       day-one-not-met-sets-2 (completed)
PASS       day-one-not-met-sets (completed)
PASS       day-one-not-met (completed)
PASS       ended-without-survey (endedWithoutSurvey)
PASS       follow-up-conversation-declined (completed)
PASS       follow-up-missed (completed)
PASS       follow-up-not-held (completed)
PASS       late-work-head-decides-head-cancelled-head-cancelled-teams-to-tell (cancelled)
PASS       reach-delayed (completed)
PASS       reach-not-reported (completed)
PASS       remind-survey-answered (completed)
PASS       request-submitted-arm-1-incomplete (cancelled)
PASS       request-submitted-arm-2-incomplete (cancelled)
PASS       request-submitted-sets-2-incomplete (cancelled)
PASS       review-email-approved-sets (completed)
PASS       review-email-review-turned-down (completed)
PASS       revise-email-not-revised-reviewable-teams-to-tell (cancelled)
PASS       revise-email-revised (completed)
PASS       send-email-not-sent (completed)
PASS       team-work-ask-contract-not-confirmed-twice (completed)
PASS       team-work-choose-laptop-waiting (completed)
PASS       team-work-order-laptop-not-confirmed-twice (completed)
PASS       team-work-order-laptop-out-of-stock (completed)
PASS       team-work-prepare-desk-not-confirmed-twice (completed)
PASS       team-work-register-contract-not-confirmed-twice (completed)
PASS       teams-offer-withdrawn (cancelled)
PASS       tell-new-date-not-told-yet-incomplete (cancelled)
PASS       write-email-not-written (completed)
  unproved  LateWork: 45 of 51 pair(s) no path's trace takes, each on a covering route: WhichTeam:facilitiesWork, WhichTeam:payrollWork, OrderLaptop:outOfStock, OrderLaptop:notConfirmed, OrderLaptop:deadlinePassed, OrderLaptop:reask, PrepareDesk:deskReady, PrepareDesk:notConfirmed, PrepareDesk:deadlinePassed, PrepareDesk:reask, RegisterContract:registered, RegisterContract:fileMissing …
  unproved  Onboarding: 46 of 103 pair(s) no path's trace takes, each on a covering route: Request:reask, Prepare/WhoMustKnow:newDateToTell, Completeness/CompleteRequest:deadlinePassed, Completeness/CompleteRequest:reask, Prepare/TellNewDate:dateTold, Prepare/TellNewDate:notToldYet, Prepare/TellNewDate:offerWithdrawn, Prepare/TellNewDate:reask, Completeness/CompleteRequestLate:requestLate, Prepare/Teams:childFailed, DecideDate:moved, DecideDate:headCancelled …
  unproved  TeamWork: 11 of 32 pair(s) no path's trace takes, each on a covering route: LaptopAndAccounts/OrderLaptop:late, LaptopAndAccounts/OrderLaptop:reask, PrepareDesk:late, PrepareDesk:reask, RegisterContract:late, RegisterContract:reask, LaptopAndAccounts/ChooseLaptop:deadlinePassed, LaptopAndAccounts/ChooseLaptop:reask, AskContract:late, AskContract:reask, LaptopAndAccounts/ChooseLaptopLate:silent
(the paths a deadline ends, the timers shortened:)
PASS       answer-survey-remind-survey-both-late (endedWithoutSurvey)
PASS       answer-survey-survey-silent (completed)
PASS       decide-date-head-cancelled-sets-2 (cancelled)
PASS       decide-date-head-cancelled (cancelled)
PASS       remind-survey-ended-without-survey (endedWithoutSurvey)
PASS       review-email-late-not-reviewed (completed)
PASS       team-work-choose-laptop-deadline-passed-late (completed)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `decide-date-head-cancelled`, `review-email-late-not-reviewed`, `answer-survey-survey-silent`, `remind-survey-ended-without-survey`, `answer-survey-remind-survey-both-late`, `decide-date-head-cancelled-sets-2`, `team-work-choose-laptop-deadline-passed-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Onboarding/WhoMustKnow: no generated path sends newDateToTell (a path made for it stops: CheckRequest sends incomplete, not complete): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Onboarding/TellNewDate (no generated path sends dateTold)
COVER   Onboarding/WhatDecided: no generated path sends moved, escalationWithdrawn (moved: a path made for it stops: WhoMustKnow sends newDateToTell, not nobodyToTell; escalationWithdrawn: a path made for it stops: WhatDecided sends moved, not escalationWithdrawn): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Onboarding/TellHead: no generated path sends headTold (a path made for it stops: WhatDecided sends moved, not escalationWithdrawn): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Onboarding/DecideDate: no generated path sends moved (a path made for it stops: CheckRequest sends complete, not incomplete): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Onboarding/DecideDateLate (no generated path sends reminded)
COVER   Onboarding/Reach: no generated path sends notComing (a path made for it stops: DecideDate sends reask, not moved): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/WhichTeam: no generated path sends facilitiesWork, payrollWork (facilitiesWork: a path made for it stops: LateTeams: LateWork never sends WhichTeam:facilitiesWork; payrollWork: a path made for it stops: LateTeams: LateWork never sends WhichTeam:payrollWork): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/StillOpen: no generated path sends stopped, nextDayCame, choiceOpen, laptopOpen, deskOpen, contractOpen, registrationOpen (stopped: a path made for it stops: LateTeams: LateWork never sends StillOpen:stopped; nextDayCame: a path made for it stops: LateTeams: LateWork never sends StillOpen:nextDayCame; choiceOpen, laptopOpen: a path made for it stops: WhoMustKnow sends newDateToTell, not nobodyToTell; deskOpen: a path made for it stops: LateTeams: LateWork never sends StillOpen:deskOpen; contractOpen: a path made for it stops: LateTeams: LateWork never sends StillOpen:contractOpen; registrationOpen: a path made for it stops: LateTeams: LateWork never sends StillOpen:registrationOpen): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/OrderLaptop: no generated path sends outOfStock (a path made for it stops: WhoMustKnow sends newDateToTell, not nobodyToTell): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: LateWork/ChooseLaptop (no generated path sends otherPicked, waiting); LateWork/HeadDecides (no generated path sends moved)
COVER   LateWork/PrepareDesk: no generated path sends deskReady (a path made for it stops: LateTeams: LateWork never sends PrepareDesk:deskReady): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/AskContract: no generated path sends contractGiven (a path made for it stops: LateTeams: LateWork never sends AskContract:contractGiven): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/RegisterContract: no generated path sends registered, fileMissing (registered: a path made for it stops: LateTeams: LateWork never sends RegisterContract:registered; fileMissing: a path made for it stops: LateTeams: LateWork never sends RegisterContract:fileMissing): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/AllIn: no generated path sends allIn, someMissing (allIn: a path made for it stops: LateTeams: LateWork never sends AllIn:allIn; someMissing: a path made for it stops: WhoMustKnow sends newDateToTell, not nobodyToTell): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/OrderLaptopLate: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends OrderLaptopLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/ChooseLaptopLate: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends ChooseLaptopLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/PrepareDeskLate: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends PrepareDeskLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/AskContractLate: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends AskContractLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/RegisterContractLate: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends RegisterContractLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   LateWork/HeadDecidesLate: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends HeadDecidesLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
PHASE   Onboarding/Sending: dissolved into its parent: its steps share no cell of their own (4 cross it) (a composite groups states that share cells)
EVENT   Onboarding/RemindSurvey: reminderUnanswered → the end endedWithoutSurvey: sent as endedWithoutSurvey
EVENT   Onboarding/TeamsInvolved: noTeamToTell → the end cancelled: sent as cancelled
EVENT   Onboarding/TellTeams: teamsTold → the end cancelled: sent as cancelled
EVENT   TeamWork/OrderLaptop: checkDayCame → the end late: sent as late
EVENT   TeamWork/PrepareDesk: checkDayCame → the end late: sent as late
EVENT   TeamWork/AskContract: checkDayCame → the end late: sent as late
EVENT   TeamWork/RegisterContract: checkDayCame → the end late: sent as late
EVENT   TeamWork/AwaitCheckDay: checkDayReached → the end late: sent as late
EVENT   LateWork/StillOpen: escalationOver → the end stopped: sent as stopped
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 3 | 7 | 0 |
| 1 | results | 5 | 4 | 0 |
| 1 | words | 7 | 5 | 0 |
| 2 | bounds | 1 | 4 | 0 |
| 2 | results | 2 | 0 | 0 |
| 2 | words | 5 | 4 | 0 |

Sent to the writer:

- high `Onboarding/Teams`: Every TeamWork form ends as `late` at confirmBy, so while the Head of People decides, no late team has a way to confirm, although DecideLateTeams says "They go on working". `readyMeanwhile` then rests on People Ops' word, writes no confirmation and asks the team again, and a request completed after the check day ends all three teams at once, before they can do any work. (it says: "Do both at once: the three teams start work immediately and the case goes to the Head of People straight away") Suggested: Keep the late teams' work open past the check day while the escalation is asked: the check day raises the escalation beside the running work, and it is withdrawn, telling the Head of People, when all three have confirmed.
- medium `Onboarding/Completeness`: If the manager declines the returned request, `abandoned` goes to CloseCancelled. The onboarding is cancelled with no offer withdrawal and no decision by the Head of People, even when no start date is known. (it says: "With no start date, keep waiting and chasing the manager.") Suggested: Make the declined form return the request again (or set declinable false) instead of cancelling.
- medium `Onboarding/DecideLateTeams`: The one decision form is addressed to head-of-people and people-ops with `move`, `cancel` and `readyMeanwhile` all open to both, and a decline by either counts as cancellation. People Ops can therefore move the date or cancel the onboarding itself. (it says: "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding.") Suggested: Address move/cancel to head-of-people only, and give People Ops a separate form that only reports readyMeanwhile.
- critical `TeamWork (OrderLaptop, PrepareDesk, RegisterContract, AskContract) and Onboarding/Teams`: A team's task ends as `late` at confirmBy, and Teams escalates only once every child has ended, so no late team has an open task while the Head of People decides, although the message says "They go on working". With a request completed four days before the start, confirmBy is already past and the tasks expire at once, so no team starts work and none can confirm before the decision. (it says: "Do both at once: the three teams start work immediately and the case goes to the Head of People straight away") Suggested: Keep the unconfirmed teams' tasks open past confirmBy and escalate beside them, withdrawing the escalation when the last one confirms.
- high `Onboarding/CloseCancelled`: The cancellation only writes cancelled.md: no state addresses it or any task to IT, Facilities or Payroll, or even to People Ops. After an ordered laptop, created accounts or a registered contract, nobody is told to reverse them, and the run ends as if they had been. (it says: "People Ops records the cancellation and tells all three teams to stop and reverse what they did") Suggested: Add a step that has People Ops send cancelled.md, with what each team confirmed, to the three teams without waiting for their clean-up.
- high `Onboarding/HandOver`: HandOver only writes teams.md, which no ask shows to anyone, and a team that has confirmed is skipped by Teams. After the Head of People moves the date (teamsLate or noShow), the confirmed teams never learn the new date or the comment written with it. (it says: "Confirmations already given stand, and those teams are told the new date") Suggested: After a moved date, give a task that tells each confirmed team the new date and the Head of People's comment.
- low `Onboarding/DecideLateTeams`: The Head of People is asked to move or cancel without being told which of the three teams is missing or what the others confirmed; the message says only that not all have confirmed. (it says: "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding.") Suggested: List each team's confirmation, or "not confirmed", in the decideLateTeams message.
- low `Onboarding/Reach`: notComing writes its comment to arrivalNote, which is never cleared. After the Head of People moves the date, the buddy's new day-one task shows that old comment as "Delayed: ...". Suggested: Set arrivalNote to "" on notComing, or clear it when the date is moved.
- high `TeamWork/OrderLaptop, PrepareDesk, AskContract, RegisterContract; Onboarding/Teams`: Every team form expires at confirmBy and the child ends `late`, so while the Head of People decides, no team can record a confirmation, although DecideLateTeams says "They go on working". With a complete request four working days before start, the forms expire at once and the teams never get to work. They are asked again only after a move, or after People Ops answers readyMeanwhile. (it says: "Do both at once: the three teams start work immediately and the case goes to the Head of People straight away") Suggested: Keep the unconfirmed teams' forms open past the check day, running the escalation alongside them, and withdraw the escalation when all three confirm.
- high `Onboarding/CloseCancelled`: On a withdrawn offer or a Head of People cancellation, the run only writes cancelled.md and ends, and the teams' open forms simply disappear. No step asks anyone to tell IT, Facilities or Payroll, so an ordered laptop, live accounts and a registered contract can stay as they are. (it says: "People Ops records the cancellation and tells all three teams to stop and reverse what they did") Suggested: Before ending, have People Ops send the three teams the stop-and-reverse notice and confirm it was sent, without waiting for the clean-up.
- medium `Onboarding/CompleteRequest`: If the manager declines the returned request, `abandoned` goes to CloseCancelled and the onboarding is cancelled, with no offer withdrawal and no Head of People decision. (it says: "Wait for the manager, with reminders, returning the request as often as needed.") Suggested: Treat a declined completeRequest as still unanswered and return the request again, keeping the check-day escalation.
- medium `Onboarding/DecideLateTeams, Onboarding/DecideDate`: A declined decision form is taken as `headCancelled` and cancels the onboarding. DecideLateTeams is also addressed to People Ops, so People Ops dismissing it cancels without any Head of People decision. (it says: "who either moves the start date (and the process continues with the new date) or cancels the onboarding") Suggested: Treat a declined decision form like an unanswered one (remind and ask again), so that only an explicit `cancel` cancels.
- low `Onboarding/Reach`: On `notComing` the comment is stored in arrivalNote and never cleared. After the Head of People moves the date, the buddy's new day-one message reads "Delayed: <why they were not coming last time>". Suggested: Set arrivalNote to empty when DecideDate moves the date, after showing it to the Head of People.
- low `Onboarding/DecideLateTeams, Onboarding/DecideDate`: The comment beside `move` or `readyMeanwhile` is kept in headNote, which only CloseCancelled reads, and only on `cancel`. Though asked as "Anything the others should know", it reaches nobody. The Reach and day-one comments are likewise not shown to the Head of People deciding a no-show. Suggested: Show headNote in teams.md and the later messages, and buddyNote and arrivalNote in the DecideDate message.
- low `Onboarding/CloseCancelled`: The reason People Ops types when recording a withdrawn offer is stored in no variable, and cancelled.md says only "Head of People: no cancellation from them". The record does not say the offer was withdrawn or why. (it says: "People Ops records the cancellation") Suggested: Store the withdrawal reason in a variable at each offerWithdrawn event and write it into cancelled.md.
- high `LateWork/LaptopAndAccounts`: In late IT work, `ChooseLaptop` goes on `waiting` straight back to `OrderLaptop` with no next-day wait, unlike TeamWork's `AwaitRetry`. The manager's form also closes after 1 hour, after which IT is asked to retry at once and the manager can no longer answer until IT reports out of stock again. A laptop that is out of stock, a likely reason for IT being late, is therefore retried immediately. (it says: "waiting means IT tries again the next working day.") Suggested: Put a next-working-day wait (which still stops when the escalation is over) between `waiting` or silence and `OrderLaptop`, and keep the manager's choice open during it.
- medium `LateWork/Escalation`: The confirmations are only read after the Head of People's task expires (HeadDecides → HeadDecidesLate → AllIn, one hour), and a declined task reopens without reading them. If the last late team confirms within that hour, the task stays open, and a "move" or "cancel" answered then is written and applied although all three teams are ready. (it says: "If all three confirm before the Head of People decides, withdraw the escalation, tell the Head of People, and continue with the original date, sending the welcome email at once if it is already due.") Suggested: In ShareDecision, write "withdrawn" instead of the decision when all three confirmations are already in the shared data, so the run goes on to TellHead with the original date.
- medium `Onboarding/LateTeams`: LateTeams waits for every child, and a late team's child notices the Head of People's decision only when its open task expires. After "cancel", IT, Facilities or Payroll can for up to an hour still be asked to order, prepare or register for the cancelled hire, while cancelled.md and the notice to stop wait. A team that keeps answering without confirming (laptop out of stock, contract file missing) holds them longer. (it says: "The onboarding ends as cancelled at once; each team owns its own clean-up and the process does not wait for it.") Suggested: Let LateTeams leave as soon as the escalation child has ended with "decided", ending the team children still open, instead of waiting for all of them.
- high `TeamWork/OrderLaptop, PrepareDesk, AskContract, RegisterContract`: A team that dismisses its form (or People Ops dismissing the contract request) ends TeamWork as `turnedBack`, and Onboarding/Teams counts that as `teamsLate`. Once the other teams finish, the Head of People is asked, possibly weeks before the check day, with a message saying the five-working-day check was missed, and may move or cancel. (it says: "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People") Suggested: In TeamWork, ask a turned-back form again until confirmBy (as LateWork's `notConfirmed` does), so that only the check day makes a team late.
- medium `Onboarding/RecordWithdrawal`: The reason People Ops types in any `withdraw...` form is only passed as the event's reason, which no variable keeps and RecordWithdrawal neither shows nor prefills. People Ops is asked why a second time, and if they dismiss that form, cancelled.md says "No reason was given." although they gave one. (it says: "People Ops records the cancellation") Suggested: Keep the reason from each withdraw form in `withdrawalReason` (or prefill RecordWithdrawal with it), and do not overwrite it with "No reason was given."
- medium `Onboarding/AnswerSurvey`: A new hire who dismisses the first survey form takes `endedWithoutSurvey`: the onboarding closes at once, with no reminder and no five working days. (it says: "People Ops sends a reminder. If there is still no answer five working days later, the onboarding closes as 'ended without survey'") Suggested: Send a declined AnswerSurvey to RemindSurvey, as `surveySilent` does.
- medium `Onboarding/Reach`: If People Ops or the manager dismisses the Reach form, it counts as `notComing`, with an empty note. The Head of People is then told the new hire "is not coming as planned" and may cancel, although nobody reported that. (it says: "If they cannot be reached or will not come as planned, the case goes to the Head of People to move the start date or cancel.") Suggested: Ask Reach again when it is declined, so that only an explicit `notComing` escalates.
- medium `Onboarding/Request`: A manager who dismisses the first request form takes `notRequested`, and the onboarding is cancelled with no offer withdrawal and no Head of People decision. The same dismissal of the returned request is now correctly asked again. (it says: "Wait for the manager, with reminders, returning the request as often as needed.") Suggested: Treat a declined request like an empty one: set the items empty and let Completeness return it to the manager.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Onboarding/Teams`: A team or People Ops declining a team form (turnedBack) is counted as `teamsLate` as soon as the other children finish, possibly weeks before the check day. The Head of People is then asked to move or cancel and is told the five-working-day check was missed, and that team is not asked again until the date is moved or `readyMeanwhile` is answered. (it says: "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People") Suggested: Ask a team that turned its work back again (or make its forms non-declinable), and escalate only when the check day has come.
- medium `Onboarding/HandOver`: After a moved date the teams that already confirmed are skipped, and after a cancellation all children are dropped. The new date and the order to reverse go only into teams.md (not a process result) and cancelled.md, and no state asks anyone to pass them on, so IT, Facilities and Payroll are not told. (it says: "Confirmations already given stand, and those teams are told the new date") Suggested: Add a People Ops task (or a notice to the three teams) that tells them the new date after a move, and what to stop and reverse at cancellation.
- medium `Onboarding/CompleteRequest`: The returned request has no reminder: its only timer is confirmBy, which is set to 2100-01-01 when no start date is given. A silent manager is never chased, and with no date the run just sits. (it says: "Wait for the manager, with reminders, returning the request as often as needed.") Suggested: Add a periodic reminder that returns the request again, keeping the confirmBy escalation.
- medium `Onboarding/WelcomeEmail`: WriteEmail, ReviseEmail, SendEmail and Buddy/AssignBuddy all come before day one but have no offer-withdrawn form, unlike the other waiting states. A withdrawal there can only be recorded by declining the task, which no message says, so People Ops is left to carry out a step such as sending the welcome email. (it says: "The onboarding is cancelled if the offer is withdrawn at any point before day one.") Suggested: Add the withdraw ask and its `offerWithdrawn` route to CloseCancelled in these four states.
- medium `TeamWork/ChooseLaptop`: ChooseLaptop and AwaitRetry have no confirmBy timer, and only OrderLaptop ends as `late`. If the check day falls while IT is out of stock, the escalation waits for the manager's day and possibly the retry day, up to two days late. (it says: "If IT has not confirmed five working days before the start date, the normal escalation applies.") Suggested: Put `at: confirmBy` on ChooseLaptop and AwaitRetry too, leading to `late` (or to the escalation).
- low `TeamWork/AwaitRetry`: The retry is timed as one calendar day (`after: 1d`), as is the manager's silence in ChooseLaptop. A wait chosen on Friday sends IT the order again on Saturday. (it says: "waiting means IT tries again the next working day") Suggested: Compute the next working day and wait until it with `at`.
- low `Onboarding/AwaitWeekEnd`: The survey opens a fixed four calendar days after the buddy met the new hire. A Wednesday start gets it on Sunday, and a Thursday start on Monday of the next week. (it says: "At the end of the week, the new hire answers a short survey") Suggested: Compute the end of the first working week from the day of arrival and wait until it.
- medium `Onboarding/CloseCancelled`: cancelled.md never says why the onboarding was cancelled: the reason typed in any withdraw form is not stored, and a withdrawn offer reads only "Head of People: no cancellation from them". When the Head of People declines the form (headDecision "declined", which cancels), the record also says there was no cancellation from them. (it says: "People Ops records the cancellation") Suggested: Store the cause and its reason on every route into CloseCancelled and write them in cancelled.md, counting "declined" as the Head of People's cancellation.
- medium `Onboarding/DecideLateTeams`: When People Ops answers readyMeanwhile, the Head of People's task is closed and the run goes to HandOver with nothing telling them that the escalation is withdrawn. (it says: "withdraw the escalation, tell the Head of People") Suggested: On readyMeanwhile, add a task or message that tells the Head of People the escalation is withdrawn.
- medium `Onboarding/CompleteRequest`: The returned request is asked once and only timed by confirmBy: no reminder is ever sent. With no start date (confirmBy in 2100), a silent manager is never chased and the run just sits. (it says: "Wait for the manager, with reminders, returning the request as often as needed.") Suggested: Add a periodic timeout that returns the request to the manager again as a reminder.
- medium `Onboarding/ReviseEmail`: People Ops can change only start time, reception contact and schedule; welcome.md is otherwise a fixed template. A change the manager asks for elsewhere, such as an added sentence or different greeting, cannot be made, and after the second round the email goes out without it and without any record that it was left out. (it says: "Both rounds of changes are made.") Suggested: Let ReviseEmail edit the whole text, or add a free-text field that ComposeEmail includes.
- medium `TeamWork/ChooseLaptop`: After a day of silence the manager's form is closed and IT gets OrderLaptop again. A manager who answers later has no form for it, unless IT reports out of stock once more and a new one is opened. (it says: "Treat silence as 'wait': IT retries the chosen model each working day, and a later answer from the manager still applies.") Suggested: Keep the manager's choice open while IT retries, and apply a later answer to the model IT orders.
- medium `Onboarding/CompleteRequest`: The returned request has no reminder timer. With no start date, confirmBy is set to 2100, so one unanswered form waits and the manager is never chased; with a start date, nothing is sent before the check day either. (it says: "With no start date, keep waiting and chasing the manager.") Suggested: Add a periodic timeout that reminds the manager and returns to CompleteRequest, leaving the check-day deadline in place.
- medium `Onboarding/HandOver`: After a moved date, teams that already confirmed are skipped by the spawn and get no form. The new date is only written into teams.md, which no step sends or shows to anyone, so those teams are not told. (it says: "Confirmations already given stand, and those teams are told the new date") Suggested: Add a People Ops step after a move that tells the already confirmed teams the new date.
- medium `Onboarding/DecideLateTeams`: On readyMeanwhile the run goes straight to HandOver. The Head of People's form disappears and no step tells them the escalation is withdrawn. (it says: "withdraw the escalation, tell the Head of People") Suggested: Add a step on readyMeanwhile that has People Ops tell the Head of People that the escalation is withdrawn.
- medium `Onboarding/Teams`: A team that declines its form ends `turnedBack`, which Teams counts as `teamsLate` once the other two finish, even well before the check day. The Head of People is then told the team missed the five-working-day check, and the refusal itself is reported to nobody. (it says: "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People") Suggested: On a declined team form, ask that team again (or have People Ops chase it) until the check day, and escalate only then.
- medium `LateWork/HeadDecides`: Team confirmations are checked (`AllIn`) only after the Head's 1-hour form expires, and `moved` and `headCancelled` go straight to `ShareDecision`. If the third team confirms and the Head answers later in the same hour, the onboarding is moved or cancelled although all three had confirmed and the escalation should have been withdrawn. (it says: "If all three confirm before the Head of People decides, withdraw the escalation, tell the Head of People, and continue with the original date") Suggested: Check for all three confirmations before applying the Head's answer, and withdraw the escalation if they are in.
- medium `Onboarding/TellNewDate`: After a moved date, the late teams are not started until People Ops confirms that the already confirmed teams were told. The form has no deadline and declining it just reopens it, so while it is unanswered the missing team is not asked to work and the five-working-day check against the new date never runs. (it says: "The five-working-day check runs again against the new date and may escalate again") Suggested: Tell the confirmed teams beside `Teams` rather than before it, or bound `TellNewDate` by `confirmBy` and go on to `Teams`.
- medium `Onboarding/Teams`: A declined team form ends TeamWork as `turnedBack`, and `teamsLate` fires as soon as the other teams are done, even well before `confirmBy`. The new `LateTeams` route then asks the Head of People, who may cancel, and tells them that not all teams confirmed by the five-working-day check, which has not happened. (it says: "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People") Suggested: Have TeamWork reopen a turned-back form until `confirmBy`, as LateWork does with `notConfirmed`, so that only the check day ends a team without a confirmation.
- low `LateWork/StillOpen`: A late team learns that the Head cancelled or moved only when its open form expires, up to an hour later (two through `ChooseLaptop`). Meanwhile IT, Facilities or Payroll can still be asked to act and can answer, and `LateTeams` holds back the cancellation until they stop. Suggested: Once the decision is `cancel` or `move`, have `LateTeams` end the team children at once instead of waiting for each form to expire (the process's owner settled that a cancellation ends the onboarding at once).
- medium `TeamWork/ChooseLaptop, LateWork/ChooseLaptop`: After a day (an hour in LateWork) without a choice, the manager's form is closed and only IT is asked again. The manager can no longer answer unless IT reports out of stock once more, so a later choice of the other model cannot apply while IT waits. (it says: "Treat silence as 'wait': IT retries the chosen model each working day, and a later answer from the manager still applies.") Suggested: Keep the manager's choice open beside IT's retries, and apply it whenever it comes before IT confirms.
- medium `LateWork/HeadDecides`: When the last late team confirms, the Head of People's form stays open until its hour expires, and only then does AllIn look. A `cancel` or `move` given in that hour is applied although all three teams had already confirmed, and a due welcome email also waits. (it says: "If all three confirm before the Head of People decides, withdraw the escalation, tell the Head of People, and continue with the original date, sending the welcome email at once if it is already due.") Suggested: Check the three confirmations as soon as each arrives, or at least before applying the Head of People's answer, and withdraw when all are in.
- low `LateWork/ChooseLaptop`: In LateWork, `waiting` goes straight back to OrderLaptop with no wait, although the manager was told IT tries again the next working day. An IT answer of out of stock the same day asks the manager the same question again at once. (it says: "waiting means IT tries again the next working day") Suggested: Wait for the next working day before asking IT again, as TeamWork/AwaitRetry does, ending the wait if the escalation is over.
- low `TeamWork/OrderLaptop, PrepareDesk, RegisterContract`: The Head of People's comment on a move reaches confirmed teams through TellNewDate, but a team still to confirm is asked again with forms that do not show it. HandOver only writes it to teams.md, which no step sends or shows to the teams. Suggested: Pass `headNote` to TeamWork and show it in each team's form.

## Findings

- contested `D5:Onboarding/Prepare`: "Prepare" shares 0 cells inside and declares 2 outputs and 8 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells The writer's reason: the phase holds a loop of the source, whose steps belong together
- contested `D5:Onboarding/Cancellation`: "Cancellation" shares 1 cells inside and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells The writer's reason: the phase holds a loop of the source, whose steps belong together
- untested `cover:Onboarding/WhoMustKnow`: no generated path sends newDateToTell (a path made for it stops: CheckRequest sends incomplete, not complete): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Onboarding/TellNewDate (no generated path sends dateTold)
- untested `cover:Onboarding/WhatDecided`: no generated path sends moved, escalationWithdrawn (moved: a path made for it stops: WhoMustKnow sends newDateToTell, not nobodyToTell; escalationWithdrawn: a path made for it stops: WhatDecided sends moved, not escalationWithdrawn): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Onboarding/TellHead`: no generated path sends headTold (a path made for it stops: WhatDecided sends moved, not escalationWithdrawn): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Onboarding/DecideDate`: no generated path sends moved (a path made for it stops: CheckRequest sends complete, not incomplete): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Onboarding/DecideDateLate (no generated path sends reminded)
- untested `cover:Onboarding/Reach`: no generated path sends notComing (a path made for it stops: DecideDate sends reask, not moved): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/WhichTeam`: no generated path sends facilitiesWork, payrollWork (facilitiesWork: a path made for it stops: LateTeams: LateWork never sends WhichTeam:facilitiesWork; payrollWork: a path made for it stops: LateTeams: LateWork never sends WhichTeam:payrollWork): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/StillOpen`: no generated path sends stopped, nextDayCame, choiceOpen, laptopOpen, deskOpen, contractOpen, registrationOpen (stopped: a path made for it stops: LateTeams: LateWork never sends StillOpen:stopped; nextDayCame: a path made for it stops: LateTeams: LateWork never sends StillOpen:nextDayCame; choiceOpen, laptopOpen: a path made for it stops: WhoMustKnow sends newDateToTell, not nobodyToTell; deskOpen: a path made for it stops: LateTeams: LateWork never sends StillOpen:deskOpen; contractOpen: a path made for it stops: LateTeams: LateWork never sends StillOpen:contractOpen; registrationOpen: a path made for it stops: LateTeams: LateWork never sends StillOpen:registrationOpen): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/OrderLaptop`: no generated path sends outOfStock (a path made for it stops: WhoMustKnow sends newDateToTell, not nobodyToTell): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: LateWork/ChooseLaptop (no generated path sends otherPicked, waiting); LateWork/HeadDecides (no generated path sends moved)
- untested `cover:LateWork/PrepareDesk`: no generated path sends deskReady (a path made for it stops: LateTeams: LateWork never sends PrepareDesk:deskReady): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/AskContract`: no generated path sends contractGiven (a path made for it stops: LateTeams: LateWork never sends AskContract:contractGiven): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/RegisterContract`: no generated path sends registered, fileMissing (registered: a path made for it stops: LateTeams: LateWork never sends RegisterContract:registered; fileMissing: a path made for it stops: LateTeams: LateWork never sends RegisterContract:fileMissing): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/AllIn`: no generated path sends allIn, someMissing (allIn: a path made for it stops: LateTeams: LateWork never sends AllIn:allIn; someMissing: a path made for it stops: WhoMustKnow sends newDateToTell, not nobodyToTell): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/OrderLaptopLate`: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends OrderLaptopLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/ChooseLaptopLate`: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends ChooseLaptopLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/PrepareDeskLate`: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends PrepareDeskLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/AskContractLate`: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends AskContractLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/RegisterContractLate`: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends RegisterContractLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:LateWork/HeadDecidesLate`: no generated path sends timePassed (a path made for it stops: LateTeams: LateWork never sends HeadDecidesLate:timePassed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- unchecked `needed:LateWork`: var quartersWaited (WhichTeam, OrderLaptop, ChooseLaptop, ChooseLaptopLate → StillOpen, ChooseLaptop, ChooseLaptopLate): no path checks it where it is used
- unchecked `needed:LateWork`: var asking (OrderLaptop, ChooseLaptop, KeepModel, PrepareDesk, AskContract, KeepContract, RegisterContract, OrderLaptopLate, ChooseLaptopLate, PrepareDeskLate, AskContractLate, RegisterContractLate → StillOpen): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter laptop of TeamWork (Teams → TeamWork/WhichTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of TeamWork (Teams → TeamWork/WhichTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter laptop of LateWork (LateTeams → LateWork/WhichTeam): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of LateWork (LateTeams → LateWork/WhichTeam): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `ended-without-survey` | `endedWithoutSurvey` | the shortest route to the end `endedWithoutSurvey` |
| `complete-request-resubmitted` | `completed` | `CompleteRequest` sends `resubmitted` back to `CheckRequest` twice, the second round with the same answers |
| `complete-request-not-completed` | `completed` | `CompleteRequest` sends `notCompleted` back to `CompleteRequest` twice, the second round with the same answers |
| `decide-date-head-cancelled` | `cancelled` | `DecideDate` sends `headCancelled` back to `CloseCancelled` once |
| `write-email-not-written` | `completed` | `WriteEmail` sends `notWritten` back to `WriteEmail` twice, the second round with the same answers |
| `review-email-review-turned-down` | `completed` | `ReviewEmail` sends `reviewTurnedDown` back to `AwaitSendDay` once |
| `revise-email-revised` | `completed` | `ReviseEmail` sends `revised` back to `ComposeEmail` twice, the second round with the same answers |
| `send-email-not-sent` | `completed` | `SendEmail` sends `notSent` back to `SendEmail` twice, the second round with the same answers |
| `assign-buddy-buddy-assigned` | `completed` | `AssignBuddy` sends `buddyAssigned` back to `AwaitDayOne` once |
| `assign-buddy-not-assigned` | `completed` | `AssignBuddy` sends `notAssigned` back to `AssignBuddy` twice, the second round with the same answers |
| `reach-delayed` | `completed` | `Reach` sends `delayed` back to `DayOne` twice, the second round with the same answers |
| `reach-not-reported` | `completed` | `Reach` sends `notReported` back to `Reach` twice, the second round with the same answers |
| `remind-survey-answered` | `completed` | `RemindSurvey` sends `answered` back to `RatingLevel` once |
| `follow-up-missed` | `completed` | `FollowUp` sends `missed` back to `FollowUp` twice, the second round with the same answers |
| `follow-up-conversation-declined` | `completed` | `FollowUp` sends `conversationDeclined` back to `FollowUp` twice, the second round with the same answers |
| `follow-up-not-held` | `completed` | `FollowUp` sends `notHeld` back to `FollowUp` twice, the second round with the same answers |
| `review-email-late-not-reviewed` | `completed` | `ReviewEmailLate` sends `notReviewed` back to `AwaitSendDay` once |
| `complete-request-offer-withdrawn` | `cancelled` | `CompleteRequest` is cancelled: `offerWithdrawn` |
| `teams-offer-withdrawn` | `cancelled` | `Teams` is cancelled: `offerWithdrawn` (speculative) |
| `await-send-day-offer-withdrawn` | `cancelled` | `AwaitSendDay` is cancelled: `offerWithdrawn` |
| `answer-survey-survey-silent` | `completed` | `AnswerSurvey`'s deadline passes: `surveySilent` |
| `remind-survey-ended-without-survey` | `endedWithoutSurvey` | `RemindSurvey`'s deadline passes: `endedWithoutSurvey` |
| `answer-survey-remind-survey-both-late` | `endedWithoutSurvey` | the deadlines of `AnswerSurvey` and `RemindSurvey` both pass |
| `day-one-not-met` | `completed` | `DayOne` sends `notMet`, declined |
| `check-request-incomplete-sets` | `completed` | `CheckRequest` sets `confirmBy` where `vars.startDate == ""`, `sendAt` where `vars.startDate == ""` |
| `complete-request-resubmitted-sets` | `completed` | `CompleteRequest` sets `newHire` where `has(answer.newHire)`, `roleTitle` where `has(answer.roleTitle)`, `team` where `has(answer.team)`, `startDate` where `has(answer.startDate)` and 2 more |
| `decide-date-head-cancelled-sets-2` | `cancelled` | `DecideDate` sets `headNote` where not `has(answer.comment)` |
| `review-email-approved-sets` | `completed` | `ReviewEmail` sets `changeNotes` where `has(answer.comment)` |
| `day-one-not-met-sets` | `completed` | `DayOne` sets `buddyNote` where `has(answer.comment)` |
| `day-one-not-met-sets-2` | `completed` | `DayOne` sets `buddyNote` where not `has(answer.comment)` |
| `team-work-order-laptop-not-confirmed-twice` | `completed` | one TeamWork: `OrderLaptop` sends `notConfirmed` back to `OrderLaptop` twice, on the route of `completed` |
| `team-work-prepare-desk-not-confirmed-twice` | `completed` | one TeamWork: `PrepareDesk` sends `notConfirmed` back to `PrepareDesk` twice, on the route of `completed` |
| `team-work-ask-contract-not-confirmed-twice` | `completed` | one TeamWork: `AskContract` sends `notConfirmed` back to `AskContract` twice, on the route of `completed` |
| `team-work-register-contract-not-confirmed-twice` | `completed` | one TeamWork: `RegisterContract` sends `notConfirmed` back to `RegisterContract` twice, on the route of `completed` |
| `team-work-order-laptop-out-of-stock` | `completed` | one TeamWork: `OrderLaptop` sends `outOfStock`, on the route of `completed` |
| `team-work-choose-laptop-waiting` | `completed` | one TeamWork: `ChooseLaptop` sends `waiting`, on the route of `completed` |
| `team-work-choose-laptop-deadline-passed-late` | `completed` | one TeamWork: `ChooseLaptop`'s deadline passes, on the route of `completed` |
| `tell-new-date-not-told-yet-incomplete` | `cancelled` | `TellNewDate` sends `notToldYet` back to `TellNewDate` twice, the second round with the same answers; there `CheckRequest` sends `incomplete` |
| `request-submitted-arm-1-incomplete` | `cancelled` | `Request` sends `submitted` by the arm 1 of its condition: `!has(answer.startDate)`; there `CheckRequest` sends `incomplete` |
| `request-submitted-arm-2-incomplete` | `cancelled` | `Request` sends `submitted` by the arm 2 of its condition: `trim(answer.startDate) == ""`; there `CheckRequest` sends `incomplete` |
| `request-submitted-sets-2-incomplete` | `cancelled` | `Request` sets `newHire` where not `has(answer.newHire)`, `roleTitle` where not `has(answer.roleTitle)`, `team` where not `has(answer.team)`, `startDate` where not `has(answer.startDate)` and 3 more; there `CheckRequest` sends `incomplete` |
| `complete-request-resubmitted-arm-1-incomplete` | `cancelled` | `CompleteRequest` sends `resubmitted` by the arm 1 of its condition: `!has(answer.startDate)`; there `CheckRequest` sends `incomplete` |
| `complete-request-resubmitted-arm-2-incomplete` | `cancelled` | `CompleteRequest` sends `resubmitted` by the arm 2 of its condition: `trim(answer.startDate) == ""`; there `CheckRequest` sends `incomplete` |
| `complete-request-resubmitted-sets-2-incomplete` | `cancelled` | `CompleteRequest` sets `newHire` where not `has(answer.newHire)`, `roleTitle` where not `has(answer.roleTitle)`, `team` where not `has(answer.team)`, `startDate` where not `has(answer.startDate)` and 3 more; there `CheckRequest` sends `incomplete` |
| `revise-email-not-revised-reviewable-teams-to-tell` | `cancelled` | `ReviseEmail` sends `notRevised` back to `ReviseEmail` twice, the second round with the same answers; there `RoundsLeft` sends `reviewable`; there `TeamsInvolved` sends `teamsToTell` |
| `late-work-head-decides-head-cancelled-head-cancelled-teams-to-tell` | `cancelled` | one LateWork: `HeadDecides` sends `headCancelled`, on the route of `what-decided-moved`; there `WhatDecided` sends `headCancelled`; there `TeamsInvolved` sends `teamsToTell` |
| `as-given` | `completed` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `revise-email-not-revised-reviewable-teams-to-tell-asked-again` | `cancelled` | `ReviseEmail` sends `notRevised` back to `ReviseEmail` twice, the second round with the same answers; there `RoundsLeft` sends `reviewable`; there `TeamsInvolved` sends `teamsToTell`; asked again first (a needed answer left blank): `WriteEmail`, `ReviewEmail` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
revise-email-not-revised-reviewable-teams-to-tell-asked-again: REFUSED    revise-email-not-revised-reviewable-teams-to-tell-asked-again (refused: gone: surface deleted: an answer breaks the form's schema)
```

Notes:
- no writer of startAt before it is read
- no writer of newHire before it is read
- no writer of roleTitle before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of dateMoved before it is read
- no writer of teamsStarted before it is read
- no writer of buddy before it is read
- no writer of headDecision before it is read
- no writer of newStartDate before it is read
- no writer of changeRounds before it is read
- path tell-new-date-not-told-yet-once dropped: not realizable by the generated data (CheckRequest sends incomplete, not complete)
- path what-decided-moved dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path what-decided-moved-once dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path tell-head-head-told dropped: not realizable by the generated data (WhatDecided sends moved, not escalationWithdrawn)
- path tell-head-head-not-told dropped: not realizable by the generated data (WhatDecided sends moved, not escalationWithdrawn)
- path tell-head-head-not-told-once dropped: not realizable by the generated data (WhatDecided sends moved, not escalationWithdrawn)
- path decide-date-moved dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path decide-date-moved-once dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path decide-date-undecided dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path decide-date-undecided-once dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path revise-email-not-revised dropped: not realizable by the generated data (RoundsLeft sends reviewable, not roundsSpent)
- path revise-email-not-revised-once dropped: not realizable by the generated data (RoundsLeft sends reviewable, not roundsSpent)
- path reach-not-coming dropped: not realizable by the generated data (DecideDate sends reask, not moved)
- path tell-teams-teams-not-told dropped: not realizable by the generated data (TeamsInvolved sends cancelled, not teamsToTell)
- path tell-teams-teams-not-told-once dropped: not realizable by the generated data (TeamsInvolved sends cancelled, not teamsToTell)
- path decide-date-late-reminded dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path decide-date-late-reminded-once dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path check-request-incomplete-sets-2 dropped: not realizable by the generated data (Request sends reask, not submitted)
- path decide-date-moved-sets dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path decide-date-moved-sets-2 dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path reach-not-coming-sets dropped: not realizable by the generated data (DecideDate sends reask, not moved)
- path reach-not-coming-sets-2 dropped: not realizable by the generated data (DecideDate sends reask, not moved)
- path who-must-know-new-date-to-tell-teams-involved-teams-to-tell dropped: not realizable by the generated data (CheckRequest sends incomplete, not complete)
- path who-must-know-new-date-to-tell-teams-involved-cancelled dropped: not realizable by the generated data (CheckRequest sends incomplete, not complete)
- path team-work-choose-laptop-late-silent-twice dropped: not realizable by the generated data (Teams: TeamWork never sends ChooseLaptopLate:silent)
- path team-work-choose-laptop-late-silent-twice-elsewhere dropped: not realizable by the generated data (Teams: TeamWork never sends ChooseLaptopLate:silent)
- path team-work-order-laptop-not-ready-in-time dropped: not realizable by the generated data (Teams: TeamWork never sends OrderLaptop:notReadyInTime)
- path team-work-order-laptop-not-ready-in-time-elsewhere dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path team-work-order-laptop-late-late dropped: not realizable by the generated data (Teams: TeamWork never sends OrderLaptop:late (WhichTeam:itWork > OrderLaptop:outOfStock > ChooseLaptop:otherPicked > KeepModel:modelKept > OrderLaptop:outOfStock > ChooseLaptop:otherPicked > KeepModel:modelKept > OrderLaptop ends late))
- path team-work-order-laptop-late-late-elsewhere dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path team-work-prepare-desk-late-late dropped: not realizable by the generated data (Teams: TeamWork never sends PrepareDesk:late (WhichTeam:facilitiesWork > PrepareDesk ends late))
- path team-work-prepare-desk-late-late-elsewhere dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path team-work-ask-contract-late-late dropped: not realizable by the generated data (Teams: TeamWork never sends AskContract:late (WhichTeam:payrollWork > RegisterContract:fileMissing > AskContract:contractGiven > KeepContract:contractKept > RegisterContract:fileMissing > AskContract ends late))
- path team-work-ask-contract-late-late-elsewhere dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path team-work-register-contract-late-late dropped: not realizable by the generated data (Teams: TeamWork never sends RegisterContract:late (WhichTeam:payrollWork > RegisterContract:fileMissing > AskContract:contractGiven > KeepContract:contractKept > RegisterContract ends late))
- path team-work-register-contract-late-late-elsewhere dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-still-open-next-day-came-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends StillOpen:nextDayCame)
- path late-work-still-open-laptop-open-twice dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-still-open-desk-open-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends StillOpen:deskOpen)
- path late-work-still-open-registration-open-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends StillOpen:registrationOpen)
- path late-work-choose-laptop-waiting-twice dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-choose-laptop-waiting-twice dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-ask-contract-not-confirmed-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends AskContract:notConfirmed)
- path late-work-all-in-some-missing-twice dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-order-laptop-late-time-passed-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends OrderLaptopLate:timePassed)
- path late-work-choose-laptop-late-time-passed-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends ChooseLaptopLate:timePassed)
- path late-work-prepare-desk-late-time-passed-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends PrepareDeskLate:timePassed)
- path late-work-ask-contract-late-time-passed-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends AskContractLate:timePassed)
- path late-work-register-contract-late-time-passed-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends RegisterContractLate:timePassed)
- path late-work-head-decides-late-time-passed-twice dropped: not realizable by the generated data (LateTeams: LateWork never sends HeadDecidesLate:timePassed)
- path late-work-which-team-it-work dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-which-team-facilities-work dropped: not realizable by the generated data (LateTeams: LateWork never sends WhichTeam:facilitiesWork)
- path late-work-which-team-payroll-work dropped: not realizable by the generated data (LateTeams: LateWork never sends WhichTeam:payrollWork)
- path late-work-which-team-escalation-work dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-still-open-stopped dropped: not realizable by the generated data (LateTeams: LateWork never sends StillOpen:stopped)
- path late-work-still-open-next-day-came dropped: not realizable by the generated data (LateTeams: LateWork never sends StillOpen:nextDayCame)
- path late-work-still-open-choice-open dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-still-open-laptop-open dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-still-open-desk-open dropped: not realizable by the generated data (LateTeams: LateWork never sends StillOpen:deskOpen)
- path late-work-still-open-contract-open dropped: not realizable by the generated data (LateTeams: LateWork never sends StillOpen:contractOpen)
- path late-work-still-open-registration-open dropped: not realizable by the generated data (LateTeams: LateWork never sends StillOpen:registrationOpen)
- path late-work-order-laptop-ordered dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-order-laptop-out-of-stock dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-order-laptop-not-confirmed dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-order-laptop-deadline-passed-late dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-choose-laptop-other-picked dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-choose-laptop-waiting dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-choose-laptop-waiting dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-choose-laptop-deadline-passed-late dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-prepare-desk-desk-ready dropped: not realizable by the generated data (LateTeams: LateWork never sends PrepareDesk:deskReady)
- path late-work-prepare-desk-not-confirmed dropped: not realizable by the generated data (LateTeams: LateWork never sends PrepareDesk:notConfirmed)
- path late-work-prepare-desk-deadline-passed-late dropped: not realizable by the generated data (LateTeams: LateWork never sends PrepareDesk:deadlinePassed)
- path late-work-ask-contract-contract-given dropped: not realizable by the generated data (LateTeams: LateWork never sends AskContract:contractGiven)
- path late-work-ask-contract-not-confirmed dropped: not realizable by the generated data (LateTeams: LateWork never sends AskContract:notConfirmed)
- path late-work-ask-contract-deadline-passed-late dropped: not realizable by the generated data (LateTeams: LateWork never sends AskContract:deadlinePassed)
- path late-work-register-contract-registered dropped: not realizable by the generated data (LateTeams: LateWork never sends RegisterContract:registered)
- path late-work-register-contract-file-missing dropped: not realizable by the generated data (LateTeams: LateWork never sends RegisterContract:fileMissing)
- path late-work-register-contract-not-confirmed dropped: not realizable by the generated data (LateTeams: LateWork never sends RegisterContract:notConfirmed)
- path late-work-register-contract-deadline-passed-late dropped: not realizable by the generated data (LateTeams: LateWork never sends RegisterContract:deadlinePassed)
- path late-work-head-decides-moved dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-head-decides-head-cancelled dropped: not realizable by the generated data (WhatDecided sends headCancelled, not moved)
- path late-work-head-decides-undecided dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-head-decides-deadline-passed-late dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-all-in-all-in dropped: not realizable by the generated data (LateTeams: LateWork never sends AllIn:allIn)
- path late-work-all-in-some-missing dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path late-work-order-laptop-late-time-passed dropped: not realizable by the generated data (LateTeams: LateWork never sends OrderLaptopLate:timePassed)
- path late-work-choose-laptop-late-time-passed dropped: not realizable by the generated data (LateTeams: LateWork never sends ChooseLaptopLate:timePassed)
- path late-work-prepare-desk-late-time-passed dropped: not realizable by the generated data (LateTeams: LateWork never sends PrepareDeskLate:timePassed)
- path late-work-ask-contract-late-time-passed dropped: not realizable by the generated data (LateTeams: LateWork never sends AskContractLate:timePassed)
- path late-work-register-contract-late-time-passed dropped: not realizable by the generated data (LateTeams: LateWork never sends RegisterContractLate:timePassed)
- path late-work-head-decides-late-time-passed dropped: not realizable by the generated data (LateTeams: LateWork never sends HeadDecidesLate:timePassed)
- path what-decided-moved-none dropped: not realizable by the generated data (Teams: TeamWork has no end outside the join)
- path what-decided-moved-once-none dropped: not realizable by the generated data (Teams: TeamWork has no end outside the join)
- path what-decided-head-cancelled-none dropped: not realizable by the generated data (Teams: TeamWork has no end outside the join)
- path tell-head-head-told-none dropped: not realizable by the generated data (Teams: TeamWork has no end outside the join)
- path tell-head-head-not-told-none dropped: not realizable by the generated data (Teams: TeamWork has no end outside the join)
- path tell-head-head-not-told-once-none dropped: not realizable by the generated data (Teams: TeamWork has no end outside the join)
- path what-decided-moved-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path team-work-order-laptop-not-ready-in-time-elsewhere-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path team-work-order-laptop-late-late-elsewhere-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path team-work-prepare-desk-late-late-elsewhere-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path team-work-ask-contract-late-late-elsewhere-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path team-work-register-contract-late-late-elsewhere-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-still-open-laptop-open-twice-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-choose-laptop-waiting-twice-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-choose-laptop-waiting-twice-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-all-in-some-missing-twice-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-which-team-it-work-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-which-team-escalation-work-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-still-open-choice-open-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-still-open-laptop-open-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-order-laptop-ordered-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-order-laptop-out-of-stock-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-order-laptop-not-confirmed-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-order-laptop-deadline-passed-late-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-choose-laptop-other-picked-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-choose-laptop-waiting-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-choose-laptop-waiting-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-choose-laptop-deadline-passed-late-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-head-decides-moved-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-head-decides-undecided-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-head-decides-deadline-passed-late-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path late-work-all-in-some-missing-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path tell-head-head-told-later dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path tell-head-head-told-later-2 dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)
- path what-decided-moved-order-laptop dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path what-decided-moved-once-order-laptop dropped: not realizable by the generated data (WhoMustKnow sends newDateToTell, not nobodyToTell)
- path what-decided-moved-order-laptop-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)
- path what-decided-moved-once-order-laptop-new-date-to-tell dropped: not realizable by the generated data (TeamsInvolved sends teamsToTell, not cancelled)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | A manager submits a complete request only four working days before the start date, so the five-day check has already passed. Does the work start anyway, or does the case go to the Head of People first? | Do both at once: the three teams start work immediately and the case goes to the Head of People straight away, who moves the start date or cancels. This protects the start date while still honouring the five-working-day rule. | assume | Teams ends teamsLate at once and Escalate.LateTeams (LateWork) opens the work of all three teams beside HeadDecides. |
| `i2` | People Ops returns a request because the laptop choice is missing, and the manager does not complete it. How long does it wait, and what then? | Wait for the manager, with reminders, returning the request as often as needed. If a start date is known and the request is still incomplete five working days before it, escalate to the Head of People to move the date or cancel. With no start date, keep waiting and chasing the manager. | assume | CheckRequest, CompleteRequest (asked again when turned down) and its deadline confirmBy, then DecideDate; without a start date the deadline is far off. |
| `i3` | The laptop is out of stock and IT asks the manager to pick the other model or wait, but the manager does not answer. What does IT do? | Treat silence as 'wait': IT retries the chosen model each working day, and a later answer from the manager still applies. If IT has not confirmed five working days before the start date, the normal escalation applies. | assume | TeamWork: ChooseLaptop.silent leads back to OrderLaptop, whose deadline confirmBy ends late; LateWork goes on in the same way. |
| `i4` | IT is late, and the Head of People moves the start date by two weeks. Facilities and Payroll had already confirmed. Do they confirm again, and what if IT is still late five working days before the new date? | Confirmations already given stand, and those teams are told the new date; only the missing confirmation is awaited. The five-working-day check runs again against the new date and may escalate again, with no fixed limit, since the Head of People can cancel at any escalation. | assume | Teams and LateTeams skip confirmed teams; TellNewDate tells all three the new date; CheckRequest sets confirmBy anew. |
| `i5` | A case is escalated and the Head of People has not answered when the late team finally confirms. Does the onboarding go on, or must the Head of People still decide? | If all three confirm before the Head of People decides, withdraw the escalation, tell the Head of People, and continue with the original date, sending the welcome email at once if it is already due. Otherwise wait for the decision and remind the Head of People. The escalation exists only to deal with missing readiness. | assume | LateWork: AllIn.allIn withdraws the escalation at a look every quarter of an hour, and HeadDecides is asked again until then; an answer given between two looks stands (see departures); TellHead; AwaitSendDay passes at once when due. |
| `i6` | The manager asks for changes to the welcome email a second time. Does People Ops make those changes before sending, and does the manager see it again? | Yes. Both rounds of changes are made. After the second, People Ops sends the email without a third review and tells the manager: 'at most two rounds; after that People Ops sends it as it stands and tells the manager'. | fact | ReviewEmail.changesAsked, ReviseEmail, RoundsLeft.roundsSpent and SendEmail. |
| `i7` | The welcome email is with the manager for review, and three working days before the start date they have not answered. Is it sent or held? | Send it on the due day as it stands and tell the manager, because the text fixes the send date ('goes out three working days before the start date'). If the confirmations only arrive later, send it as soon as it can be written. | assume | The deadline sendAt of ReviewEmail, then SendEmail. |
| `i8` | The offer is withdrawn, or the Head of People cancels, after the laptop is ordered, the accounts created and the contract registered. Does the process end at once, or only after the teams have undone their work? | This is practice, not text. People Ops records the cancellation and tells all three teams to stop and reverse what they did: cancel or return the laptop, disable the accounts, release the badge and desk, and void the payroll registration. The onboarding ends as cancelled at once; each team owns its own clean-up and the process does not wait for it. | fact | RecordWithdrawal, CloseCancelled and TellTeams; no step waits for the clean-up. |
| `i9` | The new hire does not turn up on day one. What happens to the onboarding? | The buddy tells People Ops, who, with the manager, first try to reach the new hire. If the new hire is only delayed, day one takes place when they arrive. If they cannot be reached or will not come as planned, the case goes to the Head of People to move the start date or cancel. | assume | DayOne.notMet, Reach, DecideDate. |
| `i10` | The first week ends and the new hire does not answer the survey. Does the onboarding stay open? | People Ops sends a reminder. If there is still no answer five working days later, the onboarding closes as 'ended without survey', not as complete, because the text makes the survey a condition of completion. | assume | AnswerSurvey.surveySilent and surveyDeclined, RemindSurvey and the end endedWithoutSurvey. |
| `i11` | The new hire rates the week 2, but declines the follow-up conversation or misses it. Can the onboarding still end? | Yes. A missed conversation is rebooked once. If the new hire declines, or misses it again, People Ops records that and closes the onboarding as complete, noting the follow-up as declined or not held, since a new hire cannot be forced to attend. | assume | Superseded by the later answer on followUpMisses, which keeps the onboarding open until the conversation is held: FollowUp.missed and FollowUp.conversationDeclined both lead back to FollowUp. |
| `loop-exhausted:Onboarding.loops.followUpMisses.exhausted` | after 1 rounds of FollowUp:missed, the model sends missedAgain to Close; the source does not say: is that right? | No, a second missed conversation must not close the onboarding. The text says "the onboarding is complete when the survey is in and, if needed, the follow-up is held." A rating of 2 or below therefore stays open until the conversation actually happens, and People Ops keeps rebooking it. The text sets no limit on rebookings, so do not add one that ends in Close. | fact | FollowUp: only held leads to Close; every other answer leads back to FollowUp, with no bound (the loop followUpMisses is gone). |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- IT tries again after one day, not after one working day; over a weekend the form simply waits for IT, and the five-day check can be noticed up to a day late.: A wait counts days, not working days. (source: "waiting means IT tries again the next working day")
- The forms of buddy, manager and new hire go to the role; the message names the person where one is known.: The model addresses roles, not particular people. (source: "the buddy (named by the manager in the request) meets the new hire")
- An incomplete request stays open with the manager as the standing reminder; no separate reminders are sent.: A form has one deadline, and here it is the five-day check. (source: "People Ops returns the request with a note saying what is missing, and the manager completes it")
- The late teams' forms close within a quarter of an hour of the decision of the Head of People, not at once; until then the cancellation waits. Every answer a late team gives is followed by the same look, so none of them holds it longer.: A spawn is left only when all its children have ended, and a child learns of its sibling's decision only when a step looks at the shared data. (source: "If any of the three teams has not confirmed five working days before the start date")
- An answer of the Head of People stands even when the last late team confirmed in the quarter of an hour before it: the escalation is withdrawn only at the next look at the confirmations.: The open form cannot see a confirmation as it comes in, and dropping an explicit decision because of one made the outcome hang on which of two people answered first by moments. The form shows the confirmations as they were when it opened, and opens anew every quarter of an hour. (source: "People Ops escalates to the Head of People")

## Assumptions and ambiguities

- People Ops records the withdrawal of an offer.: The source does not say who does; People Ops owns the process. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- Working days are Monday to Friday, without public holidays, and a day begins at midnight UTC.: The source names no calendar. (source: "five working days before the start date")
- The first week ends four days after the buddy met the new hire.: A Monday start then ends on Friday, and a delayed arrival still has a whole week. (source: "At the end of the week")
- The survey reminder goes out after one day.: The owner gave the time after the reminder, not before it. (source: "the new hire answers a short survey (1–5 rating and a comment)")
- A form that is turned down before day one is asked again, the first request included, which comes back as one with everything missing; a review of the email turned down counts as silent. A new hire who turns the survey down after the reminder gives none.: Only a withdrawn offer or the Head of People cancels an onboarding that has begun. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- After a moved start date the welcome email is written and reviewed again.: The process continues with the new date, and the email names it. (source: "the process continues with the new date")
- A new hire who turns the follow-up down is asked again, as one who missed it: the onboarding stays open.: The owner's later answer keeps it open until the conversation actually happens; it takes the place of the earlier one, which closed the onboarding on a refusal. (source: "if needed, the follow-up is held")
- IT may say that its part will not be ready before the check day; it then counts as late on that day, not before, and is asked again beside the escalation.: IT may know from the stock that no laptop comes in time; only the check day makes a team late. (source: "If the chosen laptop is out of stock")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 5333 lines of JSON; 3 process(es), 69 leaves (0 agent), 81 states with composites;
- library: 60 generated files, 25859 lines; 50 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_manager as manager
  actor role_people_ops as people-ops
  participant Shared as Run's shared data
  participant TeamWork as TeamWork
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head-of-people
  participant LateWork as LateWork
  actor role_buddy as buddy
  actor role_new_hire as new-hire
  Onboarding->>role_manager: Request: asks request
  role_manager-->>Onboarding: answers request
  Onboarding->>role_people_ops: Request: asks withdrawRequest
  role_people_ops-->>Onboarding: answers withdrawRequest
  Note over Onboarding: Completeness
  Onboarding->>role_manager: CompleteRequest: asks completeRequest
  role_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: CompleteRequest —resubmitted→ CheckRequest
  Note over Onboarding: Prepare
  Onboarding->>role_people_ops: TellNewDate: asks tellNewDate
  role_people_ops-->>Onboarding: answers tellNewDate
  Onboarding->>role_people_ops: TellNewDate: asks withdrawTellNewDate
  role_people_ops-->>Onboarding: answers withdrawTellNewDate
  Shared-->>Onboarding: TellNewDate reads confirmed/*.md
  Shared-->>Onboarding: TellNewDate reads late/*/confirmed.md
  Shared-->>Onboarding: HandOver reads confirmed/*.md
  Shared-->>Onboarding: HandOver reads late/*/confirmed.md
  Onboarding->>role_people_ops: Teams: asks withdrawTeams
  role_people_ops-->>Onboarding: answers withdrawTeams
  Shared-->>Onboarding: Teams reads confirmed/*.md
  Shared-->>Onboarding: Teams reads handback/*/contract.md
  Shared-->>Onboarding: Teams reads handback/*/laptop.md
  Shared-->>Onboarding: Teams reads late/*/confirmed.md
  Shared-->>Onboarding: Teams reads late/*/contract.md
  Shared-->>Onboarding: Teams reads late/*/laptop.md
  loop each item of constants.teams
    Onboarding->>+TeamWork: Teams spawns TeamWork (unit, newHire, roleTitle, team, startDate, confirmBy, laptop, contractFile)
      Note over TeamWork: LaptopAndAccounts
      TeamWork->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamWork: answers orderLaptop
      TeamWork->>role_manager: ChooseLaptop: asks chooseLaptop
      role_manager-->>TeamWork: answers chooseLaptop
      TeamWork->>Shared: KeepModel writes handback/*/laptop.md
      Note over TeamWork: again: KeepModel —modelKept→ OrderLaptop
      Note over TeamWork: again: AwaitRetry —nextDay→ OrderLaptop
      Note over TeamWork: again: ChooseLaptopLate —silent→ OrderLaptop
      TeamWork->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamWork: answers prepareDesk
      TeamWork->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamWork: answers registerContract
      TeamWork->>Shared: Confirm writes confirmed/*.md
      TeamWork->>role_people_ops: AskContract: asks askContract
      role_people_ops-->>TeamWork: answers askContract
      TeamWork->>Shared: KeepContract writes handback/*/contract.md
      Note over TeamWork: again: PrepareDesk —deskReady→ Confirm
      Note over TeamWork: again: RegisterContract —registered→ Confirm
      Note over TeamWork: again: KeepContract —contractKept→ RegisterContract
    TeamWork-->>-Onboarding: late | confirmed (Teams joins)
  end
  Note over Onboarding: again: TellNewDate —dateTold→ HandOver
  Onboarding->>role_head_of_people: DecideDate: asks decideDate
  role_head_of_people-->>Onboarding: answers decideDate
  Onboarding->>role_people_ops: DecideDate: asks withdrawDecideDate
  role_people_ops-->>Onboarding: answers withdrawDecideDate
  Note over Onboarding: Cancellation
  Shared-->>Onboarding: CloseCancelled reads confirmed/*.md
  Shared-->>Onboarding: CloseCancelled reads late/*/confirmed.md
  Onboarding->>role_people_ops: TellTeams: asks tellTeams
  role_people_ops-->>Onboarding: answers tellTeams
  Note over Onboarding: WelcomeEmail
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Onboarding->>role_people_ops: WriteEmail: asks withdrawWriteEmail
  role_people_ops-->>Onboarding: answers withdrawWriteEmail
  Shared-->>Onboarding: ComposeEmail reads confirmed/facilities.md
  Shared-->>Onboarding: ComposeEmail reads late/facilities/confirmed.md
  Onboarding->>role_manager: ReviewEmail: asks reviewEmail
  role_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Onboarding->>role_people_ops: ReviseEmail: asks reviseEmail
  role_people_ops-->>Onboarding: answers reviseEmail
  Onboarding->>role_people_ops: ReviseEmail: asks withdrawReviseEmail
  role_people_ops-->>Onboarding: answers withdrawReviseEmail
  Note over Onboarding: again: ReviseEmail —revised→ ComposeEmail
  Note over Onboarding: Escalate
  Onboarding->>role_people_ops: LateTeams: asks withdrawLateTeams
  role_people_ops-->>Onboarding: answers withdrawLateTeams
  Shared-->>Onboarding: LateTeams reads confirmed/*.md
  Shared-->>Onboarding: LateTeams reads handback/*/contract.md
  Shared-->>Onboarding: LateTeams reads handback/*/laptop.md
  Shared-->>Onboarding: LateTeams reads late/*/confirmed.md
  Shared-->>Onboarding: LateTeams reads late/*/contract.md
  Shared-->>Onboarding: LateTeams reads late/*/laptop.md
  loop each item of constants.lateWork
    Onboarding->>+LateWork: LateTeams spawns LateWork (unit, newHire, roleTitle, team, startDate, laptop, contractFile)
      LateWork->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>LateWork: answers orderLaptop
      LateWork->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>LateWork: answers prepareDesk
      LateWork->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>LateWork: answers registerContract
      Note over LateWork: Escalation
      LateWork->>role_head_of_people: HeadDecides: asks headDecides
      role_head_of_people-->>LateWork: answers headDecides
      Shared-->>LateWork: HeadDecides reads confirmed/*.md
      Shared-->>LateWork: HeadDecides reads late/*/confirmed.md
      LateWork->>Shared: ShareDecision writes */decision.md
      LateWork->>Shared: ShareDecision writes */date.md
      LateWork->>Shared: ShareDecision writes */note.md
      Shared-->>LateWork: AllIn reads confirmed/facilities.md
      Shared-->>LateWork: AllIn reads confirmed/it.md
      Shared-->>LateWork: AllIn reads confirmed/payroll.md
      Shared-->>LateWork: AllIn reads late/facilities/confirmed.md
      Shared-->>LateWork: AllIn reads late/it/confirmed.md
      Shared-->>LateWork: AllIn reads late/payroll/confirmed.md
      Note over LateWork: again: HeadDecides —headCancelled→ ShareDecision
      Note over LateWork: again: AllIn —someMissing→ HeadDecides
      Note over LateWork: again: HeadDecidesLate —timePassed→ AllIn
      LateWork->>Shared: Confirm writes late/*/confirmed.md
      Shared-->>LateWork: StillOpen reads escalation/decision.md
      LateWork->>Shared: ShareWithdrawal writes */decision.md
      LateWork->>role_manager: ChooseLaptop: asks chooseLaptop
      role_manager-->>LateWork: answers chooseLaptop
      LateWork->>role_people_ops: AskContract: asks askContract
      role_people_ops-->>LateWork: answers askContract
      LateWork->>Shared: KeepModel writes late/*/laptop.md
      LateWork->>Shared: KeepContract writes late/*/contract.md
      Note over LateWork: again: OrderLaptop —notConfirmed→ StillOpen
      Note over LateWork: again: PrepareDesk —deskReady→ Confirm
      Note over LateWork: again: PrepareDesk —notConfirmed→ StillOpen
      Note over LateWork: again: RegisterContract —registered→ Confirm
      Note over LateWork: again: RegisterContract —fileMissing→ StillOpen
      Note over LateWork: again: RegisterContract —notConfirmed→ StillOpen
      Note over LateWork: again: StillOpen —nextDayCame→ OrderLaptop
      Note over LateWork: again: StillOpen —laptopOpen→ OrderLaptop
      Note over LateWork: again: StillOpen —deskOpen→ PrepareDesk
      Note over LateWork: again: StillOpen —registrationOpen→ RegisterContract
      Note over LateWork: again: OrderLaptopLate —timePassed→ StillOpen
      Note over LateWork: again: PrepareDeskLate —timePassed→ StillOpen
      Note over LateWork: again: RegisterContractLate —timePassed→ StillOpen
      Note over LateWork: again: ChooseLaptop —waiting→ StillOpen
      Note over LateWork: again: AskContract —notConfirmed→ StillOpen
      Note over LateWork: again: KeepModel —modelKept→ StillOpen
      Note over LateWork: again: ChooseLaptopLate —timePassed→ StillOpen
      Note over LateWork: again: KeepContract —contractKept→ StillOpen
      Note over LateWork: again: AskContractLate —timePassed→ StillOpen
    LateWork-->>-Onboarding: stopped | confirmed | decided | withdrawn (LateTeams joins)
  end
  Shared-->>Onboarding: RecordDecision reads confirmed/*.md
  Shared-->>Onboarding: RecordDecision reads escalation/date.md
  Shared-->>Onboarding: RecordDecision reads escalation/decision.md
  Shared-->>Onboarding: RecordDecision reads escalation/note.md
  Shared-->>Onboarding: RecordDecision reads late/*/confirmed.md
  Onboarding->>role_people_ops: TellHead: asks tellHead
  role_people_ops-->>Onboarding: answers tellHead
  Onboarding->>role_people_ops: TellHead: asks withdrawTellHead
  role_people_ops-->>Onboarding: answers withdrawTellHead
  Onboarding->>role_people_ops: AwaitSendDay: asks withdrawAwaitSendDay
  role_people_ops-->>Onboarding: answers withdrawAwaitSendDay
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: SendEmail: asks withdrawSendEmail
  role_people_ops-->>Onboarding: answers withdrawSendEmail
  Note over Onboarding: Buddy
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_people_ops: AssignBuddy: asks withdrawAssignBuddy
  role_people_ops-->>Onboarding: answers withdrawAssignBuddy
  Onboarding->>role_people_ops: AwaitDayOne: asks withdrawAwaitDayOne
  role_people_ops-->>Onboarding: answers withdrawAwaitDayOne
  Onboarding->>role_buddy: DayOne: asks dayOne
  role_buddy-->>Onboarding: answers dayOne
  Onboarding->>role_people_ops: Reach: asks reach (or manager)
  role_people_ops-->>Onboarding: answers reach
  Note over Onboarding: Survey
  Onboarding->>role_new_hire: AnswerSurvey: asks answerSurvey
  role_new_hire-->>Onboarding: answers answerSurvey
  Onboarding->>role_new_hire: RemindSurvey: asks remindSurvey
  role_new_hire-->>Onboarding: answers remindSurvey
  Note over Onboarding: again: AnswerSurvey —surveySilent→ RemindSurvey
  Note over Onboarding: again: RemindSurvey —answered→ RatingLevel
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: Request —notRequested→ Completeness
  Note over Onboarding: again: Completeness —offerWithdrawn→ RecordWithdrawal
  Note over Onboarding: again: Prepare —offerWithdrawn→ RecordWithdrawal
  Note over Onboarding: again: DecideDate —moved→ Completeness
  Note over Onboarding: again: DecideDate —headCancelled→ Cancellation
  Note over Onboarding: again: DecideDate —offerWithdrawn→ RecordWithdrawal
  Note over Onboarding: again: WelcomeEmail —offerWithdrawn→ RecordWithdrawal
  Note over Onboarding: again: WelcomeEmail —approved→ AwaitSendDay
  Note over Onboarding: again: WelcomeEmail —reviewTurnedDown→ AwaitSendDay
  Note over Onboarding: again: WelcomeEmail —notReviewed→ AwaitSendDay
  Note over Onboarding: again: Escalate —offerWithdrawn→ RecordWithdrawal
  Note over Onboarding: again: Escalate —moved→ Completeness
  Note over Onboarding: again: Escalate —headCancelled→ Cancellation
  Note over Onboarding: again: Escalate —headTold→ WelcomeEmail
  Note over Onboarding: again: DecideDateLate —reminded→ DecideDate
  Note over Onboarding: again: AwaitSendDay —offerWithdrawn→ RecordWithdrawal
  Note over Onboarding: again: SendEmail —offerWithdrawn→ RecordWithdrawal
  Note over Onboarding: again: Buddy —buddyAssigned→ AwaitDayOne
  Note over Onboarding: again: Buddy —offerWithdrawn→ RecordWithdrawal
  Note over Onboarding: again: AwaitDayOne —offerWithdrawn→ RecordWithdrawal
  Note over Onboarding: again: Reach —delayed→ DayOne
  Note over Onboarding: again: Reach —notComing→ DecideDate
  Note over Onboarding: again: FollowUp —held→ Close
```

