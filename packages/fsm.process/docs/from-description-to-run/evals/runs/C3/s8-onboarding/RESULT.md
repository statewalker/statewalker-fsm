# RESULT: New hire onboarding

The source's checklist is built as one main process and four child processes. One run is one new hire. `validate --strict` passes with no error or warning; the last check has no hard finding and 27 advisory ones, all listed under "Findings left". The Reviewer accepted the library with four minor remarks. The library was not changed after that review.

## Processes

| process | purpose | states | spawns |
| --- | --- | --- | --- |
| `Onboarding` (start here) | from the hiring manager's request to the end of the first week | `Requesting` (`RequestOnboarding`, `CheckRequest`); `PrepareArrival`; `SetDates`; `Welcoming` (`WriteWelcomeEmail`, `ReviewWelcomeEmail`, `ReviseWelcomeEmail`, `WaitForSendDay`, `SendWelcomeEmail`); `WaitForDayOne`; `FirstWeek` (`BuddyNamed`, `AssignBuddy`, `MeetNewHire`, `WaitForWeekEnd`, `AnswerSurvey`, `RateSurvey`, `HoldFollowUp`); `CancelOnboarding` | `ArrivalWork`, five at once |
| `ArrivalWork` | one line of the preparation: a team's work, the deadline watch or the offer watch | `TakeLine`; `RunIT`, `RunFacilities`, `RunPayroll`; `DeadlineWatch` (`SetDeadline`, `WaitForDeadline`, `DecideEscalation`); `WatchOffer` | `ITWork`, `FacilitiesWork` or `PayrollWork`, by line |
| `ITWork` | laptop and accounts | `OrderLaptopAndAccounts`, `ChooseLaptop`, `PlanRetry`, `WaitForStock`, `PublishLaptop` | none |
| `FacilitiesWork` | badge and desk | `PrepareBadgeAndDesk`, `PublishDesk` | none |
| `PayrollWork` | contract registration | `ContractAttached`, `ProvideContract`, `RegisterContract`, `PublishContract` | none |

`Onboarding` ends on `completed`, `cancelled` (`cancelReason` says why) or `childFailed` (an engine failure of a child).

Start parameters, with the source's values as defaults:

| parameter | default | meaning |
| --- | --- | --- |
| `confirmationLeadDays` | 5 | working days before the start date by which the teams must have confirmed |
| `emailLeadDays` | 3 | working days before the start date when the welcome email goes out |
| `laptopRetryDays` | 1 | working days before IT tries again |
| `weekLengthDays` | 5 | the working day that ends the first week, counting the start date as the first |
| `maxReviewRounds` | 2 | how often the manager may ask for changes |
| `followUpRating` | 2 | highest rating that opens a follow-up |
| `rehearsalDayMs` | 0 | not in the source: above 0, a working day lasts that many milliseconds, for trying the process out. Keep 0 in a real run |

## Owner answers

| id | answer that held | honoured by |
| --- | --- | --- |
| q1 | a round is a request for changes plus its revision; the second revision is sent without a third review, and the manager is told | `ReviewWelcomeEmail` raises `round`; `ReviseWelcomeEmail` `roundsUsed` goes to `WaitForSendDay`; `SendWelcomeEmail` writes the manager's notice |
| q2 | on the send day an unapproved email goes out as it stands and the manager is told; one not yet written goes out as soon as it is written, without review | `sendDayReached` in `ReviewWelcomeEmail` and `ReviseWelcomeEmail`; `WriteWelcomeEmail` has no timer, and the overdue timer of `ReviewWelcomeEmail` then sends the email on at once |
| q3 | after a moved date confirmations stay valid, unfinished work goes on, the dates are worked out again, and a new missed deadline escalates again without limit | `DecideEscalation` `dateMoved` goes to `SetDeadline`; the teams' children keep running; `SetDates` uses the date in force |
| q4 | the three teams are told of a cancellation, to stop and undo their work; no reply is awaited | `CancelOnboarding` writes a notice per team when `teamsStarted` is true |
| q5 | the survey has no deadline; a new hire who declines is asked again; no reminder step | `AnswerSurvey` `askAgain`, without a timer |
| q6 | a five-day date already past escalates at once while the teams start; a three-day date already past sends the email as soon as it is ready | `WaitForDeadline` and the send-day timers fire at once when overdue |
| q7 | the week ends on the fifth working day, the start date being the first; working days are Monday to Friday, public holidays not excluded | `SetDates`, `SetDeadline`, `PlanRetry` |
| q8 | the manager's explicit refusal ends the run `cancelled`, "request not completed"; an incomplete request stays open | `RequestOnboarding` `declined`; `CheckRequest` `returned` |

## Ambiguities and decisions

- **Is the buddy required?** Step 1's list omits the buddy; step 5 says "named by the manager in the request" and "If no buddy was named". Step 5 is more specific: the buddy is optional, and People Ops assigns one on day one.
- **Is the signed contract required in the request?** No: "if it is not attached, Payroll asks People Ops for it".
- **Order of step 4.** The escalation is written after the email but falls earlier. It runs beside the three teams.
- **What counts as missing.** A start date that does not exist, or a laptop other than exactly `Mac` or `Linux`, is treated as missing.
- **All teams confirm while an escalation is open.** The process still waits for the Head of People's decision.
- **The other laptop is out of stock too.** The manager is asked again at each report. If the manager declines to choose, the first choice stands and IT waits.
- **Who reports a withdrawn offer.** Not named in the source; People Ops, as owner of the process.
- **"Before day one".** Withdrawal is possible until 00:00 UTC on the start date.
- **The buddy cannot come.** People Ops assigns another.
- **Other declined or unusable forms.** They are asked again, as the source gives no other route.
- **One `cancelled` end.** Withdrawal, the Head of People's cancellation and a refused request share it, told apart by `cancelReason`.
- **Where the new hire's email address comes from.** Not in the source: optional in the request, required when the email is written.

## Outside resources

There is no `fixtures/` folder: no agent or code reaches an outside system, so nothing needs a fake.

| resource | how the process meets it | fake |
| --- | --- | --- |
| Email to the new hire, the manager and the teams | text files in `outbox/`; the process does not deliver them | none |
| Laptop supplier and stock; email, chat and code hosting accounts | IT acts, then reports in a form | none |
| Badge and desk | Facilities acts, then reports in a form | none |
| Payroll register | Payroll acts, then confirms in a form | none |
| Signed contract file | a path or link given as text | none |
| Calendar | working days computed in the chart's rules | none; `rehearsalDayMs` shortens the waits |

## Departures

- **Sending is writing a file.** A table cannot send email. `SendWelcomeEmail` and `CancelOnboarding` write to `outbox/`, and `sent` means the file is written. Someone or something must deliver it.
- **One child type per state.** A state can start only one kind of process, so `ArrivalWork` routes each line to its team's process.
- **Dates in UTC.** Days begin at 00:00 UTC; the week ends at 16:00 UTC on its last day. The source gives no hours or time zone.
- **The contract is a path or link**, not an uploaded file, because the request form takes text fields only.
- **A late first email passes through the review state.** The rules do not test the clock, so the manager's review form opens and closes at once.
- **The withdrawal form is separate in each waiting state.** It opens again each time the process moves on.

There are no agent states, so there are no prompts and no stand-ins, and step 5b does not apply (none: no agent states).

## Findings left

### From the review (accepted, all minor, left open)

- **Old date in open team forms.** After the start date is moved, forms already open still show the old one. The welcome email and later waits use the new date. The list of unconfirmed teams in `DecideEscalation` is also as of the escalation. Suggested fix: word both messages that way, or read the date in force.
- **Laptop spelling.** The field is free text, so `mac` or `linux` is returned as missing. Suggested fix: offer a choice of the two, or ignore case.
- **Late email.** The review form opens and closes at once, as described under "Departures". The outcome matches q2 and q6. Optional fix: route a late `written` straight to `WaitForSendDay`.
- **Branches checked by hand.** 14 of the 24 generated smoke paths do not reproduce; see "Untested".

### From the check: rules (13, contested)

- **`IMPURE`: `SetDeadline`, `PlanRetry`, `SetDates` (5 lines).** Only the values they set read the clock, through the visit's entry time, which is fixed for the visit. `PlanRetry` needs today's date; the others use it only in a rehearsal.
- **`GAP`: `WaitForDeadline`, `WaitForStock`, `WaitForWeekEnd` (3).** These are timers; matching no rule until the time comes is the wait.
- **`GAP`: `PrepareArrival` (1).** It is a join; matching no rule while a team is unconfirmed is the wait.
- **`GAP` and `SET FAILS`: `SetDeadline` (2).** The cases use an empty or malformed start date, which `CheckRequest` and `DecideEscalation` do not let through.
- **`GAP` and `SET FAILS`: `PlanRetry` (2).** The cases use `laptopRetryDays` outside its allowed range of 1 to 15.

### From the check: smoke paths (14, contested)

| `smoke-Onboarding-…` | why it does not reproduce |
| --- | --- |
| `cancelled`, `cancelled-2`, `cancelled-3`, `cancelled-5`, `cancelled-11` | the generator answers a state's own form and its withdrawal form in one pass, though the second answer is meant for a later visit |
| `cancelled-4`, `cancelled-15` | they need a withdrawal in `WaitForSendDay` after the send day has come, when that state ends at once |
| `cancelled-14` | it needs the second change round, but its route has only one |
| `cancelled-8`, `cancelled-9` | every child gets the same answers, so the teams confirm before the cancellation or withdrawal the route needs |
| `completed-2`, `completed-8` | the generator reuses the survey case with rating 4, so the low-rating branch is not taken |
| `completed-3`, `completed-5` | the generator reuses the request that names a buddy |

## Untested

**Checked by hand only, with no kept path:**

- A request returned and completed, the other laptop picked, a contract asked for, two change rounds with the manager's notice, no buddy named, an assigned buddy who could not come, and a low rating with its follow-up. The Designer played these in one run of the final build.
- A moved start date, the Head of People's cancellation, and a withdrawal during preparation. The Designer played these on the build before the last small rule edits.
- The Reviewer separately played most of these branches on the real calendar, and saw an overdue send as well.

**Not proved by any run:**

- `childFailed`: no path makes a child fail; the route is only checked statically.
- A second escalation after a moved date.
- Waits lasting real days: dates were computed and compared, or shortened by `rehearsalDayMs`, but no run waited them out.
- Real delivery of the files in `outbox/`, and anything the teams do in their own systems.
- Whether the right person answers: roles are declared on the forms, but every test run answered as a single user.
- 47 of the 52 data crossings are not pinned by a path's own checks. The static data-flow check passes for all 45 required reads.

Check runs by the Designer: four. The first was cut off by a time limit, the second stopped on a validate error since fixed, and the last two ran to the end. Validation ran only inside those check runs. The kept smoke paths are the 10 files in `paths/`.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok

>    1 | params.rehearsalDayMs > 0 ? int(state.enteredAt) + (10 - para

>    1 | params.rehearsalDayMs > 0 ? int(state.enteredAt) + params.lapto
routes: ok (ArrivalWork 16 pairs, 7 covering routes; FacilitiesWork 4 pairs, 2 covering routes; ITWork 10 pairs, 4 covering routes; Onboarding 52 pairs, 25 covering routes; PayrollWork 9 pairs, 4 covering routes)
cases: 13 finding(s) (37 table leaves, 19437 cases, 78 from cases.json)
paths-needed: 52 crossings, 47 no path checks
dataflow: ok (45 required reads checked on every route)
covering routes of Onboarding (25; 24 smoke paths):
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:sendDayReached → Welcoming/SendWelcomeEmail:sent → WaitForDayOne:dayOneReached → FirstWeek/BuddyNamed:named → FirstWeek/MeetNewHire:buddyUnavailable → FirstWeek/AssignBuddy:assigned → FirstWeek/MeetNewHire:met → FirstWeek/WaitForWeekEnd:weekEnded → FirstWeek/AnswerSurvey:surveyAnswered → FirstWeek/RateSurvey:completed
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:changesRequested → Welcoming/ReviseWelcomeEmail:revised → Welcoming/ReviewWelcomeEmail:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:sendDayReached → Welcoming/SendWelcomeEmail:sent → WaitForDayOne:dayOneReached → FirstWeek/BuddyNamed:named → FirstWeek/MeetNewHire:met → FirstWeek/WaitForWeekEnd:weekEnded → FirstWeek/AnswerSurvey:surveyAnswered → FirstWeek/RateSurvey:lowRating → FirstWeek/HoldFollowUp:askAgain → FirstWeek/HoldFollowUp:completed
  Requesting/RequestOnboarding:askAgain → Requesting/RequestOnboarding:declined → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:askAgain → Welcoming/WriteWelcomeEmail:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:sendDayReached → Welcoming/WaitForSendDay:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:changesRequested → Welcoming/ReviseWelcomeEmail:askAgain → Welcoming/ReviseWelcomeEmail:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:sendDayReached → Welcoming/SendWelcomeEmail:sent → WaitForDayOne:askAgain → WaitForDayOne:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:sendDayReached → Welcoming/SendWelcomeEmail:sent → WaitForDayOne:dayOneReached → FirstWeek/BuddyNamed:notNamed → FirstWeek/AssignBuddy:askAgain → FirstWeek/AssignBuddy:assigned → FirstWeek/MeetNewHire:met → FirstWeek/WaitForWeekEnd:weekEnded → FirstWeek/AnswerSurvey:surveyAnswered → FirstWeek/RateSurvey:completed
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:returned → Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:childFailed
  Requesting/RequestOnboarding:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:headCancelled → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:reask → Welcoming/WriteWelcomeEmail:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:askAgain → Welcoming/ReviewWelcomeEmail:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:reask → Welcoming/ReviewWelcomeEmail:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:askAgain → Welcoming/WaitForSendDay:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:changesRequested → Welcoming/ReviseWelcomeEmail:roundsUsed → Welcoming/WaitForSendDay:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:changesRequested → Welcoming/ReviseWelcomeEmail:sendDayReached → Welcoming/WaitForSendDay:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:changesRequested → Welcoming/ReviseWelcomeEmail:reask → Welcoming/ReviseWelcomeEmail:offerWithdrawn → CancelOnboarding:cancelled
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:sendDayReached → Welcoming/SendWelcomeEmail:sent → WaitForDayOne:dayOneReached → FirstWeek/BuddyNamed:named → FirstWeek/MeetNewHire:reask → FirstWeek/MeetNewHire:met → FirstWeek/WaitForWeekEnd:weekEnded → FirstWeek/AnswerSurvey:surveyAnswered → FirstWeek/RateSurvey:completed
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:sendDayReached → Welcoming/SendWelcomeEmail:sent → WaitForDayOne:dayOneReached → FirstWeek/BuddyNamed:notNamed → FirstWeek/AssignBuddy:reask → FirstWeek/AssignBuddy:assigned → FirstWeek/MeetNewHire:met → FirstWeek/WaitForWeekEnd:weekEnded → FirstWeek/AnswerSurvey:surveyAnswered → FirstWeek/RateSurvey:completed
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:sendDayReached → Welcoming/SendWelcomeEmail:sent → WaitForDayOne:dayOneReached → FirstWeek/BuddyNamed:named → FirstWeek/MeetNewHire:met → FirstWeek/WaitForWeekEnd:weekEnded → FirstWeek/AnswerSurvey:askAgain → FirstWeek/AnswerSurvey:surveyAnswered → FirstWeek/RateSurvey:completed
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:sendDayReached → Welcoming/SendWelcomeEmail:sent → WaitForDayOne:dayOneReached → FirstWeek/BuddyNamed:named → FirstWeek/MeetNewHire:met → FirstWeek/WaitForWeekEnd:weekEnded → FirstWeek/AnswerSurvey:reask → FirstWeek/AnswerSurvey:surveyAnswered → FirstWeek/RateSurvey:completed
  Requesting/RequestOnboarding:submitted → Requesting/CheckRequest:complete → PrepareArrival:allConfirmed → SetDates:datesSet → Welcoming/WriteWelcomeEmail:written → Welcoming/ReviewWelcomeEmail:approved → Welcoming/WaitForSendDay:sendDayReached → Welcoming/SendWelcomeEmail:sent → WaitForDayOne:dayOneReached → FirstWeek/BuddyNamed:named → FirstWeek/MeetNewHire:met → FirstWeek/WaitForWeekEnd:weekEnded → FirstWeek/AnswerSurvey:surveyAnswered → FirstWeek/RateSurvey:lowRating → FirstWeek/HoldFollowUp:reask → FirstWeek/HoldFollowUp:completed
rule cases (one per leaf and event):
  ArrivalWork/TakeLine:offer ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":1500,"emailLeadDays":3,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role":"Backend develop
  ArrivalWork/TakeLine:it ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":0,"line":"it"}
  ArrivalWork/TakeLine:facilities ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":0,"line":"facilities"}
  ArrivalWork/TakeLine:payroll ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":0,"line":"payroll"}
  ArrivalWork/TakeLine:deadline ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":0,"line":"deadline"}
  ArrivalWork/RunIT:confirmed ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":1500,"line":"deadline","emailLeadDays":3,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role
  ArrivalWork/RunFacilities:confirmed ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":1500,"line":"deadline","emailLeadDays":3,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role
  ArrivalWork/RunPayroll:confirmed ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":1500,"line":"deadline","emailLeadDays":3,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role
  ArrivalWork/SetDeadline:deadlineSet ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":1,"line":"deadline","emailLeadDays":3,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role":"
  ArrivalWork/WaitForDeadline:deadlinePassed ← {"confirmationLeadDays":5,"laptopRetryDays":1,"rehearsalDayMs":1500,"line":"deadline","emailLeadDays":3,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role
  ArrivalWork/DecideEscalation:askAgain ← escalation answered {"decision":"moveStartDate","newStartDate":"2031-02-03"}
  ArrivalWork/DecideEscalation:cancelled ← escalation answered {"decision":"cancel"}
  ArrivalWork/DecideEscalation:dateMoved ← escalation answered {"decision":"moveStartDate","newStartDate":"2031-03-17"}
  ArrivalWork/WatchOffer:withdrawn ← withdrawPreparation answered {"offer":"withdrawn"}
  ArrivalWork/WatchOffer:askAgain ← withdrawPreparation declined
  FacilitiesWork/PrepareBadgeAndDesk:deskReady ← desk answered {"deskNumber":"4.17"}
  FacilitiesWork/PrepareBadgeAndDesk:askAgain ← desk declined
  FacilitiesWork/PublishDesk:confirmed ← {"rehearsalDayMs":1500,"line":"deadline","confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role
  ITWork/OrderLaptopAndAccounts:askAgain ← itResult answered {"result":"confirmed","accountsCreated":true}
  ITWork/OrderLaptopAndAccounts:outOfStock ← itResult answered {"result":"outOfStock"}
  ITWork/OrderLaptopAndAccounts:laptopReady ← itResult answered {"result":"confirmed","assetTag":"LT-2291","accountsCreated":true}
  ITWork/ChooseLaptop:waitChosen ← laptopChoice answered {"choice":"wait"}
  ITWork/ChooseLaptop:otherModelPicked ← laptopChoice answered {"choice":"other"}
  ITWork/PlanRetry:retryPlanned ← {"laptopRetryDays":1,"rehearsalDayMs":0,"line":"deadline","confirmationLeadDays":5,"emailLeadDays":3,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role":"
  ITWork/WaitForStock:nextWorkingDay ← {"laptopRetryDays":1,"rehearsalDayMs":1500,"line":"deadline","confirmationLeadDays":5,"emailLeadDays":3,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role
  ITWork/PublishLaptop:confirmed ← {"laptopRetryDays":1,"rehearsalDayMs":1500,"line":"deadline","confirmationLeadDays":5,"emailLeadDays":3,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role
  Onboarding/RequestOnboarding:declined ← request declined
  Onboarding/RequestOnboarding:submitted ← request answered {"name":"Lena Fischer","role":"Backend developer","team":"Payments","startDate":"2031-03-03","laptop":"Mac","buddy":"Tom Berg","contract":"contracts/lena-fischer-signed.pdf","newHireE
  Onboarding/RequestOnboarding:offerWithdrawn ← withdrawRequest answered {"offer":"withdrawn","note":"She took another job."}
  Onboarding/RequestOnboarding:askAgain ← withdrawRequest declined
  Onboarding/CheckRequest:returned ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"buddy":"Tom Berg","contrac
  Onboarding/CheckRequest:complete ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/PrepareArrival:allConfirmed ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/PrepareArrival:headCancelled ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/PrepareArrival:offerWithdrawn ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/SetDates:datesSet ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/WriteWelcomeEmail:offerWithdrawn ← withdrawWrite answered {"offer":"withdrawn","note":"She took another job."}
  Onboarding/WriteWelcomeEmail:askAgain ← email answered {"to":"lena.fischer@example.org","startTime":"09:30","receptionContact":"Ana Ruiz, People Ops","schedule":"   "}
  Onboarding/WriteWelcomeEmail:written ← email answered {"to":"lena.fischer@example.org","startTime":"09:30","receptionContact":"Ana Ruiz, People Ops","schedule":"Monday: welcome round, laptop, accounts\nTuesday: the payments codebase with T
  Onboarding/ReviewWelcomeEmail:sendDayReached ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/ReviewWelcomeEmail:approved ← review answered {"decision":"approve"}
  Onboarding/ReviewWelcomeEmail:askAgain ← review answered {"decision":"requestChanges"}
  Onboarding/ReviewWelcomeEmail:offerWithdrawn ← withdrawReview answered {"offer":"withdrawn","note":"She took another job."}
  Onboarding/ReviewWelcomeEmail:changesRequested ← review answered {"decision":"requestChanges","changes":"Say that lunch is on us on Monday."}
  Onboarding/ReviseWelcomeEmail:sendDayReached ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/ReviseWelcomeEmail:askAgain ← revision declined
  Onboarding/ReviseWelcomeEmail:offerWithdrawn ← withdrawRevise answered {"offer":"withdrawn","note":"She took another job."}
  Onboarding/ReviseWelcomeEmail:revised ← revision answered {"to":"lena.fischer@example.org","startTime":"09:30","receptionContact":"Ana Ruiz, People Ops","schedule":"Monday: welcome round, laptop, accounts\nTuesday: the payments codebase wit
  Onboarding/ReviseWelcomeEmail:roundsUsed ← revision answered {"to":"lena.fischer@example.org","startTime":"10:00","receptionContact":"Ana Ruiz, People Ops","schedule":"Monday: welcome round, laptop, accounts\nTuesday: the payments codebase wit
  Onboarding/WaitForSendDay:sendDayReached ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/WaitForSendDay:offerWithdrawn ← withdrawSend answered {"offer":"withdrawn","note":"She took another job."}
  Onboarding/WaitForSendDay:askAgain ← withdrawSend declined
  Onboarding/SendWelcomeEmail:sent ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/WaitForDayOne:dayOneReached ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/WaitForDayOne:offerWithdrawn ← withdrawDayOne answered {"offer":"withdrawn","note":"She took another job."}
  Onboarding/WaitForDayOne:askAgain ← withdrawDayOne declined
  Onboarding/BuddyNamed:notNamed ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/BuddyNamed:named ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/AssignBuddy:assigned ← assign answered {"buddy":"Mia Koch"}
  Onboarding/AssignBuddy:askAgain ← assign declined
  Onboarding/MeetNewHire:buddyUnavailable ← meeting declined
  Onboarding/MeetNewHire:met ← meeting answered {"decision":"approve"}
  Onboarding/WaitForWeekEnd:weekEnded ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/AnswerSurvey:surveyAnswered ← survey answered {"rating":4,"comment":"Good start; the laptop was ready."}
  Onboarding/AnswerSurvey:askAgain ← survey declined
  Onboarding/RateSurvey:completed ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/RateSurvey:lowRating ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  Onboarding/HoldFollowUp:completed ← conversation answered {"notes":"Access is fixed; a check-in is booked for next Friday."}
  Onboarding/HoldFollowUp:askAgain ← conversation declined
  Onboarding/CancelOnboarding:cancelled ← {"confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"rehearsalDayMs":1500,"line":"deadline","request":{"name":"Lena Fischer","role
  PayrollWork/ContractAttached:missing ← {"rehearsalDayMs":1500,"line":"deadline","confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role
  PayrollWork/ContractAttached:attached ← {"contract":"contracts/lena-fischer-signed.pdf"}
  PayrollWork/ProvideContract:provided ← contract answered {"contract":"contracts/lena-fischer-signed.pdf"}
  PayrollWork/ProvideContract:askAgain ← contract declined
  PayrollWork/RegisterContract:askAgain ← registration answered {"decision":"reject","comment":"The register is down today."}
  PayrollWork/RegisterContract:registered ← registration answered {"decision":"approve"}
  PayrollWork/PublishContract:confirmed ← {"rehearsalDayMs":1500,"line":"deadline","confirmationLeadDays":5,"emailLeadDays":3,"laptopRetryDays":1,"weekLengthDays":5,"maxReviewRounds":2,"followUpRating":2,"request":{"name":"Lena Fischer","role
smoke: 24 path(s) generated: smoke-Onboarding-completed, smoke-Onboarding-cancelled, smoke-Onboarding-completed-2, smoke-Onboarding-cancelled-2, smoke-Onboarding-cancelled-3, smoke-Onboarding-cancelled-4, smoke-Onboarding-cancelled-5, smoke-Onboarding-cancelled-6, smoke-Onboarding-completed-3, smoke-Onboarding-cancelled-7, smoke-Onboarding-cancelled-8, smoke-Onboarding-cancelled-9, smoke-Onboarding-cancelled-10, smoke-Onboarding-cancelled-11, smoke-Onboarding-cancelled-12, smoke-Onboarding-cancelled-13, smoke-Onboarding-cancelled-14, smoke-Onboarding-cancelled-15, smoke-Onboarding-cancelled-16, smoke-Onboarding-completed-4, smoke-Onboarding-completed-5, smoke-Onboarding-completed-6, smoke-Onboarding-completed-7, smoke-Onboarding-completed-8
  NEEDED      ArrivalWork: var confirmBy (SetDeadline → WaitForDeadline): no path checks it where it is used
  NEEDED      ArrivalWork: var startDate (DecideEscalation → SetDeadline): no path checks it where it is used
  NEEDED      ArrivalWork: parameter line of ITWork (RunIT → ITWork/PublishLaptop): no path checks it where it is used
  NEEDED      ArrivalWork: parameter newHire of ITWork (RunIT → ITWork/OrderLaptopAndAccounts, ITWork/ChooseLaptop): no path checks it where it is used
  NEEDED      ArrivalWork: parameter role of ITWork (RunIT → ITWork/OrderLaptopAndAccounts, ITWork/ChooseLaptop): no path checks it where it is used
  NEEDED      ArrivalWork: parameter team of ITWork (RunIT → ITWork/OrderLaptopAndAccounts, ITWork/ChooseLaptop): no path checks it where it is used
  NEEDED      ArrivalWork: parameter startDate of ITWork (RunIT → ITWork/OrderLaptopAndAccounts): no path checks it where it is used
  NEEDED      ArrivalWork: parameter laptopRetryDays of ITWork (RunIT → ITWork/PlanRetry): no path checks it where it is used
  NEEDED      ArrivalWork: parameter rehearsalDayMs of ITWork (RunIT → ITWork/PlanRetry): no path checks it where it is used
  NEEDED      ArrivalWork: parameter line of FacilitiesWork (RunFacilities → FacilitiesWork/PublishDesk): no path checks it where it is used
  NEEDED      ArrivalWork: parameter newHire of FacilitiesWork (RunFacilities → FacilitiesWork/PrepareBadgeAndDesk): no path checks it where it is used
  NEEDED      ArrivalWork: parameter role of FacilitiesWork (RunFacilities → FacilitiesWork/PrepareBadgeAndDesk): no path checks it where it is used
PASS       smoke-Onboarding-cancelled-10 (cancelled)
REFUSED    smoke-Onboarding-cancelled-11 (refused: gone: surface deleted: an answer breaks the form's schema)
PASS       smoke-Onboarding-cancelled-12 (cancelled)
PASS       smoke-Onboarding-cancelled-13 (cancelled)
REFUSED    smoke-Onboarding-cancelled-14 (refused: gone: surface deleted: an answer breaks the form's schema)
NOT ENDED  smoke-Onboarding-cancelled-15 (expected cancelled; waits on nothing: Onboarding/FirstWeek/MeetNewHire)
PASS       smoke-Onboarding-cancelled-16 (cancelled)
FAIL       smoke-Onboarding-cancelled-2 (route RequestOnboarding:askAgain: not found;visits RequestOnboarding: 1, expected 2)
REFUSED    smoke-Onboarding-cancelled-3 (refused: gone: surface deleted: an answer breaks the form's schema)
NOT ENDED  smoke-Onboarding-cancelled-4 (expected cancelled; waits on nothing: Onboarding/FirstWeek/MeetNewHire)
REFUSED    smoke-Onboarding-cancelled-5 (refused: gone: surface deleted: an answer breaks the form's schema)
PASS       smoke-Onboarding-cancelled-6 (cancelled)
PASS       smoke-Onboarding-cancelled-7 (cancelled)
NOT ENDED  smoke-Onboarding-cancelled-8 (expected cancelled; waits on nothing: Onboarding/Welcoming/WriteWelcomeEmail)
NOT ENDED  smoke-Onboarding-cancelled-9 (expected cancelled; waits on nothing: Onboarding/Welcoming/WriteWelcomeEmail)
REFUSED    smoke-Onboarding-cancelled (refused: gone: surface deleted: an answer breaks the form's schema)
FAIL       smoke-Onboarding-completed-2 (route RateSurvey:lowRating: not found after AnswerSurvey;route HoldFollowUp:askAgain: not found after AnswerSurvey;route HoldFollowUp:completed: not found after AnswerSurvey)
FAIL       smoke-Onboarding-completed-3 (route BuddyNamed:notNamed: not found after WaitForDayOne;route AssignBuddy:askAgain: not found after WaitForDayOne;route AssignBuddy:assigned: not found after WaitForDayOne)
PASS       smoke-Onboarding-completed-4 (completed)
FAIL       smoke-Onboarding-completed-5 (route BuddyNamed:notNamed: not found after WaitForDayOne;route AssignBuddy:assigned: not found after WaitForDayOne)
PASS       smoke-Onboarding-completed-6 (completed)
PASS       smoke-Onboarding-completed-7 (completed)
FAIL       smoke-Onboarding-completed-8 (route RateSurvey:lowRating: not found after AnswerSurvey;route HoldFollowUp:completed: not found after AnswerSurvey)
PASS       smoke-Onboarding-completed (completed)
smoke kept: 10 path(s); unreproduced: 14 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 27
  RULE/IMPURE: RULE  IMPURE      ArrivalWork/DeadlineWatch/SetDeadline: a rule reads the clock: params.rehearsalDayMs > 0 ? int(state.enteredAt) + (10 - params.confirmationLeadDays) * params.rehea
  RULE/GAP: RULE  GAP         ArrivalWork/DeadlineWatch/SetDeadline: 57 of 73 cases match no rule with every form answered and no re-ask, e.g. startDate=""; rehearsalDayMs=0; confirmationLeadDays=5
  RULE/SET: RULE  SET FAILS   ArrivalWork/DeadlineWatch/SetDeadline: deadlineSet: its when holds but its set or reason fails in 57 cases, e.g. startDate=""; rehearsalDayMs=0; confirmationLeadDays=5: timestamp() requires a string in ISO 8601 format
  RULE/GAP: RULE  GAP         ArrivalWork/DeadlineWatch/WaitForDeadline: 10 of 32 cases match no rule with every form answered and no re-ask, e.g. confirmBy=1
  RULE/IMPURE: RULE  IMPURE      ITWork/PlanRetry: a rule reads the clock: params.rehearsalDayMs > 0 ? int(state.enteredAt) + params.laptopRetryDays * params.rehearsalDayMs : 
  RULE/GAP: RULE  GAP         ITWork/PlanRetry: 27 of 67 cases match no rule with every form answered and no re-ask, e.g. rehearsalDayMs=0; laptopRetryDays=0
  RULE/SET: RULE  SET FAILS   ITWork/PlanRetry: retryPlanned: its when holds but its set or reason fails in 27 cases, e.g. rehearsalDayMs=0; laptopRetryDays=0: No such key: index out of bounds, index -1 < 0
  RULE/GAP: RULE  GAP         ITWork/WaitForStock: 10 of 32 cases match no rule with every form answered and no re-ask, e.g. retryAt=1
  RULE/GAP: RULE  GAP         Onboarding/PrepareArrival: 630 of 718 cases match no rule with every form answered and no re-ask, e.g. children done:confirmed
  RULE/IMPURE: RULE  IMPURE      Onboarding/SetDates: a rule reads the clock: params.rehearsalDayMs > 0 ? int(state.enteredAt) + (5 - params.emailLeadDays) * params.rehearsalDayM
  RULE/IMPURE: RULE  IMPURE      Onboarding/SetDates: a rule reads the clock: params.rehearsalDayMs > 0 ? int(state.enteredAt) + 5 * params.rehearsalDayMs : (timestamp(vars.start
  RULE/IMPURE: RULE  IMPURE      Onboarding/SetDates: a rule reads the clock: params.rehearsalDayMs > 0 ? int(state.enteredAt) + (4 + params.weekLengthDays) * params.rehearsalDay
  RULE/GAP: RULE  GAP         Onboarding/FirstWeek/WaitForWeekEnd: 10 of 32 cases match no rule with every form answered and no re-ask, e.g. weekEnd=1
  smoke: REFUSED    smoke-Onboarding-cancelled-11 (refused: gone: surface deleted: an answer breaks the form's schema) (logs/check/smoke-Onboarding-cancelled-11.txt)
  smoke: REFUSED    smoke-Onboarding-cancelled-14 (refused: gone: surface deleted: an answer breaks the form's schema) (logs/check/smoke-Onboarding-cancelled-14.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled-15 (expected cancelled; waits on nothing: Onboarding/FirstWeek/MeetNewHire) (logs/check/smoke-Onboarding-cancelled-15.txt)
  smoke: FAIL       smoke-Onboarding-cancelled-2 (route RequestOnboarding:askAgain: not found;visits RequestOnboarding: 1, expected 2) (logs/check/smoke-Onboarding-cancelled-2.txt)
  smoke: REFUSED    smoke-Onboarding-cancelled-3 (refused: gone: surface deleted: an answer breaks the form's schema) (logs/check/smoke-Onboarding-cancelled-3.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled-4 (expected cancelled; waits on nothing: Onboarding/FirstWeek/MeetNewHire) (logs/check/smoke-Onboarding-cancelled-4.txt)
  smoke: REFUSED    smoke-Onboarding-cancelled-5 (refused: gone: surface deleted: an answer breaks the form's schema) (logs/check/smoke-Onboarding-cancelled-5.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled-8 (expected cancelled; waits on nothing: Onboarding/Welcoming/WriteWelcomeEmail) (logs/check/smoke-Onboarding-cancelled-8.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled-9 (expected cancelled; waits on nothing: Onboarding/Welcoming/WriteWelcomeEmail) (logs/check/smoke-Onboarding-cancelled-9.txt)
  smoke: REFUSED    smoke-Onboarding-cancelled (refused: gone: surface deleted: an answer breaks the form's schema) (logs/check/smoke-Onboarding-cancelled.txt)
  smoke: FAIL       smoke-Onboarding-completed-2 (route RateSurvey:lowRating: not found after AnswerSurvey;route HoldFollowUp:askAgain: not found after AnswerSurvey;route HoldFollowUp:completed: not found after AnswerSurvey) (logs/check/smoke-Onboarding-completed-2.txt)
  smoke: FAIL       smoke-Onboarding-completed-3 (route BuddyNamed:notNamed: not found after WaitForDayOne;route AssignBuddy:askAgain: not found after WaitForDayOne;route AssignBuddy:assigned: not found after WaitForDayOne) (logs/check/smoke-Onboarding-completed-3.txt)
  smoke: FAIL       smoke-Onboarding-completed-5 (route BuddyNamed:notNamed: not found after WaitForDayOne;route AssignBuddy:assigned: not found after WaitForDayOne) (logs/check/smoke-Onboarding-completed-5.txt)
  smoke: FAIL       smoke-Onboarding-completed-8 (route RateSurvey:lowRating: not found after AnswerSurvey;route HoldFollowUp:completed: not found after AnswerSurvey) (logs/check/smoke-Onboarding-completed-8.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor Person
  participant Shared as Run's shared data
  participant ArrivalWork as ArrivalWork
  participant ITWork as ITWork
  participant FacilitiesWork as FacilitiesWork
  participant PayrollWork as PayrollWork
  Note over Onboarding: Requesting
  Onboarding->>Person: RequestOnboarding: asks request
  Person-->>Onboarding: answers request
  Onboarding->>Person: RequestOnboarding: asks withdrawRequest
  Person-->>Onboarding: answers withdrawRequest
  Note over Onboarding: again: CheckRequest —returned→ RequestOnboarding
  Shared-->>Onboarding: PrepareArrival reads watch/deadline.json
  Shared-->>Onboarding: PrepareArrival reads work/desk-facilities.json
  loop each item of ["it", "facilities", "payroll", "deadline", "offer"]
    Onboarding->>+ArrivalWork: PrepareArrival spawns ArrivalWork (line, newHire, role, team, startDate, laptop, contract, confirmationLeadDays, laptopRetryDays, rehearsalDayMs)
      loop each item of [params.line]
        ArrivalWork->>+ITWork: RunIT spawns ITWork (line, newHire, role, team, startDate, laptop, laptopRetryDays, rehearsalDayMs)
          ITWork->>Person: OrderLaptopAndAccounts: asks itResult
          Person-->>ITWork: answers itResult
          ITWork->>Shared: PublishLaptop writes work/laptop-*.json
          ITWork->>Person: ChooseLaptop: asks laptopChoice
          Person-->>ITWork: answers laptopChoice
          Note over ITWork: again: ChooseLaptop —otherModelPicked→ OrderLaptopAndAccounts
          Note over ITWork: again: WaitForStock —nextWorkingDay→ OrderLaptopAndAccounts
        ITWork-->>-ArrivalWork: confirmed (RunIT joins)
      end
      loop each item of [params.line]
        ArrivalWork->>+FacilitiesWork: RunFacilities spawns FacilitiesWork (line, newHire, role, team, startDate)
          FacilitiesWork->>Person: PrepareBadgeAndDesk: asks desk
          Person-->>FacilitiesWork: answers desk
          FacilitiesWork->>Shared: PublishDesk writes work/desk-*.json
        FacilitiesWork-->>-ArrivalWork: confirmed (RunFacilities joins)
      end
      loop each item of [params.line]
        ArrivalWork->>+PayrollWork: RunPayroll spawns PayrollWork (line, newHire, role, team, startDate, contract)
          PayrollWork->>Person: RegisterContract: asks registration
          Person-->>PayrollWork: answers registration
          PayrollWork->>Person: ProvideContract: asks contract
          Person-->>PayrollWork: answers contract
          PayrollWork->>Shared: PublishContract writes work/contract-*.json
          Note over PayrollWork: again: ProvideContract —provided→ RegisterContract
        PayrollWork-->>-ArrivalWork: confirmed (RunPayroll joins)
      end
      Note over ArrivalWork: DeadlineWatch
      ArrivalWork->>Shared: SetDeadline writes watch/*.json
      ArrivalWork->>Person: DecideEscalation: asks escalation
      Person-->>ArrivalWork: answers escalation
      Shared-->>ArrivalWork: DecideEscalation reads work/contract-payroll.json
      Shared-->>ArrivalWork: DecideEscalation reads work/desk-facilities.json
      Shared-->>ArrivalWork: DecideEscalation reads work/laptop-it.json
      ArrivalWork->>Shared: DecideEscalation writes watch/*.json
      Note over ArrivalWork: again: DecideEscalation —dateMoved→ SetDeadline
      ArrivalWork->>Person: WatchOffer: asks withdrawPreparation
      Person-->>ArrivalWork: answers withdrawPreparation
    ArrivalWork-->>-Onboarding: confirmed | cancelled | withdrawn (PrepareArrival joins)
  end
  Shared-->>Onboarding: CancelOnboarding reads work/desk-facilities.json
  Shared-->>Onboarding: CancelOnboarding reads work/laptop-it.json
  Note over Onboarding: Welcoming
  Onboarding->>Person: WriteWelcomeEmail: asks email
  Person-->>Onboarding: answers email
  Onboarding->>Person: WriteWelcomeEmail: asks withdrawWrite
  Person-->>Onboarding: answers withdrawWrite
  Onboarding->>Person: ReviewWelcomeEmail: asks review
  Person-->>Onboarding: answers review
  Onboarding->>Person: ReviewWelcomeEmail: asks withdrawReview
  Person-->>Onboarding: answers withdrawReview
  Onboarding->>Person: WaitForSendDay: asks withdrawSend
  Person-->>Onboarding: answers withdrawSend
  Onboarding->>Person: ReviseWelcomeEmail: asks revision
  Person-->>Onboarding: answers revision
  Onboarding->>Person: ReviseWelcomeEmail: asks withdrawRevise
  Person-->>Onboarding: answers withdrawRevise
  Note over Onboarding: again: ReviewWelcomeEmail —sendDayReached→ WaitForSendDay
  Note over Onboarding: again: ReviseWelcomeEmail —revised→ ReviewWelcomeEmail
  Note over Onboarding: again: ReviseWelcomeEmail —roundsUsed→ WaitForSendDay
  Note over Onboarding: again: ReviseWelcomeEmail —sendDayReached→ WaitForSendDay
  Onboarding->>Person: WaitForDayOne: asks withdrawDayOne
  Person-->>Onboarding: answers withdrawDayOne
  Note over Onboarding: FirstWeek
  Onboarding->>Person: MeetNewHire: asks meeting
  Person-->>Onboarding: answers meeting
  Onboarding->>Person: AssignBuddy: asks assign
  Person-->>Onboarding: answers assign
  Onboarding->>Person: AnswerSurvey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: HoldFollowUp: asks conversation
  Person-->>Onboarding: answers conversation
  Note over Onboarding: again: MeetNewHire —buddyUnavailable→ AssignBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ MeetNewHire
  Note over Onboarding: again: Requesting —declined→ CancelOnboarding
  Note over Onboarding: again: PrepareArrival —headCancelled→ CancelOnboarding
  Note over Onboarding: again: PrepareArrival —offerWithdrawn→ CancelOnboarding
  Note over Onboarding: again: Welcoming —offerWithdrawn→ CancelOnboarding
  Note over Onboarding: again: WaitForDayOne —offerWithdrawn→ CancelOnboarding
```

## Review

Verdict: `accepted`.

- **design** After the Head of People moves the start date, team forms already open (ITWork/OrderLaptopAndAccounts, FacilitiesWork/PrepareBadgeAndDesk, PayrollWork/RegisterContract) still show the old date, because it was passed as a parameter. The welcome email and the later waits do use the new date. Likewise, DecideEscalation's list of unconfirmed teams is as of the escalation and does not update while it is open. Fix: Have the team forms read the start date in force from watch/deadline.json, or word both messages as 'the date when the work started' and 'unconfirmed at the time of escalation'. (minor)
- **design** Onboarding/RequestOnboarding takes the laptop as free text and CheckRequest accepts only exactly 'Mac' or 'Linux', so 'mac' or 'linux' returns the request as missing the laptop choice. Fix: Make the laptop field a choice of Mac or Linux (still not required, so CheckRequest can return an empty one), or match without regard to case and store the canonical spelling. (minor)
- **design** When the send day has passed before the email is written, WriteWelcomeEmail goes to ReviewWelcomeEmail, whose overdue timer ends it at once. The manager's review request is opened and immediately withdrawn. The outcome matches q2 and q6: the email goes out unreviewed and the manager is told (seen in a real-calendar run). Fix: Optional: route a late 'written' straight to WaitForSendDay. (minor)
- **design** For the report: 14 of the 24 generated smoke paths do not reproduce and 10 are kept. The Designer's reasons are fair: the generator answers two forms in one pass, reuses one answer set, or builds a route that cannot happen with the default parameters. The reviewer played the library with rehearsalDayMs=0 and saw these work: immediate escalation, moved date, overdue send with manager notice, buddy not named and buddy declined, low rating with follow-up, the two-round bound, a withdrawal and a Head of People cancellation during preparation, and correct dates for a Monday 2027-03-01 start. Those runs are not kept as paths. Fix: None needed in the library; say in the report that these branches were checked by hand, not by kept paths. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 27 advisory finding(s).
