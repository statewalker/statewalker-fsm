# MAPPING

The source ("New hire onboarding") is mapped to three processes. `Onboarding` is one run per new employee. It spawns `Preparation` twice, side by side until day one: the preparation itself, and the watch for a withdrawn offer. The preparation spawns `PreparationLine` four times, side by side: IT, Facilities, Payroll, and the watch on the confirmation deadline. Quotes are the source's words; `[qN]` is the owner's answer N of the analysis.

A chart state spawns one kind of process, so different steps that run at once are branches of one child process, chosen by its parameter (`track`, `line`).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Use this checklist for every new employee" | `Onboarding` | one run per employee |
| (engine) the preparation runs beside the watch for "at any point before day one" | `Onboarding/BeforeDayOne` | a parallel group: two `Preparation` children, a join |
| (engine) which of the two tracks a child runs | `Preparation/ChooseTrack` | a decision from data |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)"; "and the manager completes it" | `Preparation/FillRequest` | a person's step; on a return it shows the note and the earlier values |
| "If any of these is missing, People Ops returns the request with a note saying what is missing" | `Preparation/CheckRequest` | a decision from data, writing `missingNote` |
| "Three things then happen in parallel, each owned by a different team" | `Preparation/PrepareStart` | a parallel group: four `PreparationLine` children, a join |
| (engine) which line a child runs, for "in parallel" | `PreparationLine/ChooseLine` | a decision from data |
| "**IT** orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop." | `PreparationLine/EquipNewHire` | a person's step |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `PreparationLine/ChooseLaptop` | a person's choice |
| "waiting means IT tries again the next working day" | `PreparationLine/PlanRetry`, `WaitForStock` | a computed date, then a wait |
| "**Facilities** prepares the badge and the desk. They confirm with the desk number." | `PreparationLine/PrepareBadgeAndDesk` | a person's step |
| "Payroll needs the signed contract file; if it is not attached" | `PreparationLine/CheckContract` | a decision from data |
| "Payroll asks People Ops for it" | `PreparationLine/ProvideContract` | a person's step, asked until given |
| "**Payroll** registers the contract." | `PreparationLine/RegisterContract` | a person's step |
| (engine) each team's confirmation, for "When all three have confirmed" | `PreparationLine/RecordConfirmation` | a write to the run's shared data |
| "If any of the three teams has not confirmed five working days before the start date" | `PreparationLine/WaitForConfirmationDeadline` | a wait until a date, beside the teams |
| "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `PreparationLine/DecideEscalation` | a person's choice; the form is the escalation and names the unconfirmed teams |
| `[q5]` "close it, tell the Head of People, and continue to the welcome email with the original start date" | `Preparation/CloseEscalation` | a message written to `outbox/` |
| "When all three have confirmed, People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule." | `Preparation/WriteWelcomeEmail` | a person's step, also the revision |
| "The manager reviews it and either approves it or asks for changes (at most two rounds" | `Preparation/ReviewWelcomeEmail` | a person's choice with text, ended by the send date `[q2]` |
| "The welcome email goes out three working days before the start date." | `Preparation/WaitForSendDate`, `SendWelcomeEmail` | a wait until a date, a message written to `outbox/` |
| "after that People Ops sends it as it stands and tells the manager" | `Preparation/SendWelcomeEmail` | a second message to `outbox/`, only when `approved` is false |
| "the buddy (named by the manager in the request)" | `Preparation/CheckBuddy` | a decision from data |
| "If no buddy was named, People Ops assigns one from the team." | `Preparation/AssignBuddy` | a person's step |
| "On day one" | `Preparation/WaitForDayOne` | a wait until a date |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one." | `Preparation/WatchOffer` | a person's step `[q4]`, open beside everything until day one |
| `[q6]` "the teams should be told of the cancellation so they stop work" | `Onboarding/TellTeamsCancelled` | a message written to `outbox/` |
| "the buddy (named by the manager in the request) meets the new hire" | `Onboarding/MeetNewHire` | a person's step |
| (engine) the buddy cannot come, for "the buddy ... meets the new hire" | `Onboarding/ReplaceBuddy` | a person's step |
| "At the end of the week" | `Onboarding/WaitForWeekEnd` | a wait until a date `[q7]` |
| "the new hire answers a short survey (1–5 rating and a comment)" | `Onboarding/AnswerSurvey` | a person's step, open until answered `[q3]` |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `Onboarding/CheckRating`, `HoldFollowUp` | a decision from data, a person's step |

## Required contents

| item | carried by |
| --- | --- |
| request: "the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | the form of `FillRequest`; `CheckRequest` tests each and names each one missing. A start date that is no real date, or a laptop other than Mac or Linux, counts as missing |
| request: buddy, signed contract file | optional fields of `FillRequest`; their absence has its own route (`CheckBuddy`, `CheckContract`) |
| IT: laptop, "accounts (email, chat, code hosting)", "asset tag" | the form of `EquipNewHire`: three yes/no fields and the tag, all tested by `equipped` |
| Facilities: "the badge and the desk", "the desk number" | the form of `PrepareBadgeAndDesk`, both tested by `deskReady` |
| email: "start time, desk number, who to ask for at reception, and the first-week schedule" | the form of `WriteWelcomeEmail` (the desk number comes from Facilities' confirmation); each is put in `emailText` and none may be blank |
| survey: "1–5 rating and a comment" | the form of `AnswerSurvey`, both required |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a field missing | `CheckRequest` `returned` to `FillRequest` (loop; the source sets no bound, the manager can abandon it) |
| the manager declines the request | `FillRequest` `abandoned` to the `cancelled` end (assumed: the source names no other non-success end) |
| laptop out of stock, other model picked | `ChooseLaptop` `otherPicked` to `EquipNewHire` with the other model (loop, unbounded; the escalation runs beside it) |
| laptop out of stock, the manager waits | `ChooseLaptop` `waitChosen` to `PlanRetry`, `WaitForStock`, `EquipNewHire` (same loop); a declined choice is read as waiting (assumed) |
| contract file not attached | `CheckContract` `missing` to `ProvideContract`, asked until given (loop) |
| deadline reached, start date moved | `DecideEscalation` `dateMoved` back to `WaitForConfirmationDeadline` with the new date (loop, once per start date). The teams' requests stay open; one opened after the move shows the new date, one already open keeps the old |
| deadline reached, onboarding cancelled | `DecideEscalation` `headCancelled` through `PrepareStart` and `BeforeDayOne` to `TellTeamsCancelled` |
| all teams confirm while the escalation is undecided `[q5]` | `PrepareStart` `confirmedWhileUndecided` to `CloseEscalation`; the open request closes with the children |
| changes asked for: "at most two rounds" `[q1]` | `ReviewWelcomeEmail` `changesRequested` to `WriteWelcomeEmail` (loop, bounded by `changeRounds`); the second revision goes `revisedLastRound` to `WaitForSendDate`, unapproved, without a third review |
| the send date comes during the review `[q2]` | `ReviewWelcomeEmail` `sendDateReached` to `SendWelcomeEmail`, unapproved |
| the send date comes while People Ops writes `[q2]` | `written` enters `ReviewWelcomeEmail`, whose first rule finds the send date past and sends `sendDateReached` at once: the email goes out without a review |
| the buddy cannot meet the new hire | `MeetNewHire` `cannotMeet` to `ReplaceBuddy` and back (loop, assumed) |
| offer withdrawn before the request is complete | `BeforeDayOne` `cancelled`: no team was asked, so none is told |
| offer withdrawn after it | `BeforeDayOne` `offerWithdrawn` to `TellTeamsCancelled` |
| any other declined or unusable form | asked again with the reason (loop to the same state): the source requires its result |
| end `completed`: "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `CheckRating` (rating above 2) or `HoldFollowUp`; every route passes `AnswerSurvey` |
| end `cancelled`: "cancels the onboarding"; "The onboarding is cancelled if the offer is withdrawn" | `TellTeamsCancelled`, or `BeforeDayOne` when no team was asked; `cancelReason` is set on every route; leaving `BeforeDayOne` closes every open request; nothing is undone `[q6]` |

## Dates

Working days are Monday to Friday, with no holiday calendar (assumed). Clock times are UTC (assumed): a day's waits end at 08:00, the week at 16:00. A date already past fires at once. The charts' `constants` hold, per day of the week of the start date, the calendar days to go back or forward.

| source | computed in |
| --- | --- |
| "five working days before the start date" | `ChooseLine` and `DecideEscalation`, as `deadlineAt` |
| "three working days before the start date" | `PrepareStart`, as `sendAt`, from the date that holds when the teams have confirmed |
| "the next working day" | `PlanRetry`, as `retryAt` |
| "At the end of the week" `[q7]` | `MeetNewHire`, as `weekEndAt`: the fifth working day, counting the start date as the first |

## Outside resources

| resource | what the process does |
| --- | --- |
| email | each message is written, addressed, to `outbox/` in the run's shared data, for the mail system to deliver: the welcome email, the notice that it went out unapproved, the closed escalation, the cancellation. No agent, so no fake |
| contract file | a link given in a form and shown to Payroll; the process checks only that it is given |
| laptop supplier, account systems, badge and desk, payroll system | the teams work in them and report back in their forms |

## Left out or read narrowly

| sentence | where, why |
| --- | --- |
| "Owner: People Operations." | out of scope: ownership of the document; it settles who records a withdrawal `[q4]` |
| "from the signed offer to the end of their first week" | the scope of `Onboarding`; the signed offer comes before the run |
| "People Ops escalates" | no state of its own: the clock opens `DecideEscalation` in People Ops' name |
| "People Ops returns the request with a note" | a rule in People Ops' name (`CheckRequest`), since the five fields need no judgement |
| "The welcome email goes out three working days before the start date" against "when all three have confirmed" | with confirmations after the send date, the email goes out as soon as it is written: the confirmations come first |
| "at any point before day one" | the watch closes when the run enters day one; when the preparation is still unfinished on the start date, a withdrawal can still be recorded |

## Cast

| role | states | sends |
| --- | --- | --- |
| Hiring manager (starts the run: `Onboarding`) | `FillRequest`, `ChooseLaptop`, `ReviewWelcomeEmail`, `PrepareStart`, `SendWelcomeEmail` | `submitted`, `abandoned`, `otherPicked`, `waitChosen`, `declined` (`ChooseLaptop`), `approved`, `changesRequested`, `declined` (`ReviewWelcomeEmail`) |
| People Ops | `BeforeDayOne`, `ChooseTrack`, `WatchOffer`, `CheckRequest`, `PrepareStart`, `CloseEscalation`, `WriteWelcomeEmail`, `WaitForSendDate`, `SendWelcomeEmail`, `CheckBuddy`, `AssignBuddy`, `WaitForDayOne`, `ReplaceBuddy`, `CheckRating`, `HoldFollowUp`, `TellTeamsCancelled`, `ChooseLine`, `ProvideContract`, `WaitForConfirmationDeadline`, `DecideEscalation` | `offerWithdrawn` (`WatchOffer`), `declined` (`WatchOffer`), `written`, `revisedLastRound`, `declined` (`WriteWelcomeEmail`), `assigned`, `declined` (`AssignBuddy`), `replaced`, `declined` (`ReplaceBuddy`), `provided`, `declined` (`ProvideContract`), `completed` (`HoldFollowUp`), `notHeld` |
| IT | `EquipNewHire`, `ChooseLaptop`, `PlanRetry`, `WaitForStock`, `RecordConfirmation`, `PrepareStart`, `TellTeamsCancelled` | `equipped`, `outOfStock`, `declined` (`EquipNewHire`) |
| Facilities | `PrepareBadgeAndDesk`, `RecordConfirmation`, `PrepareStart`, `TellTeamsCancelled` | `deskReady`, `declined` (`PrepareBadgeAndDesk`) |
| Payroll | `CheckContract`, `ProvideContract`, `RegisterContract`, `RecordConfirmation`, `PrepareStart`, `TellTeamsCancelled` | `registered`, `notRegistered` |
| Head of People | `DecideEscalation`, `CloseEscalation`, `PrepareStart` | `dateMoved`, `headCancelled` (`DecideEscalation`), `declined` (`DecideEscalation`) |
| Buddy | `MeetNewHire` | `met`, `cannotMeet` |
| New hire | `MeetNewHire`, `WaitForWeekEnd`, `AnswerSurvey`, `HoldFollowUp`, `SendWelcomeEmail` | `answered`, `declined` (`AnswerSurvey`) |
| (decision) | `ChooseTrack`, `CheckRequest`, `CheckBuddy`, `ChooseLine`, `CheckContract`, `CheckRating`, `PlanRetry` | `offer`, `preparation`, `complete`, `returned`, `named`, `notNamed`, `equipment`, `badgeAndDesk`, `contract`, `deadline`, `attached`, `missing`, `lowRating`, `completed` (`CheckRating`), `planned` |
| (clock) | `WaitForStock`, `WaitForConfirmationDeadline`, `ReviewWelcomeEmail`, `WaitForSendDate`, `WaitForDayOne`, `WaitForWeekEnd` | `nextWorkingDay`, `deadlineReached`, `sendDateReached`, `dayOne` (`WaitForDayOne`), `weekEnded` |
| (join) | `BeforeDayOne`, `PrepareStart` | `dayOne` (`BeforeDayOne`), `headCancelled` (`BeforeDayOne`), `headCancelled` (`PrepareStart`), `offerWithdrawn` (`BeforeDayOne`), `cancelled` (`BeforeDayOne`), `confirmedWhileUndecided`, `allConfirmed` |
| (handler) | `RecordConfirmation`, `CloseEscalation`, `SendWelcomeEmail`, `TellTeamsCancelled` | `confirmed`, `closed`, `sent`, `cancelled` (`TellTeamsCancelled`) |

## Goals

- `Onboarding`'s outcome "rating and surveyComment hold the new hire's survey" (`completed`): `AnswerSurvey`.
- "a follow-up conversation was held when rating is 2 or below" (`completed`): `CheckRating` finds the low rating, `HoldFollowUp` holds the conversation.
- "cancelReason says why" (`cancelled`): `BeforeDayOne` sets it for a withdrawn offer, a cancel by the Head of People and an abandoned request.
- "outbox/cancellation.md tells the teams when the request had reached them" (`cancelled`): `TellTeamsCancelled`, in People Ops' name.
- `Preparation`'s outcome "reaches day one with the welcome email sent and a buddy known" (`dayOne`): `PrepareStart` (the confirmations), `WriteWelcomeEmail`, `ReviewWelcomeEmail`, `SendWelcomeEmail`, `CheckBuddy`, `AssignBuddy`, `WaitForDayOne`.
- "stops because the manager abandoned the request" (`abandoned`): `FillRequest`; "or the Head of People cancelled" (`headCancelled`): `PrepareStart`; "a withdrawn offer" (`offerWithdrawn`): `WatchOffer`.
- `PreparationLine`'s outcome "A team's line ends with its confirmation" (`confirmed`): `EquipNewHire`, `PrepareBadgeAndDesk`, `RegisterContract`, `RecordConfirmation`; "the startDate line keeps the start date that holds": `WaitForConfirmationDeadline`, `DecideEscalation`; "ends only when the Head of People cancels" (`headCancelled`): `DecideEscalation`.
- Actions the source assigns: "orders the laptop and creates the accounts": `EquipNewHire`, IT; "prepares the badge and the desk": `PrepareBadgeAndDesk`, Facilities; "registers the contract": `RegisterContract`, Payroll; "escalates": `DecideEscalation`, People Ops; "tells the manager": `SendWelcomeEmail`, People Ops; "assigns one from the team": `AssignBuddy`, People Ops; "meets the new hire": `MeetNewHire`, Buddy.

## Departures

- Different steps at once cannot be spawned by one table state as different processes: `Preparation` and `PreparationLine` take the step as a parameter. No route changes.
- A table cannot read the present time when an answer arrives, only when a state is entered. So "the send date came while writing" is decided on entering `ReviewWelcomeEmail`, and the Head of People's new date is compared with the day the escalation opened. No route changes.
- There are no agent states: every role is a person, so there are no prompts, stand-ins or fakes.
