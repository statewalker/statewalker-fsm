# RESULT: New hire onboarding

The library is valid (`validate --strict`: no errors, no warnings) and the last check has no hard fault. The Reviewer accepted it with five minor findings, all still open. Of the 17 generated smoke paths, 3 pass and 14 are contested; several branches have never been run (see Untested).

The Designer ran the check script four times. The first run was cut off by a 580 s time limit, during its smoke paths. Each run includes one `validate --strict`; no other validate run was made by the Designer.

## Processes

| process | purpose | states | spawns |
| --- | --- | --- | --- |
| `Onboarding` (root) | one new employee, from the request to the end of the first week; ends `complete` or `cancelled` | `CheckRequest`, `CompleteRequest`, `PrepareStart`, `SetDates`, `WriteWelcomeEmail`, `ReviewWelcomeEmail`, `WaitSendDate`, `SendWelcomeEmail`, `CheckBuddy`, `AssignBuddy`, `WaitDayOne`, `MeetNewHire`, `WaitEndOfWeek`, `AnswerSurvey`, `CheckRating`, `HoldFollowUp`, `SendCancellationNotices` | `Preparation`, four at once, from `PrepareStart` |
| `Preparation` (child) | one part of the preparation: `it`, `facilities`, `payroll`, or `watch` (the deadline, the escalation and a withdrawn offer); ends `confirmed`, `allConfirmed`, `offerWithdrawn` or `cancelledByHead` | `ChoosePart`; IT: `SetUpEquipment`, `ChooseLaptop`, `PlanNextTry`, `WaitNextWorkingDay`; Facilities: `PrepareBadgeAndDesk`; Payroll: `CheckContract`, `ProvideContract`, `RegisterContract`; the teams: `RecordConfirmation`; watch: `SetDeadline`, `WaitConfirmationDeadline`, `DecideEscalation`, `TellEscalationLapsed` | none |

Every leaf is an events table. There are no agent states, so there are no prompts and no stand-ins, and step 5b (a real agent) does not apply: none: no agent states.

## Owner answers

| id | answer | honoured by |
| --- | --- | --- |
| q1 | Both change requests are acted on; after the second rewrite there is no third review: the email is sent and the manager told | `WriteWelcomeEmail` `lastChangeMade` (`changeRounds` at 2) to `WaitSendDate`; `SendWelcomeEmail` writes `outbox/welcome-unapproved.md` when `approved` is false |
| q2 | The send date wins: the latest text goes out as it stands and the manager is told; if People Ops is still writing, it goes out once that is done | the timer on `sendAt` in `ReviewWelcomeEmail` (`sendDateReached`). After late writing, that timer is already due on entry, so the email goes out at once |
| q3 | The escalation lapses once all three confirm: the Head of People is told, the start date is kept; a decision already made stands | `DecideEscalation` reads the decision before `escalationLapsed`; `TellEscalationLapsed` writes the message |
| q4 | The survey has no deadline and no reminder | `AnswerSurvey` has no timer; a decline is asked again |
| q5 | The week ends on the fifth working day, counting day one | `SetDates` (`weekEndAt`), `WaitEndOfWeek` |
| q6 | Public holidays are not working days; with an empty list, Monday to Friday | the parameter `publicHolidays`, read by `SetDeadline`, `SetDates` and `PlanNextTry` |
| q7 | One notice with the reason goes to the hiring manager, IT, Facilities and Payroll; the new hire is told only if the Head of People cancelled; the run ends without waiting | `SendCancellationNotices`, by `cancelReason` |

## Ambiguities and decisions

| the source | reading taken |
| --- | --- |
| "If any of these is missing" | only the five listed fields return the request. A missing buddy or contract file is handled later by its own sentence. A date that is no calendar date, or a laptop other than Mac or Linux, counts as missing |
| "The onboarding is cancelled if the offer is withdrawn": by whom reported | People Ops (assumed), through a form open in every waiting state before day one |
| people declining a step | the source gives no way to refuse, so the step is asked again |
| "moves the start date" | to a real date later than the current one. Its deadline is worked out again and escalates at once if already past. Confirmations already given stand |
| "waiting means IT tries again the next working day" | no limit on tries; the confirmation deadline escalates meanwhile |
| "People Ops assigns one from the team" | after the welcome email and before day one |
| "People Ops writes the welcome email" | a person's step, as no earlier step gives the start time, the reception contact or the schedule |
| "At the end of the week" | the survey opens as the fifth working day begins |
| "goes out three working days before", "five working days before" | the start of that day, at midnight of the office clock (`utcOffset`); a date already past fires at once |
| where messages go | the source gives no addresses: they are parameters, by default the role's name, and a missing one does not return the request |

## Outside resources

| resource | in the library | fake in `fixtures/` |
| --- | --- | --- |
| email | each message is written with `To:` and `Subject:` to `outbox/` in the run's shared data. **The process does not deliver it**: a mail system must send what appears there | none needed: the files are the record |
| laptop supplier, account systems, payroll register | the teams act by hand and report in their forms | none |
| signed contract file | a link or path (`contractFile`) handed to Payroll; the file is not opened | none |

There is no `fixtures/` folder.

## Departures

- **One child process for four parts.** A table's `spawn` names one process, so the three teams and the watch share `Preparation`, which takes its part as a parameter.
- **A withdrawal form can outlast day one.** A rule cannot read the clock. If People Ops is still writing the email or assigning a buddy when day one begins, the form is still open and would still cancel. Its text says it holds only before day one.
- **Limits of the date rules.** Working days are searched within 60 calendar days. `utcOffset` is fixed for a run, so a change to or from summer time shifts a wait by an hour.
- **A test hook in production charts.** With `testStepMs` above 0, every dated wait ignores its calendar date. It defaults to 0 and must stay there in real use.
- **IT's "no" means out of stock.** IT, Facilities and Payroll share one form shape, partly so the generated smoke answers reach all three. Payroll's form therefore has an optional reference field the source does not ask for.

## Findings left

Open, from the Reviewer (all minor, none fixed):

- **Teams are not told of a moved start date.** Forms already open for IT, Facilities and Payroll keep the old date. Fix: a notice to the three teams after `startDateMoved`.
- **`PrepareStart` has no `childFailed` route**, although the analysis routes it to an end `failed`. `Preparation` has only forms, waits and messages, so a failure would be an engine fault, which the engine's rules say fails the run. Fix: route it, with its `MAPPING.md` row.
- **Invented wording in the cancellation messages**: "the plans for the first week" to the hiring manager, "People Ops will contact you" to the new hire. Fix: neutral wording, no promise.
- **`testStepMs` is a start parameter of both processes** (see Departures). Fix: remove it once no path needs it.
- **Branches never run** (see Untested). Fix: hand paths with their own parameters.

Contested, from the check:

- **`GAP` on `PrepareStart`**: the cases hold children still pending, which the join must wait for, or done without an end, which a finished `Preparation` does not give.
- **`NO CASE` and `GAP` on `WaitEndOfWeek` and `WaitNextWorkingDay`**: their event comes from the timer. The rule is `false` on purpose and only declares the event.
- **Smoke `cancelled-4`, `-6`, `-10`** (refused): the generator answers two forms of one state at once, and the first answer closes the second form.
- **Smoke `cancelled-2`, `-11`**: they want `lastChangeMade` on the first visit, which needs two earlier change requests.
- **Smoke `cancelled-3`, `-13`**: they need a request without a buddy, but all generated paths share one parameter set, which names one.
- **Smoke `cancelled`, `cancelled-8`**: they need an incomplete request, but the shared set is complete.
- **Smoke `cancelled-7`, `-9`**: the generator gives no answer for the withdrawal or escalation form of the watch.
- **Smoke `complete-2`, `-3`, `-4`**: the generated rating is 1, which rightly opens a follow-up the path does not expect.
- **28 `NEEDED` data-flow crossings**: this role writes no path files. The data-flow check finds every required read produced on every route, but no path checks the values where they are used.

## Untested

- **Never run end to end**, judged only from the charts and the route and rule checks: a withdrawal or the Head of People's cancellation during `PrepareStart`, a moved start date, a lapsed escalation, a returned request, an assigned buddy, the second change round. The Reviewer tried to run hand paths, but the permission mode denied it.
- **What the passing smoke paths show**: `complete` through an unapproved email and a follow-up; `cancelled` by a withdrawal while waiting for the send date (`cancelled-5`) and for day one (`cancelled-12`).
- **Calendar dates in a run**: smoke paths use `testStepMs`. The Designer evaluated the charts' date expressions separately with the CEL library, over weekends, holidays and offsets, and they gave the expected days.
- **Real outside systems**: delivery of the `outbox/` messages, and whether addresses resolve.
- **Agent content**: none, as there are no agent states.

Disclosure: while designing, a text search printed a few lines of an earlier result for this same scenario (`evals/runs/C1/s8-onboarding/RESULT.md`). That folder and the scenario's `expectations.md` were not opened, and the design does not follow them.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (Onboarding 40 pairs, 16 covering routes; Preparation 32 pairs, 12 covering routes)
cases: 5 finding(s) (31 table leaves, 13812 cases, 12 from cases.json)
  unreached Onboarding/WaitEndOfWeek: rule 1 (weekEnded) never holds in 6 cases
  unreached Preparation/WaitNextWorkingDay: rule 1 (nextWorkingDay) never holds in 6 cases
paths-needed: 28 crossings, 28 no path checks
dataflow: ok (123 required reads checked on every route)
covering routes of Onboarding (16; 17 smoke paths):
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:written → ReviewWelcomeEmail:sendDateReached → SendWelcomeEmail:sent → CheckBuddy:named → WaitDayOne:dayOne → MeetNewHire:met → WaitEndOfWeek:weekEnded → AnswerSurvey:answered → CheckRating:followUpNeeded → HoldFollowUp:reask → HoldFollowUp:complete
  CheckRequest:returned → CompleteRequest:completed → CheckRequest:returned → CompleteRequest:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:lastChangeMade → WaitSendDate:sendDateReached → SendWelcomeEmail:sent → CheckBuddy:named → WaitDayOne:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:written → ReviewWelcomeEmail:sendDateReached → SendWelcomeEmail:sent → CheckBuddy:notNamed → AssignBuddy:reask → AssignBuddy:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:reask → WriteWelcomeEmail:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:written → ReviewWelcomeEmail:approved → WaitSendDate:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:written → ReviewWelcomeEmail:reask → ReviewWelcomeEmail:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:written → ReviewWelcomeEmail:sendDateReached → SendWelcomeEmail:sent → CheckBuddy:named → WaitDayOne:dayOne → MeetNewHire:reask → MeetNewHire:met → WaitEndOfWeek:weekEnded → AnswerSurvey:answered → CheckRating:complete
  CheckRequest:complete → PrepareStart:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:returned → CompleteRequest:reask → CompleteRequest:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:cancelledByHead → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:written → ReviewWelcomeEmail:changesRequested → WriteWelcomeEmail:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:lastChangeMade → WaitSendDate:reask → WaitSendDate:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:written → ReviewWelcomeEmail:sendDateReached → SendWelcomeEmail:sent → CheckBuddy:named → WaitDayOne:reask → WaitDayOne:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:written → ReviewWelcomeEmail:sendDateReached → SendWelcomeEmail:sent → CheckBuddy:notNamed → AssignBuddy:assigned → WaitDayOne:offerWithdrawn → SendCancellationNotices:cancelled
  CheckRequest:complete → PrepareStart:allConfirmed → SetDates:datesSet → WriteWelcomeEmail:written → ReviewWelcomeEmail:sendDateReached → SendWelcomeEmail:sent → CheckBuddy:named → WaitDayOne:dayOne → MeetNewHire:met → WaitEndOfWeek:weekEnded → AnswerSurvey:reask → AnswerSurvey:answered → CheckRating:complete
rule cases (one per leaf and event):
  Onboarding/CheckRequest:returned ← {"newHire":"","role":"","team":"","startDate":"","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z","newHireEmail":"new hire","mana
  Onboarding/CheckRequest:complete ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"2027-03-01","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOf
  Onboarding/CompleteRequest:reask ← withdrawRequest declined; request declined
  Onboarding/CompleteRequest:offerWithdrawn ← withdrawRequest answered {"offer":"withdrawn"}; request answered {"newHire":"x, y","role":"x","team":"","startDate":"","laptop":"Mac"}
  Onboarding/CompleteRequest:completed ← withdrawRequest none; request answered {"newHire":"x","role":"  ","team":"","startDate":"","laptop":"Mac"}
  Onboarding/PrepareStart:allConfirmed ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z",
  Onboarding/PrepareStart:offerWithdrawn ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z",
  Onboarding/PrepareStart:cancelledByHead ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z",
  Onboarding/SetDates:datesSet ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"2027-03-01","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOf
  Onboarding/WriteWelcomeEmail:reask ← withdrawWriting declined; welcome answered {"startTime":"x","reception":"x","schedule":"x","extra":""}
  Onboarding/WriteWelcomeEmail:offerWithdrawn ← withdrawWriting answered {"offer":"withdrawn"}; welcome answered {"startTime":"  ","reception":"  ","schedule":"x","extra":""}
  Onboarding/WriteWelcomeEmail:written ← withdrawWriting none; welcome answered {"startTime":"x, y","reception":"x, y","schedule":"x","extra":""}
  Onboarding/WriteWelcomeEmail:lastChangeMade ← withdrawWriting none; welcome answered {"startTime":"x, y","reception":"x, y","schedule":"x","extra":""}
  Onboarding/ReviewWelcomeEmail:offerWithdrawn ← withdrawReview answered {"offer":"withdrawn"}; review answered {"decision":"approve","changes":""}
  Onboarding/ReviewWelcomeEmail:reask ← withdrawReview declined; review answered {"decision":"approve","changes":""}
  Onboarding/ReviewWelcomeEmail:approved ← withdrawReview none; review answered {"decision":"approve","changes":""}
  Onboarding/ReviewWelcomeEmail:sendDateReached ← withdrawReview none; review expired
  Onboarding/ReviewWelcomeEmail:changesRequested ← withdrawReview none; review answered {"decision":"askForChanges","changes":"x"}
  Onboarding/WaitSendDate:offerWithdrawn ← withdrawSending answered {"offer":"withdrawn"}
  Onboarding/WaitSendDate:reask ← withdrawSending declined
  Onboarding/WaitSendDate:sendDateReached ← withdrawSending expired
  Onboarding/SendWelcomeEmail:sent ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"2027-03-01","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOf
  Onboarding/CheckBuddy:notNamed ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"2027-03-01","laptop":"Mac","buddy":"","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset
  Onboarding/CheckBuddy:named ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"2027-03-01","laptop":"Mac","buddy":"x","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffse
  Onboarding/AssignBuddy:offerWithdrawn ← withdrawBuddy answered {"offer":"withdrawn"}; buddyChoice answered {"buddy":"x"}
  Onboarding/AssignBuddy:reask ← withdrawBuddy declined; buddyChoice answered {"buddy":"x"}
  Onboarding/AssignBuddy:assigned ← withdrawBuddy none; buddyChoice answered {"buddy":"x"}
  Onboarding/WaitDayOne:offerWithdrawn ← withdrawBeforeDayOne answered {"offer":"withdrawn"}
  Onboarding/WaitDayOne:reask ← withdrawBeforeDayOne declined
  Onboarding/WaitDayOne:dayOne ← withdrawBeforeDayOne expired
  Onboarding/MeetNewHire:met ← meeting answered {"meeting":"met"}
  Onboarding/MeetNewHire:reask ← meeting declined
  Onboarding/AnswerSurvey:answered ← survey answered {"rating":1,"comment":"x"}
  Onboarding/AnswerSurvey:reask ← survey declined
  Onboarding/CheckRating:complete ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"2027-03-01","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOf
  Onboarding/CheckRating:followUpNeeded ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"2027-03-01","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOf
  Onboarding/HoldFollowUp:complete ← followUp answered {"followUp":"held"}
  Onboarding/HoldFollowUp:reask ← followUp declined
  Onboarding/SendCancellationNotices:cancelled ← {"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"2027-03-01","laptop":"Mac","buddy":"Noor","contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOf
  Preparation/ChoosePart:equipment ← {"contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"
  Preparation/ChoosePart:watch ← {"contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"
  Preparation/ChoosePart:workplace ← {"contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"
  Preparation/ChoosePart:contract ← {"contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"
  Preparation/SetUpEquipment:reask ← confirmation answered {"done":true,"reference":""}
  Preparation/SetUpEquipment:outOfStock ← confirmation answered {"done":false,"reference":""}
  Preparation/SetUpEquipment:confirmed ← confirmation answered {"done":true,"reference":"x"}
  Preparation/ChooseLaptop:otherModelPicked ← laptopChoice answered {"choice":"otherModel"}
  Preparation/ChooseLaptop:reask ← laptopChoice declined
  Preparation/ChooseLaptop:waitChosen ← laptopChoice answered {"choice":"wait"}
  Preparation/PlanNextTry:planned ← {"contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"
  Preparation/PrepareBadgeAndDesk:reask ← confirmation answered {"done":true,"reference":""}
  Preparation/PrepareBadgeAndDesk:confirmed ← confirmation answered {"done":true,"reference":"x"}
  Preparation/CheckContract:missing ← {"contractFile":"","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"2
  Preparation/CheckContract:attached ← {"contractFile":"x","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"Platform","startDate":"
  Preparation/ProvideContract:provided ← contract answered {"contractFile":"x"}
  Preparation/ProvideContract:reask ← contract declined
  Preparation/RegisterContract:confirmed ← confirmation answered {"done":true,"reference":""}
  Preparation/RegisterContract:reask ← confirmation answered {"done":false,"reference":""}
  Preparation/RecordConfirmation:confirmed ← {"contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"
  Preparation/SetDeadline:deadlineSet ← {"contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"
  Preparation/WaitConfirmationDeadline:offerWithdrawn ← withdrawPreparation answered {"offer":"withdrawn"}
  Preparation/WaitConfirmationDeadline:reask ← withdrawPreparation declined
  Preparation/WaitConfirmationDeadline:deadlineReached ← withdrawPreparation expired
  Preparation/WaitConfirmationDeadline:allConfirmed ← withdrawPreparation open
  Preparation/DecideEscalation:offerWithdrawn ← withdrawEscalation answered {"offer":"withdrawn"}; escalation answered {"decision":"moveStartDate","newStartDate":""}
  Preparation/DecideEscalation:reask ← withdrawEscalation declined; escalation answered {"decision":"moveStartDate","newStartDate":""}
  Preparation/DecideEscalation:cancelledByHead ← withdrawEscalation none; escalation answered {"decision":"cancelOnboarding","newStartDate":""}
  Preparation/DecideEscalation:startDateMoved ← withdrawEscalation open; escalation answered {"decision":"moveStartDate","newStartDate":"2027-03-15"}
  Preparation/DecideEscalation:escalationLapsed ← withdrawEscalation open; escalation open
  Preparation/TellEscalationLapsed:allConfirmed ← {"contractFile":"contracts/ada-moreau.pdf","publicHolidays":["2027-02-24"],"utcOffset":"Z","headOfPeopleEmail":"Head of People","testStepMs":5000,"newHire":"Ada Moreau","role":"Data engineer","team":"
smoke: 17 path(s) generated: smoke-Onboarding-complete, smoke-Onboarding-cancelled, smoke-Onboarding-cancelled-2, smoke-Onboarding-cancelled-3, smoke-Onboarding-cancelled-4, smoke-Onboarding-cancelled-5, smoke-Onboarding-cancelled-6, smoke-Onboarding-complete-2, smoke-Onboarding-cancelled-7, smoke-Onboarding-cancelled-8, smoke-Onboarding-cancelled-9, smoke-Onboarding-cancelled-10, smoke-Onboarding-cancelled-11, smoke-Onboarding-cancelled-12, smoke-Onboarding-cancelled-13, smoke-Onboarding-complete-3, smoke-Onboarding-complete-4
  NEEDED      Onboarding: var missingFields (CheckRequest → CompleteRequest): no path checks it where it is used
  NEEDED      Onboarding: var cancelReason (CompleteRequest, PrepareStart, WriteWelcomeEmail, ReviewWelcomeEmail, WaitSendDate, AssignBuddy, WaitDayOne → SendCancellationNotices): no path checks it where it is used
  NEEDED      Onboarding: var newHire (CompleteRequest → CheckRequest, SendCancellationNotices): no path checks it where it is used
  NEEDED      Onboarding: var role (CompleteRequest → CheckRequest): no path checks it where it is used
  NEEDED      Onboarding: var team (CompleteRequest → CheckRequest): no path checks it where it is used
  NEEDED      Onboarding: var startDate (CompleteRequest, PrepareStart → CheckRequest, SetDates, WriteWelcomeEmail, ReviewWelcomeEmail, WaitSendDate, AssignBuddy, WaitDayOne, MeetNewHire): no path checks it where it is used
  NEEDED      Onboarding: var laptop (CompleteRequest → CheckRequest): no path checks it where it is used
  NEEDED      Onboarding: var deskNumber (PrepareStart → WriteWelcomeEmail): no path checks it where it is used
  NEEDED      Onboarding: var sendAt (SetDates → ReviewWelcomeEmail, WaitSendDate): no path checks it where it is used
  NEEDED      Onboarding: var dayOneAt (SetDates → WaitDayOne): no path checks it where it is used
  NEEDED      Onboarding: var weekEndAt (SetDates → WaitEndOfWeek): no path checks it where it is used
  NEEDED      Onboarding: var approved (SetDates, ReviewWelcomeEmail → SendWelcomeEmail): no path checks it where it is used
REFUSED    smoke-Onboarding-cancelled-10 (refused: gone: surface deleted: an answer breaks the form's schema)
NOT ENDED  smoke-Onboarding-cancelled-11 (expected cancelled; waits on nothing: Onboarding/MeetNewHire)
PASS       smoke-Onboarding-cancelled-12 (cancelled)
FAIL       smoke-Onboarding-cancelled-13 (route CheckBuddy:notNamed: not found after SendWelcomeEmail;route AssignBuddy:assigned: not found after SendWelcomeEmail;visits AssignBuddy: 0, expected 1)
FAIL       smoke-Onboarding-cancelled-2 (route WriteWelcomeEmail:lastChangeMade: not found after SetDates;route WaitSendDate:sendDateReached: not found after SetDates;route !ReviewWelcomeEmail: entered)
NOT ENDED  smoke-Onboarding-cancelled-3 (expected cancelled; waits on nothing: Onboarding/MeetNewHire)
REFUSED    smoke-Onboarding-cancelled-4 (refused: gone: surface deleted: an answer breaks the form's schema)
PASS       smoke-Onboarding-cancelled-5 (cancelled)
REFUSED    smoke-Onboarding-cancelled-6 (refused: gone: surface deleted: an answer breaks the form's schema)
NOT ENDED  smoke-Onboarding-cancelled-7 (expected cancelled; waits on nothing: Onboarding/WriteWelcomeEmail)
NOT ENDED  smoke-Onboarding-cancelled-8 (expected cancelled; waits on nothing: Onboarding/WriteWelcomeEmail)
NOT ENDED  smoke-Onboarding-cancelled-9 (expected cancelled; waits on nothing: Onboarding/WriteWelcomeEmail)
NOT ENDED  smoke-Onboarding-cancelled (expected cancelled; waits on nothing: Onboarding/WriteWelcomeEmail)
NOT ENDED  smoke-Onboarding-complete-2 (expected complete; waits on nothing: Onboarding/HoldFollowUp)
NOT ENDED  smoke-Onboarding-complete-3 (expected complete; waits on nothing: Onboarding/HoldFollowUp)
NOT ENDED  smoke-Onboarding-complete-4 (expected complete; it waits on a form: form followUp (root/HoldFollowUp/followUp) is open and the path has no answer left for it)
PASS       smoke-Onboarding-complete (complete)
mapping: ok
hard: 0
advisory: 19
  RULE/GAP: RULE  GAP         Onboarding/PrepareStart: 120 of 937 cases match no rule with every form answered and no re-ask, e.g. startDate=""; children done
  RULE/NO: RULE  NO CASE     Onboarding/WaitEndOfWeek: weekEnded: no case makes its rule hold (when false)
  RULE/GAP: RULE  GAP         Onboarding/WaitEndOfWeek: 6 of 6 cases match no rule with every form answered and no re-ask, e.g. no input
  RULE/NO: RULE  NO CASE     Preparation/WaitNextWorkingDay: nextWorkingDay: no case makes its rule hold (when false)
  RULE/GAP: RULE  GAP         Preparation/WaitNextWorkingDay: 6 of 6 cases match no rule with every form answered and no re-ask, e.g. no input
  smoke: REFUSED    smoke-Onboarding-cancelled-10 (refused: gone: surface deleted: an answer breaks the form's schema) (logs/check/smoke-Onboarding-cancelled-10.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled-11 (expected cancelled; waits on nothing: Onboarding/MeetNewHire) (logs/check/smoke-Onboarding-cancelled-11.txt)
  smoke: FAIL       smoke-Onboarding-cancelled-13 (route CheckBuddy:notNamed: not found after SendWelcomeEmail;route AssignBuddy:assigned: not found after SendWelcomeEmail;visits AssignBuddy: 0, expected 1) (logs/check/smoke-Onboarding-cancelled-13.txt)
  smoke: FAIL       smoke-Onboarding-cancelled-2 (route WriteWelcomeEmail:lastChangeMade: not found after SetDates;route WaitSendDate:sendDateReached: not found after SetDates;route !ReviewWelcomeEmail: entered) (logs/check/smoke-Onboarding-cancelled-2.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled-3 (expected cancelled; waits on nothing: Onboarding/MeetNewHire) (logs/check/smoke-Onboarding-cancelled-3.txt)
  smoke: REFUSED    smoke-Onboarding-cancelled-4 (refused: gone: surface deleted: an answer breaks the form's schema) (logs/check/smoke-Onboarding-cancelled-4.txt)
  smoke: REFUSED    smoke-Onboarding-cancelled-6 (refused: gone: surface deleted: an answer breaks the form's schema) (logs/check/smoke-Onboarding-cancelled-6.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled-7 (expected cancelled; waits on nothing: Onboarding/WriteWelcomeEmail) (logs/check/smoke-Onboarding-cancelled-7.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled-8 (expected cancelled; waits on nothing: Onboarding/WriteWelcomeEmail) (logs/check/smoke-Onboarding-cancelled-8.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled-9 (expected cancelled; waits on nothing: Onboarding/WriteWelcomeEmail) (logs/check/smoke-Onboarding-cancelled-9.txt)
  smoke: NOT ENDED  smoke-Onboarding-cancelled (expected cancelled; waits on nothing: Onboarding/WriteWelcomeEmail) (logs/check/smoke-Onboarding-cancelled.txt)
  smoke: NOT ENDED  smoke-Onboarding-complete-2 (expected complete; waits on nothing: Onboarding/HoldFollowUp) (logs/check/smoke-Onboarding-complete-2.txt)
  smoke: NOT ENDED  smoke-Onboarding-complete-3 (expected complete; waits on nothing: Onboarding/HoldFollowUp) (logs/check/smoke-Onboarding-complete-3.txt)
  smoke: NOT ENDED  smoke-Onboarding-complete-4 (expected complete; it waits on a form: form followUp (root/HoldFollowUp/followUp) is open and the path has no answer left for it) (logs/check/smoke-Onboarding-complete-4.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor Person
  participant Shared as Run's shared data
  participant Preparation as Preparation
  Onboarding->>Person: CompleteRequest: asks request
  Person-->>Onboarding: answers request
  Onboarding->>Person: CompleteRequest: asks withdrawRequest
  Person-->>Onboarding: answers withdrawRequest
  Shared-->>Onboarding: PrepareStart reads facilities/confirmed.txt
  Shared-->>Onboarding: PrepareStart reads watch/start-date.txt
  loop each item of constants.parts
    Onboarding->>+Preparation: PrepareStart spawns Preparation (part, newHire, role, team, startDate, laptop, contractFile, publicHolidays, utcOffset, headOfPeopleEmail, testStepMs)
      Preparation->>Person: SetUpEquipment: asks confirmation
      Person-->>Preparation: answers confirmation
      Preparation->>Person: PrepareBadgeAndDesk: asks confirmation
      Person-->>Preparation: answers confirmation
      Preparation->>Shared: SetDeadline writes */start-date.txt
      Preparation->>Shared: RecordConfirmation writes */confirmed.txt
      Preparation->>Person: ChooseLaptop: asks laptopChoice
      Person-->>Preparation: answers laptopChoice
      Preparation->>Person: RegisterContract: asks confirmation
      Person-->>Preparation: answers confirmation
      Preparation->>Person: ProvideContract: asks contract
      Person-->>Preparation: answers contract
      Preparation->>Person: WaitConfirmationDeadline: asks withdrawPreparation
      Person-->>Preparation: answers withdrawPreparation
      Shared-->>Preparation: WaitConfirmationDeadline reads facilities/confirmed.txt
      Shared-->>Preparation: WaitConfirmationDeadline reads it/confirmed.txt
      Shared-->>Preparation: WaitConfirmationDeadline reads payroll/confirmed.txt
      Preparation->>Person: DecideEscalation: asks escalation
      Person-->>Preparation: answers escalation
      Preparation->>Person: DecideEscalation: asks withdrawEscalation
      Person-->>Preparation: answers withdrawEscalation
      Shared-->>Preparation: DecideEscalation reads facilities/confirmed.txt
      Shared-->>Preparation: DecideEscalation reads it/confirmed.txt
      Shared-->>Preparation: DecideEscalation reads payroll/confirmed.txt
      Preparation->>Shared: TellEscalationLapsed writes outbox/*-escalation-lapsed.md
      Note over Preparation: again: PrepareBadgeAndDesk —confirmed→ RecordConfirmation
      Note over Preparation: again: ChooseLaptop —otherModelPicked→ SetUpEquipment
      Note over Preparation: again: RegisterContract —confirmed→ RecordConfirmation
      Note over Preparation: again: ProvideContract —provided→ CheckContract
      Note over Preparation: again: DecideEscalation —startDateMoved→ SetDeadline
      Note over Preparation: again: WaitNextWorkingDay —nextWorkingDay→ SetUpEquipment
    Preparation-->>-Onboarding: confirmed | allConfirmed | offerWithdrawn | cancelledByHead (PrepareStart joins)
  end
  Onboarding->>Shared: SendCancellationNotices writes outbox/cancellation.md
  Onboarding->>Shared: SendCancellationNotices writes outbox/cancellation-new-hire.md
  Onboarding->>Person: WriteWelcomeEmail: asks welcome
  Person-->>Onboarding: answers welcome
  Onboarding->>Person: WriteWelcomeEmail: asks withdrawWriting
  Person-->>Onboarding: answers withdrawWriting
  Onboarding->>Person: ReviewWelcomeEmail: asks review
  Person-->>Onboarding: answers review
  Onboarding->>Person: ReviewWelcomeEmail: asks withdrawReview
  Person-->>Onboarding: answers withdrawReview
  Onboarding->>Person: WaitSendDate: asks withdrawSending
  Person-->>Onboarding: answers withdrawSending
  Onboarding->>Shared: SendWelcomeEmail writes outbox/welcome-email.md
  Onboarding->>Shared: SendWelcomeEmail writes outbox/welcome-unapproved.md
  Onboarding->>Person: WaitDayOne: asks withdrawBeforeDayOne
  Person-->>Onboarding: answers withdrawBeforeDayOne
  Onboarding->>Person: AssignBuddy: asks buddyChoice
  Person-->>Onboarding: answers buddyChoice
  Onboarding->>Person: AssignBuddy: asks withdrawBuddy
  Person-->>Onboarding: answers withdrawBuddy
  Onboarding->>Person: MeetNewHire: asks meeting
  Person-->>Onboarding: answers meeting
  Onboarding->>Person: AnswerSurvey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: HoldFollowUp: asks followUp
  Person-->>Onboarding: answers followUp
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: again: PrepareStart —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: PrepareStart —cancelledByHead→ SendCancellationNotices
  Note over Onboarding: again: WriteWelcomeEmail —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: ReviewWelcomeEmail —approved→ WaitSendDate
  Note over Onboarding: again: ReviewWelcomeEmail —changesRequested→ WriteWelcomeEmail
  Note over Onboarding: again: ReviewWelcomeEmail —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: WaitSendDate —sendDateReached→ SendWelcomeEmail
  Note over Onboarding: again: WaitSendDate —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: WaitDayOne —offerWithdrawn→ SendCancellationNotices
  Note over Onboarding: again: AssignBuddy —assigned→ WaitDayOne
  Note over Onboarding: again: AssignBuddy —offerWithdrawn→ SendCancellationNotices
```

## Review

Verdict: `accepted`.

- **design** No run exercised a withdrawal or the Head of People's cancellation during PrepareStart, a moved start date, a lapsed escalation, a returned request, an assigned buddy or the second change round. The generated smoke paths for these fail for generator reasons; the Designer's explanations are fair. The review judged these branches from the charts only: an attempt to run hand paths was denied by the permission mode. Fix: Add hand paths under paths/ for these branches, with their own parameters and a testStepMs long enough or short enough to reach the deadline as intended. (minor)
- **design** After the Head of People moves the start date, IT, Facilities and Payroll are not told. Preparation/SetUpEquipment, PrepareBadgeAndDesk and RegisterContract already open keep the old date in their messages, and the other children keep the old startDate parameter. Fix: In the watch part, after startDateMoved, write an outbox notice of the new date to the three teams, or say in the team messages that the date may have moved. (minor)
- **design** Onboarding/PrepareStart has no childFailed transition, although analysis.md routes childFailed to the end failed. A failed Preparation child is left to the engine's handling of an unrouted event. Fix: Add ["PrepareStart","childFailed",""] and the matching MAPPING.md row. (minor)
- **design** Onboarding/SendCancellationNotices adds wording that neither the source nor the owner gives: the hiring manager is asked to reverse 'the plans for the first week', and the new hire is told 'People Ops will contact you'. Fix: Drop the promise of contact, and word the hiring manager's line neutrally ('your own part'). (minor)
- **design** The test hook testStepMs is a start parameter of both production processes. With a value above 0, every dated wait ignores its calendar date. It defaults to 0. Fix: Keep it named in the report, or remove it once the paths no longer need it. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 19 advisory finding(s).
