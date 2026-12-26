# MAPPING

Source: `source.md`, "New hire onboarding" (People Operations). Three processes: `Onboarding` (the root: what comes before day one as two children, then the first week), `Preboarding` (one of the two: the arrival, with its request, preparation, welcome email and wait until the start date, or the watch on the offer) and `Preparation` (one of four parallel tracks: IT, Facilities, Payroll, the watch on the start date).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Use this checklist for every new employee from the signed offer to the end of their first week" | `Onboarding`, start parameter `offer` | one run per new hire, started on the signed offer |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | `Onboarding/Preboard`, children `Preboarding`; `Route` picks the track (engine), `WatchOffer` | two children at once, `arrival` and `offer`; the watch is a person's form, asked again when declined |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `Preboarding/Request` | a person's step; `buddy` is its optional field ("named by the manager in the request") |
| "If any of these is missing, People Ops returns the request with a note saying what is missing" | `Preboarding/CheckRequest` | a decision on the five fields, made for People Ops; the note is the reason shown on the form |
| "Three things then happen in parallel, each owned by a different team" | `Preboarding/Prepare`, children `Preparation` | a parallel group, joined on the three teams; `Route` picks the track (engine) |
| "IT orders the laptop" | `Preparation/OrderLaptop` (in `ItSetup`) | a person's step |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `Preparation/ChooseModel` | a person's choice |
| "waiting means IT tries again the next working day" | `Preparation/PlanRetry`, `AwaitStock` | code (the date), a wait |
| "creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop" | `Preparation/ConfirmSetup` | a person's step, one checkbox per account |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `Preparation/PrepareDesk` | a person's step |
| "Payroll needs the signed contract file; if it is not attached, Payroll asks People Ops for it" | `Preparation/ContractAttached`, `AskContract` (in `Payroll`) | a decision on `contractFile`, a person's step |
| "Payroll registers the contract" | `Preparation/RegisterContract` | a person's step |
| (engine) a child hands its result back through shared data | `Preparation/Publish` | code |
| "If any of the three teams has not confirmed five working days before the start date" | `Preparation/PlanDeadline`, `AwaitDeadline` (in `Watch`) | code (the date), a wait beside the teams |
| "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `Preparation/HeadDecision` | a person's choice, naming the teams still to confirm |
| (engine) the dates of the email, day one and the end of the week, from the date in force | `Preboarding/PlanDates` | code |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `Preboarding/GatherFacts`, `WriteWelcome` (in `Welcome`) | a person's step (what only People Ops knows), agent work, checked, bounded |
| "The manager reviews it and either approves it or asks for changes" | `Preboarding/ReviewWelcome` | a person's approval with a comment |
| "at most two rounds; after that People Ops sends it as it stands" | `Preboarding/RoundsLeft` | a decision on `rounds` |
| "The welcome email goes out three working days before the start date" | `Preboarding/AwaitSendDay`, `SendWelcome` | a wait, a person's step (People Ops sends it from its own mail and records it) |
| "and tells the manager" | `Preboarding/TellManager` | a person's step |
| "On day one" | `Preboarding/AwaitDayOne` | a wait; hands `handover.json` to the first week |
| "First week" | `Onboarding/FirstWeek` | a composite: its states share `rating` and `surveyComment` and write `status` |
| "If no buddy was named, People Ops assigns one from the team" | `Onboarding/BuddyNamed`, `AssignBuddy` (in `FirstWeek`) | a decision on `buddy`, a person's step |
| "the buddy (named by the manager in the request) meets the new hire" | `Onboarding/MeetNewHire` (in `FirstWeek`) | a person's step |
| "At the end of the week" | `Onboarding/AwaitWeekEnd` (in `FirstWeek`) | a wait |
| "the new hire answers a short survey (1–5 rating and a comment)" | `Onboarding/Survey` (in `FirstWeek`) | a person's step |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `Onboarding/FollowUp` (in `FirstWeek`) | a person's step, opened by `lowRating` |
| (engine) every cancellation ends in one place, `status` naming the cause | `Onboarding/Cancel` | code |
| (engine) an email that never passes its check fails the child | `Preboarding/WriterFailed` | code |

## Moved, left out

| sentence | where and why |
| --- | --- |
| "Owner: People Operations" | the Cast: `People Ops` |
| "If no buddy was named, People Ops assigns one from the team" stands after the meeting | before it: `BuddyNamed` runs first, the meeting needs a buddy |
| "People Ops returns the request" | `CheckRequest` does it by rule: whether a field is empty needs no person |
| "People Ops escalates" | the clock sends it (`escalated`), the form to the Head of People speaks for People Ops |
| what a cancellation undoes (the laptop, the accounts, the contract) | out of scope: the source says nothing of it |
| what follows the completed onboarding | out of scope: the source ends with the first week |

## Required contents of the welcome email

| item | what carries it to the writer |
| --- | --- |
| start time | `GatherFacts` `startTime`, line `Start time:` |
| desk number | `PrepareDesk`, `tracks/facilities.json`, `Prepare` `deskNumber`, line `Desk:` |
| who to ask for at reception | `GatherFacts` `receptionContact`, line `Ask for at reception:` |
| first-week schedule | `GatherFacts` `schedule`, heading `First week` |

## Done when

| kind | checking rule |
| --- | --- |
| the request is complete | `CheckRequest` `complete`: five fields given, the date a date |
| IT has confirmed | `ConfirmSetup` `itConfirmed`: three accounts ticked, an asset tag |
| Facilities has confirmed | `PrepareDesk` `deskConfirmed`: badge and desk ticked, a desk number |
| Payroll has confirmed | `RegisterContract` `registered`, reached only with a contract file |
| "When all three have confirmed" | `Prepare` `confirmed`: no team's child still running |
| the email may be reviewed | `WriteWelcome` `written`: the file and both stated values are there, name, three lines, heading; a rework differs from the reviewed version |
| "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `Survey` `completed` above 2; `FollowUp` `completed` at 2 or below, once `held` is ticked |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "People Ops returns the request with a note … and the manager completes it" | `CheckRequest` `returned` to `Request`, pre-filled (loop, unbounded: the manager may decline) |
| the laptop is out of stock, the manager waits | `ChooseModel` `wait`, `PlanRetry` `planned`, `AwaitStock` `nextWorkingDay`, `OrderLaptop` (loop, bounded only by the escalation) |
| the laptop is out of stock, the other model | `ChooseModel` `otherModel` to `OrderLaptop`; that one out of stock too asks again |
| the manager declines to choose a model | `wait`: the choice they made stands |
| a team, or People Ops asked for the contract, declines its form | `notYet`, the same form again: they have not confirmed, and the source's answer to that is the escalation |
| no team late by the deadline | `Prepare` `confirmed` ends the watch |
| the Head of People moves the date | `HeadDecision` `moved` to `PlanDeadline`: the teams keep working, the watch goes on with the new date (loop, unbounded: the Head of People may cancel) |
| the Head of People cancels, or declines | `headCancelled`, `Cancel`, end `cancelled`, `status` `cancelledByHead` |
| the last team confirms while the Head of People still decides | `confirmed`: the question has lost its reason and is withdrawn |
| the manager asks for changes | `changesAsked` to `WriteWelcome`, then `forReview` after the first request; after the second the reworked email goes out as it stands (`asItStands`) |
| the manager declines to review | `asItStands`: the email can do without the approval |
| "after that People Ops … tells the manager" | `sentAsItStands` to `TellManager`; `notTold` goes on without |
| the email misses its check, or was not written | `revise` to `WriteWelcome`; `checkFailed` on the third, `WriterFailed` `failed` |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | `WatchOffer` `withdrawn`, `Preboard` `withdrawn`, `Cancel`, end `cancelled`, `status` `offerWithdrawn`; once `dayOne` is reached the watch is over |
| People Ops declines the withdrawal form | `offerStands`, the same form again in its own child: the arrival goes on untouched (loop, ended by day one) |
| the manager declines the request, People Ops the facts or the sending | `stepDeclined`, end `cancelled`, `status` `stepDeclined`: the source's only end before day one |
| the buddy declines | `buddyDeclined` to `AssignBuddy`: a new hire without a buddy is the source's own case |
| a first-week form is declined by People Ops or the new hire | end `incomplete` (new: the source's cancellation stops at day one), `status` `noBuddy`, `surveyDeclined`, `followUpDeclined` |
| success | end `completed` |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "The welcome email goes out three working days before the start date" and "When all three have confirmed, People Ops writes the welcome email" | an email finished after that day goes out as soon as it is ready: `AwaitSendDay` is then due at once |
| "either approves it or asks for changes" and "at most two rounds; after that … as it stands" | two requests, both worked in; the second rework is not reviewed again |

## Outside resources

| resource | carried by |
| --- | --- |
| the signed offer | parameter `offer`, a reference shown on the forms |
| the signed contract file | parameter `contractFile`, a reference; no state opens it |
| the laptop order, the account systems, the payroll system, the mail | the team acts there and records the result in its form; no fake |

## Cast

| role | states | sends |
| --- | --- | --- |
| People Ops (starts the run, with the signed offer) | `WatchOffer`, `AskContract`, `GatherFacts`, `SendWelcome`, `TellManager`, `AssignBuddy`, `FollowUp` | `withdrawn` (`WatchOffer`), `offerStands`, `provided`, `notYet` (`AskContract`), `given`, `stepDeclined` (`GatherFacts`, `SendWelcome`), `sent`, `sentAsItStands`, `told`, `notTold`, `assigned`, `incomplete` (`AssignBuddy`, `FollowUp`), `completed` (`FollowUp`) |
| hiring manager | `Request`, `ChooseModel`, `ReviewWelcome` | `submitted`, `stepDeclined` (`Request`), `otherModel`, `wait`, `approved`, `changesAsked`, `asItStands` (`ReviewWelcome`) |
| IT | `OrderLaptop`, `ConfirmSetup` | `ordered`, `outOfStock`, `notYet` (`OrderLaptop`, `ConfirmSetup`), `itConfirmed` |
| Facilities | `PrepareDesk` | `deskConfirmed`, `notYet` (`PrepareDesk`) |
| Payroll | `RegisterContract` | `registered`, `notYet` (`RegisterContract`) |
| welcome writer (an agent, for People Ops) (assumed) | `WriteWelcome` | `written` |
| Head of People | `HeadDecision` | `moved`, `headCancelled` (`HeadDecision`) |
| buddy | `MeetNewHire` | `met`, `buddyDeclined` |
| new hire | `Survey` | `lowRating`, `completed` (`Survey`), `incomplete` (`Survey`) |
| (check) | `CheckRequest`, `WriteWelcome` | `complete`, `returned`, `revise` (`WriteWelcome`), `checkFailed` (`WriteWelcome`) |
| (decision) | `Route`, `ContractAttached`, `RoundsLeft`, `BuddyNamed` | `it`, `facilities`, `payroll`, `startDate`, `attached`, `missing`, `arrival`, `offer`, `forReview`, `asItStands` (`RoundsLeft`), `named`, `noBuddy` |
| (join) | `Preboard`, `Prepare` | `dayOne` (`Preboard`), `withdrawn` (`Preboard`), `headCancelled` (`Preboard`, `Prepare`), `stepDeclined` (`Preboard`), `confirmed` (`Prepare`) |
| (handler) | `PlanDates`, `PlanDeadline`, `PlanRetry`, `Publish`, `Cancel`, `WriterFailed` | `planned`, `confirmed` (`Publish`), `cancelled`, `failed` (`WriterFailed`) |
| (clock) | `AwaitStock`, `AwaitDeadline`, `AwaitSendDay`, `AwaitDayOne`, `AwaitWeekEnd` | `nextWorkingDay`, `escalated`, `sendDay`, `dayOne` (`AwaitDayOne`), `weekEnded` |

## Goals

- `Onboarding`, "status is completed when the survey is in" (`completed`): `FirstWeek`, by `Survey` above 2; "with the follow-up conversation held when the rating asked for one" (`completed`): `FollowUp`.
- `Onboarding`, "incomplete when a first-week step was declined" (`incomplete`): `AssignBuddy`, `Survey`, `FollowUp`, each setting `status`.
- `Onboarding`, "the cause of the cancellation before day one" (`cancelled`): `Preboard` sets `status`, `Cancel` ends.
- `Onboarding`, "the preboarding itself failed" (`childFailed`, an engine end): `WriteWelcome` failed or missed its check three times.
- `Preboarding`, "the request is complete" (`dayOne`): `Request`, `CheckRequest`; "IT, Facilities and Payroll have confirmed": `Prepare`; "the welcome email is sent": `PlanDates`, `Welcome`, `AwaitSendDay`, `SendWelcome`; "handover.json is in the run's shared data": `AwaitDayOne`; "the Head of People cancelled" (`headCancelled`): `Prepare`; "a step was declined" (`stepDeclined`): `Request`, `GatherFacts`, `SendWelcome`.
- `Preboarding`, "People Ops recorded its withdrawal" (`withdrawn`): `WatchOffer`.
- `FirstWeek`, "the buddy met the new hire": `BuddyNamed`, `AssignBuddy`, `MeetNewHire`; "the survey is in": `AwaitWeekEnd`, `Survey`; "the follow-up conversation was held": `FollowUp`; "the step that was declined" (`incomplete`): `AssignBuddy`, `Survey`, `FollowUp`.
- `Welcome`, "start time, desk number, who to ask for at reception and the first-week schedule": `GatherFacts`, `WriteWelcome`; "asItStands": `RoundsLeft`, `ReviewWelcome`.
- `Preparation`, "a team's confirmation": `ItSetup` ("the laptop is ordered": `OrderLaptop`; "the accounts exist", "the asset tag": `ConfirmSetup`), `PrepareDesk`, `Payroll` (`RegisterContract`), handed over by `Publish`; "the start date in force": `Watch` (`PlanDeadline`, `HeadDecision`).
- Actions the source assigns: "People Ops returns the request": `CheckRequest`, for People Ops; "IT asks the manager": `ChooseModel`, manager; "Payroll asks People Ops": `AskContract`, People Ops; "People Ops escalates to the Head of People": `AwaitDeadline`, `HeadDecision`, Head of People; "People Ops sends it": `SendWelcome`, People Ops; "tells the manager": `TellManager`, People Ops; "People Ops assigns one from the team": `AssignBuddy`, People Ops; "the buddy meets the new hire": `MeetNewHire`, buddy.
