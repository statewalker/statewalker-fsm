# MAPPING: New hire onboarding

One run of `Onboarding` is one new employee. `Preparation` is its child: four run at the same time, one per part (IT, Facilities, Payroll, and the watch over the deadline and the offer). "qN" is the owner's answer N in the analysis; "(assumed)" is a reading the source does not state.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | the start parameters `newHire`, `role`, `team`, `startDate`, `laptop` (and `buddy`, `contractFile` when given) | the start of the run |
| "If any of these is missing, People Ops returns the request with a note saying what is missing" | `Onboarding/CheckRequest` | a decision from data; the note is `missingFields`. A date that is no calendar date and a laptop other than Mac or Linux count as missing (assumed) |
| "and the manager completes it" | `Onboarding/CompleteRequest` | a person's step showing the note; what was given stays |
| "Three things then happen in parallel, each owned by a different team" | `Onboarding/PrepareStart`, child `Preparation`; `Preparation/ChoosePart` (engine) takes the part | a parallel group and its join |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop" | `Preparation/SetUpEquipment` | a person's step with IT's two outcomes: yes with the asset tag once the laptop is ordered and the accounts are created, or no when the laptop is out of stock |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `Preparation/ChooseLaptop` | a person's choice |
| "waiting means IT tries again the next working day" | `Preparation/PlanNextTry` (engine: the date), `WaitNextWorkingDay` | code, then a wait |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `Preparation/PrepareBadgeAndDesk` | a person's step |
| "Payroll needs the signed contract file" | `Preparation/CheckContract` | a decision from data |
| "if it is not attached, Payroll asks People Ops for it" | `Preparation/ProvideContract` | a person's step |
| "Payroll registers the contract" | `Preparation/RegisterContract` | a person's step |
| "When all three have confirmed" | `Preparation/RecordConfirmation` (engine: publishes each confirmation), `Onboarding/PrepareStart` (the join) | code, a join |
| "If any of the three teams has not confirmed five working days before the start date" | `Preparation/SetDeadline` (engine: the date), `WaitConfirmationDeadline` | code, then a wait |
| "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `Preparation/DecideEscalation` | a person's choice, told which teams are missing; the teams' parts stay open meanwhile |
| q3: once all three confirmed "the escalation lapses, the Head of People is told, the start date is kept" | `Preparation/TellEscalationLapsed` | code: a message |
| (engine) the send date, day one and the end of the week follow from the date that holds | `Onboarding/SetDates` | code |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `Onboarding/WriteWelcomeEmail` | a person's step: the facts come from People Ops, so no agent writes it |
| "The manager reviews it and either approves it or asks for changes" | `Onboarding/ReviewWelcomeEmail` | a person's choice with text, ended by the send date (q2) |
| "The welcome email goes out three working days before the start date" | `Onboarding/WaitSendDate`, `SendWelcomeEmail` | a wait, then code: a message |
| "after that People Ops sends it as it stands and tells the manager" | `Onboarding/SendWelcomeEmail` | code: a second message when `approved` is false |
| "the buddy (named by the manager in the request)" | `Onboarding/CheckBuddy` | a decision from data |
| "If no buddy was named, People Ops assigns one from the team" | `Onboarding/AssignBuddy` | a person's step, before day one, so the buddy can meet the new hire on it |
| "On day one, the buddy … meets the new hire" | `Onboarding/WaitDayOne`, `MeetNewHire` | a wait, a person's step |
| "At the end of the week, the new hire answers a short survey (1–5 rating and a comment)" | `Onboarding/WaitEndOfWeek`, `AnswerSurvey` | a wait (the fifth working day, counting day one: q5), a person's step without a deadline (q4) |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `Onboarding/CheckRating`, `HoldFollowUp` | a decision from data, a person's step |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | the form `withdraw…` of every state waiting on a person or a date before day one: `CompleteRequest`, `WriteWelcomeEmail`, `ReviewWelcomeEmail`, `WaitSendDate`, `AssignBuddy`, `WaitDayOne`, and for the whole of `PrepareStart` the watch's `WaitConfirmationDeadline` and `DecideEscalation` | a cancel at any point; People Ops reports it (assumed) |
| q7: one notice with the reason to the four, the new hire told only when the Head of People cancelled | `Onboarding/SendCancellationNotices` | code: messages |
| "Owner: People Operations" | out of scope: names the document's owner; it is why People Ops reports a withdrawal | |
| "Use this checklist for every new employee" | out of scope: starting one run per employee is the caller's act | |

## Required contents

| list | carried by |
| --- | --- |
| request: name, role, team, start date, laptop choice | `CheckRequest`'s rule, one line per field in the note |
| accounts: email, chat, code hosting | `SetUpEquipment`'s form message; `done` must be true to confirm |
| welcome email: start time, desk number, who to ask for at reception, first-week schedule | `WriteWelcomeEmail`'s three required fields, and `deskNumber` put in by its rule |
| survey: rating 1 to 5, comment | `AnswerSurvey`'s form: both required, the rating bounded |

## Done when, otherwise

| row | route |
| --- | --- |
| a team is done when it confirms: asset tag and accounts, desk number, contract registered | the rules of `SetUpEquipment`, `PrepareBadgeAndDesk`, `RegisterContract` on one form, `confirmation` (done, and a reference: the asset tag or the desk number); an answer without them is asked again |
| a request still missing a field after it was completed | `CheckRequest` `returned` again |
| the start date moved | `DecideEscalation` `startDateMoved` to `SetDeadline`: a new deadline; the new date must be later than the current one, else asked again. A deadline already past escalates again at once |
| all three confirm while the Head of People is deciding | `escalationLapsed`; a decision already given is read first and stands (q3) |
| the send date comes while the manager reviews | `ReviewWelcomeEmail` `sendDateReached`: sent as it stands, the manager told (q2) |
| the send date comes while People Ops writes | the form stays; once written, the next state's timer is already due, so the email goes out at once, unapproved (q2) |
| a person declines a step | the source gives no way to refuse, so `reask`: the same step is asked again (assumed) |
| a withdrawal form is declined | the offer stands: `reask`, the same wait goes on |

## Two sentences on one case

| sentences | order chosen |
| --- | --- |
| "at most two rounds; after that People Ops sends it as it stands" and the review after each text | the second change is made, then no third review: `lastChangeMade` (q1) |
| "either approves it or asks for changes" and "goes out three working days before the start date" | the send date wins (q2) |
| "If any of these is missing, People Ops returns the request" and "if no buddy was named" / "if it is not attached" | the more specific sentences: a missing buddy or contract file never returns the request |
| "who either moves the start date or cancels" and "When all three have confirmed" | the confirmations end an open decision (q3) |

## Ends

| end | what must hold |
| --- | --- |
| `complete` | three confirmations; the welcome email sent; the buddy met the new hire; the survey is in; the follow-up held when the rating is 2 or below |
| `cancelled` | the reason is in the notice to the hiring manager, IT, Facilities and Payroll; the new hire has a message only when the Head of People cancelled; leaving a state closes its forms, timers and children. The undoing is not tracked (q7) |

A part cannot fail by itself: `Preparation` holds forms, waits and messages only. An engine fault in one fails the run, so no `childFailed` is drawn.

## Loops

| loop | ended by |
| --- | --- |
| `CheckRequest`, `CompleteRequest` | a complete request, or a withdrawal |
| `SetUpEquipment`, `ChooseLaptop`, (`PlanNextTry`, `WaitNextWorkingDay`) | IT, when a laptop can be ordered; the deadline escalates meanwhile |
| `CheckContract`, `ProvideContract` | the file; the deadline escalates meanwhile |
| `SetDeadline`, `WaitConfirmationDeadline`, `DecideEscalation` | the last confirmation, or a cancellation |
| `WriteWelcomeEmail`, `ReviewWelcomeEmail` | an approval, two change rounds (`changeRounds`), or the send date |

## Waits

| wait | until |
| --- | --- |
| `WaitConfirmationDeadline` | five working days before the start date, `deadlineAt` |
| `WaitNextWorkingDay` | the next working day, `nextTryAt` |
| `ReviewWelcomeEmail`, `WaitSendDate` | three working days before the start date, `sendAt` |
| `WaitDayOne` | the start date, `dayOneAt` |
| `WaitEndOfWeek` | the fifth working day counting day one, `weekEndAt` |

A working day is Monday to Friday and not in `publicHolidays` (q6). A day begins at midnight of the office clock (`utcOffset`). A date already past fires at once. `testStepMs` (default 0) shortens the waits in tests only.

## Outside

| resource | how |
| --- | --- |
| email | the process writes each message, with its `To:` and `Subject:`, to `outbox/` in the run's shared data; a mail system sends what appears there. The addresses are parameters, by default the role's name |
| laptop supplier, account systems, payroll register | the teams act by hand and report in their forms |
| signed contract file | a link or a path handed to Payroll |

No agent state, so no prompts, no stand-ins and no fakes.

## Departures

- A table's `spawn` names one process, so the three teams and the watch are one child process, `Preparation`, whose first state takes the part.
- A rule cannot read the clock. When People Ops is still writing the email or assigning a buddy after day one has begun, the withdrawal form is still open there; its text says it holds only before day one.
- "At the end of the week" opens the survey as the fifth working day begins, not at its closing hour, which the source does not give.
- Working days are searched within 60 calendar days of the start date.
- `utcOffset` is fixed for a run: a change to or from summer time shifts a wait by an hour.

## Cast

| role | states | sends |
| --- | --- | --- |
| hiring manager (starts the run) | `CompleteRequest`, `PrepareStart`, `ChooseLaptop`, `ReviewWelcomeEmail` | `completed`, `otherModelPicked`, `waitChosen`, `approved`, `changesRequested` |
| People Ops | `CheckRequest`, `PrepareStart`, `ChoosePart`, `PlanNextTry`, `ProvideContract`, `RecordConfirmation`, `SetDeadline`, `WaitConfirmationDeadline`, `DecideEscalation`, `TellEscalationLapsed`, `SetDates`, `WriteWelcomeEmail`, `WaitSendDate`, `SendWelcomeEmail`, `CheckBuddy`, `AssignBuddy`, `WaitDayOne`, `WaitEndOfWeek`, `CheckRating`, `HoldFollowUp`, `SendCancellationNotices` | `provided`, `written`, `lastChangeMade`, `assigned`, `offerWithdrawn`, `complete` (`HoldFollowUp`) |
| IT | `PrepareStart`, `SetUpEquipment`, `WaitNextWorkingDay` | `confirmed` (`SetUpEquipment`), `outOfStock` |
| Facilities | `PrepareStart`, `PrepareBadgeAndDesk` | `confirmed` (`PrepareBadgeAndDesk`) |
| Payroll | `PrepareStart`, `CheckContract`, `RegisterContract` | `confirmed` (`RegisterContract`) |
| Head of People | `PrepareStart`, `DecideEscalation` | `startDateMoved`, `cancelledByHead` |
| buddy | `MeetNewHire` | `met` |
| new hire | `AnswerSurvey`, `HoldFollowUp` | `answered` |
| (check, decision) | `CheckRequest`, `ChoosePart`, `CheckContract`, `CheckBuddy`, `CheckRating`, and every form asked again | `complete` (`CheckRequest`, `CheckRating`), `returned`, `equipment`, `workplace`, `contract`, `watch`, `attached`, `missing`, `named`, `notNamed`, `followUpNeeded`, `reask` |
| (join) | `PrepareStart`, `WaitConfirmationDeadline`, `DecideEscalation` | `allConfirmed`, `escalationLapsed` |
| (handler) | `PlanNextTry`, `RecordConfirmation`, `SetDeadline`, `TellEscalationLapsed`, `SetDates`, `SendWelcomeEmail`, `SendCancellationNotices` | `planned`, `confirmed` (`RecordConfirmation`), `deadlineSet`, `allConfirmed` (`TellEscalationLapsed`), `datesSet`, `sent`, `cancelled` |
| (clock) | `WaitNextWorkingDay`, `WaitConfirmationDeadline`, `ReviewWelcomeEmail`, `WaitSendDate`, `WaitDayOne`, `WaitEndOfWeek` | `nextWorkingDay`, `deadlineReached`, `sendDateReached`, `dayOne`, `weekEnded` |

## Goals

- `Onboarding`, "the three teams confirmed" (`complete`): `PrepareStart`, from `Preparation`'s `SetUpEquipment`, `PrepareBadgeAndDesk`, `RegisterContract` and `RecordConfirmation`.
- `Onboarding`, "the welcome email went out" (`complete`): `WriteWelcomeEmail`, `ReviewWelcomeEmail`, `WaitSendDate`, `SendWelcomeEmail`.
- `Onboarding`, "the buddy met the new hire" (`complete`): `CheckBuddy`, `AssignBuddy`, `WaitDayOne`, `MeetNewHire`.
- `Onboarding`, "the survey is in" (`complete`): `WaitEndOfWeek`, `AnswerSurvey`; "when its rating is 2 or below, the follow-up is held": `CheckRating`, `HoldFollowUp`.
- `Onboarding`, "the notice with the reason is written for the hiring manager, IT, Facilities and Payroll, and for the new hire when the Head of People cancelled" (`cancelled`): `SendCancellationNotices`, the reason set by the state that ended the onboarding.
- `Preparation`, "a team's part ends with its confirmation in the shared data" (`confirmed`): `RecordConfirmation`.
- `Preparation`, "the watch ends when all three have confirmed, with the start date that holds" (`allConfirmed`): `SetDeadline`, `WaitConfirmationDeadline`, `TellEscalationLapsed`; "when the onboarding is to be cancelled" (`offerWithdrawn`, `cancelledByHead`): `WaitConfirmationDeadline`, `DecideEscalation`.
- Actions: "People Ops returns the request with a note" is `CheckRequest`; "IT asks the manager" is `ChooseLaptop`; "Payroll asks People Ops" is `ProvideContract`; "People Ops escalates" is `DecideEscalation`; "tells the manager" is `SendWelcomeEmail`; telling the Head of People that the escalation lapsed is `TellEscalationLapsed`.
