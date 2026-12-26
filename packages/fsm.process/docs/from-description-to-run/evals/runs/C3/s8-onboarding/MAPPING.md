# MAPPING: New hire onboarding

Source: `source.md`, "New hire onboarding". One run of `Onboarding` is one new hire. Its child `ArrivalWork` runs five times at once: a line per team, starting `ITWork`, `FacilitiesWork` or `PayrollWork`, and two watches (the deadline, the offer). `[q1]`… are the owner's answers.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `Onboarding/RequestOnboarding` | a person's step; no field is refused by the form, so that `CheckRequest` can return it |
| "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it" | `CheckRequest`, back to `RequestOnboarding` | a decision from data; `missingNote` names each missing field; a date that does not exist or another laptop counts as missing (assumed) |
| "Three things then happen in parallel, each owned by a different team" | `PrepareArrival`, five `ArrivalWork` children | a parallel group, a join |
| (engine) one state starts one kind of child: the child reads its line and starts that team's process | `ArrivalWork/TakeLine`, `RunIT`, `RunFacilities`, `RunPayroll` | a decision, joins |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop" | `ITWork/OrderLaptopAndAccounts` | a person's step; both the tag and the accounts are needed to confirm |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `ChooseLaptop` | a person's choice |
| "waiting means IT tries again the next working day" | `PlanRetry`, `WaitForStock` | code (the day), a wait (`laptopRetryDays`, 1) |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `FacilitiesWork/PrepareBadgeAndDesk` | a person's step |
| "Payroll needs the signed contract file" | `PayrollWork/ContractAttached` | a decision from data |
| "if it is not attached, Payroll asks People Ops for it" | `ProvideContract` | a person's step |
| "Payroll registers the contract" | `RegisterContract` | a person's step |
| (engine) a child hands its result back, for "When all three have confirmed" | `PublishLaptop`, `PublishDesk`, `PublishContract` | code |
| "If any of the three teams has not confirmed five working days before the start date" | `ArrivalWork/SetDeadline`, `WaitForDeadline` | code (the date), a wait (`confirmationLeadDays`, 5) |
| "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `DecideEscalation`; moved: back to `SetDeadline` | a person's choice; the teams' forms stay open meanwhile |
| "When all three have confirmed" | `PrepareArrival` `allConfirmed` | a join: three confirmations with no escalation open |
| (engine) dates for the three later waits, from the date in force | `SetDates` | code |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `WriteWelcomeEmail` | a person's step |
| "The manager reviews it and either approves it or asks for changes" | `ReviewWelcomeEmail` | a person's choice with text |
| "at most two rounds; after that People Ops sends it as it stands and tells the manager" | `ReviseWelcomeEmail` (`maxReviewRounds`, 2), `SendWelcomeEmail` | a person's step, bounded; code |
| "The welcome email goes out three working days before the start date" | `WaitForSendDay` (`emailLeadDays`, 3), `SendWelcomeEmail` | a wait; code writing `outbox/welcome-email.md` |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | a `withdraw…` form in `RequestOnboarding`, `WriteWelcomeEmail`, `ReviewWelcomeEmail`, `ReviseWelcomeEmail`, `WaitForSendDay`, `WaitForDayOne`; `ArrivalWork/WatchOffer` beside the teams | a cancel at any point |
| (engine) telling the teams of a cancellation [q4] | `CancelOnboarding` | code writing `outbox/cancellation.md` and a `stop` notice per team |
| "On day one" | `WaitForDayOne` | a wait (until `startDate`) |
| "If no buddy was named, People Ops assigns one from the team" | `BuddyNamed`, `AssignBuddy` | a decision, a person's step |
| "the buddy (named by the manager in the request) meets the new hire" | `MeetNewHire` | a person's step |
| "At the end of the week" | `WaitForWeekEnd` (`weekLengthDays`, 5) | a wait [q7] |
| "the new hire answers a short survey (1–5 rating and a comment)" | `AnswerSurvey` | a person's step; both fields needed |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `RateSurvey` (`followUpRating`, 2), `HoldFollowUp` | a decision, a person's step |

## Required contents

| item | carried by |
| --- | --- |
| request: name, role, team, start date, laptop | fields of the `request` form, each tested by `CheckRequest` |
| request: buddy, contract, email address | optional fields of the same form; a missing one returns nothing: step 5 and Payroll's sentence each give its own route |
| welcome email: start time, who to ask for at reception, first-week schedule | required fields of the `email` and `revision` forms |
| welcome email: desk number | `deskNumber`, from Facilities' confirmation, put in the text by the rule that sets `email` |
| survey: rating 1–5, comment | required fields of the `survey` form |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| request incomplete | `returned` to `RequestOnboarding` (loop, unbounded: the manager ends it) |
| the manager refuses the request [q8] | `declined`, `CancelOnboarding`, reason "request not completed" |
| laptop out of stock, again too | `outOfStock` to `ChooseLaptop` each time (loop, unbounded; the deadline stands behind it) |
| the manager picks nothing | `waitChosen`: the first choice stands (assumed) |
| the five-day date already passed [q6] | `WaitForDeadline` ends at once and escalates; the teams work on |
| the date is moved [q3] | confirmations stay, `SetDeadline` works the deadline out again (loop, unbounded: the Head of People may cancel); an earlier date is refused |
| all confirmed while an escalation is open | the join waits for the Head of People's decision (assumed) |
| changes asked twice [q1] | `ReviseWelcomeEmail` `roundsUsed` to `WaitForSendDay`: no third review, the manager is told |
| the send day comes unapproved [q2] | `sendDayReached` from `ReviewWelcomeEmail` or `ReviseWelcomeEmail`: the last written version goes out, the manager is told |
| the send day passed before the email was written [q2, q6] | `WriteWelcomeEmail` has no timer; once `written`, `ReviewWelcomeEmail`'s timer is overdue and sends it on at once, unreviewed |
| the buddy cannot come | `buddyUnavailable` to `AssignBuddy` (loop, unbounded: People Ops ends it; assumed) |
| the survey is declined [q5] | asked again, with no deadline |
| any other form declined or unusable | `askAgain` to the same state, the reason shown (loop, unbounded: the person asked ends it) |
| success | end `completed`: survey in, follow-up held when the rating is low |
| the offer withdrawn, the Head of People cancels, or the request refused | end `cancelled`, `cancelReason` telling them apart; the teams are told only when their work had started |
| a child crashes (engine) | end `childFailed`; every leaf of the child is a form, a timer or a rule |

## Outside, left out

| row | where |
| --- | --- |
| email to the new hire, the manager and the teams | files in `outbox/`, written on the day; delivery belongs to People Ops' mail system. No fake is needed |
| laptop supplier, accounts, badge, desk, payroll register | reached by the teams, who report in their forms: no agent, no fake |
| the signed contract file | its path or link, in the request or from People Ops |
| calendar | working days are Monday to Friday in UTC [q7]; the week ends at 16:00 UTC on its last day (assumed) |
| `rehearsalDayMs` (engine) | 0 in a real run; above 0 a working day lasts that long, so waits can be tried out |
| "Owner: People Operations" | out of scope: who maintains the checklist; read only as who reports a withdrawn offer (assumed) |
| "Use this checklist for every new employee" | out of scope: when to start a run |

Two sentences, one case: step 1's list omits the buddy, step 5 says "If no buddy was named". Step 5 is the more specific: the buddy is optional. Step 4's escalation date comes before its email date, so the escalation runs beside the teams.

No agent states: the source gives every act to a person or a team, so there are no prompts and no stand-ins.

## Cast

| role | states | sends |
| --- | --- | --- |
| hiring manager (starts the run: `Onboarding`) | `RequestOnboarding`, `PrepareArrival`, `ChooseLaptop`, `ReviewWelcomeEmail`, `SendWelcomeEmail` | `submitted`, `declined`, `otherModelPicked`, `waitChosen`, `approved`, `changesRequested`, `askAgain` (`ReviewWelcomeEmail`) |
| People Ops | `RequestOnboarding`, `CheckRequest`, `PrepareArrival`, `WatchOffer`, `ProvideContract`, `SetDeadline`, `WaitForDeadline`, `DecideEscalation`, `SetDates`, `WriteWelcomeEmail`, `ReviewWelcomeEmail`, `ReviseWelcomeEmail`, `WaitForSendDay`, `SendWelcomeEmail`, `WaitForDayOne`, `BuddyNamed`, `AssignBuddy`, `RateSurvey`, `HoldFollowUp`, `CancelOnboarding` | `offerWithdrawn`, `withdrawn`, `provided`, `written`, `revised`, `roundsUsed`, `assigned`, `completed` (`HoldFollowUp`), `askAgain` (`RequestOnboarding`, `WatchOffer`, `ProvideContract`, `WriteWelcomeEmail`, `ReviseWelcomeEmail`, `WaitForSendDay`, `WaitForDayOne`, `AssignBuddy`, `HoldFollowUp`) |
| IT | `PrepareArrival`, `RunIT`, `OrderLaptopAndAccounts`, `PlanRetry`, `WaitForStock`, `PublishLaptop`, `CancelOnboarding` | `laptopReady`, `outOfStock`, `askAgain` (`OrderLaptopAndAccounts`) |
| Facilities | `PrepareArrival`, `RunFacilities`, `PrepareBadgeAndDesk`, `PublishDesk`, `CancelOnboarding` | `deskReady`, `askAgain` (`PrepareBadgeAndDesk`) |
| Payroll | `PrepareArrival`, `RunPayroll`, `ContractAttached`, `RegisterContract`, `PublishContract`, `CancelOnboarding` | `registered`, `askAgain` (`RegisterContract`) |
| Head of People | `PrepareArrival`, `DecideEscalation` | `headCancelled`, `cancelled` (`DecideEscalation`), `dateMoved`, `askAgain` (`DecideEscalation`) |
| buddy | `MeetNewHire` | `met`, `buddyUnavailable` |
| new hire | `SendWelcomeEmail`, `MeetNewHire`, `WaitForWeekEnd`, `AnswerSurvey`, `HoldFollowUp` | `surveyAnswered`, `askAgain` (`AnswerSurvey`) |
| (check, decision) | `CheckRequest`, `TakeLine`, `ContractAttached`, `BuddyNamed`, `RateSurvey` | `complete`, `returned`, `it`, `facilities`, `payroll`, `deadline`, `offer`, `attached`, `missing`, `named`, `notNamed`, `lowRating`, `completed` (`RateSurvey`) |
| (clock) | `ReviewWelcomeEmail`, `ReviseWelcomeEmail`, `WaitForSendDay`, `WaitForDayOne`, `WaitForWeekEnd`, `WaitForStock`, `WaitForDeadline` | `sendDayReached`, `dayOneReached`, `weekEnded`, `nextWorkingDay`, `deadlinePassed` |
| (handler, join) | `PrepareArrival`, `RunIT`, `RunFacilities`, `RunPayroll`, `SetDates`, `PlanRetry`, `SetDeadline`, `PublishLaptop`, `PublishDesk`, `PublishContract`, `SendWelcomeEmail`, `CancelOnboarding` | `allConfirmed`, `datesSet`, `retryPlanned`, `deadlineSet`, `confirmed`, `sent`, `cancelled` (`CancelOnboarding`) |

## Goals

- `Onboarding`'s outcome "The new hire's survey is in" (`completed`): `AnswerSurvey`; "with the follow-up held when the rating was low" (`completed`): `RateSurvey`, `HoldFollowUp`; "the onboarding is cancelled, cancelReason saying why" (`cancelled`): `RequestOnboarding`, `PrepareArrival` and the `withdraw…` forms set it, `CancelOnboarding` records it; "with the teams told when their work had started" (`cancelled`): `CheckRequest` sets `teamsStarted`, `CancelOnboarding` writes the notices; a crashed child (`childFailed`): `PrepareArrival`.
- `Requesting`: "request holds the new hire's name, role, team, start date and laptop choice": `RequestOnboarding`, tested by `CheckRequest`; "cancelReason says why there is none": `RequestOnboarding`.
- `PrepareArrival`: "IT, Facilities and Payroll have each confirmed": the three lines of `ArrivalWork`; "no escalation open", `startDate`: the deadline line; `deskNumber`: `PrepareBadgeAndDesk`.
- `Welcoming`: "the email with start time, desk number, reception contact and first-week schedule": `WriteWelcomeEmail`, `ReviseWelcomeEmail`; "released on the send day": `WaitForSendDay`, `SendWelcomeEmail`; "tells the manager when it went out unapproved": `ReviewWelcomeEmail` sets `approval`, `SendWelcomeEmail` writes the notice.
- `FirstWeek`: "The buddy met the new hire": `BuddyNamed`, `AssignBuddy`, `MeetNewHire`; "survey holds a rating from 1 to 5 with a comment": `AnswerSurvey`; "followUp holds the follow-up conversation": `HoldFollowUp`.
- `ArrivalWork`: "the team confirmed" (`confirmed`): `RunIT`, `RunFacilities`, `RunPayroll`; "the Head of People cancelled" (`cancelled`): `DecideEscalation`; "People Ops reported the offer withdrawn" (`withdrawn`): `WatchOffer`.
- `ITWork`: "the laptop's asset tag and its model", "accounts being created" (`confirmed`): `OrderLaptopAndAccounts`, with `ChooseLaptop`, `PlanRetry` and `WaitForStock` when out of stock, then `PublishLaptop`.
- `FacilitiesWork`: "the desk number, the badge being ready" (`confirmed`): `PrepareBadgeAndDesk`, `PublishDesk`.
- `PayrollWork`: "names the contract file Payroll registered" (`confirmed`): `ContractAttached`, `ProvideContract`, `RegisterContract`, `PublishContract`.
- `DeadlineWatch`: "holds the start date in force and whether an escalation is open": `SetDeadline`, `WaitForDeadline`, `DecideEscalation`.
- Actions: "People Ops returns the request": `CheckRequest`; "People Ops escalates": `WaitForDeadline`, `DecideEscalation`; "tells the manager": `SendWelcomeEmail`.
