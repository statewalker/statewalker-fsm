# MAPPING: New hire onboarding

Two processes: `Onboarding` (the root) and `TeamPreparation` (one child per team, at the same time). Every leaf is an events table; there is no agent state, since the source gives every act to a person or a team.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `Onboarding/Request` | a person's step: no field is required by the form, so an incomplete request can be handed in and returned; also takes the buddy ("named by the manager in the request") and the signed contract ("if it is not attached") |
| "If any of these is missing, People Ops returns the request with a note saying what is missing" | `CheckRequest` | a decision from data, made for People Ops; the note in `returnNote`, shown on the reopened form |
| "and the manager completes it" | `Request` again, filled in as before | loop |
| (engine) "five working days before the start date", "three working days before the start date", "On day one", "At the end of the week", "with the new date" | `SetDates` | the dates worked out from `startDate`, again after each move |
| "Three things then happen in parallel, each owned by a different team" | `Prepare` | fan-out: one `TeamPreparation` child per team, joined |
| (engine) each team its own part | `TeamPreparation/RouteTeam` | a decision on the `team` parameter; one child process, not three, because a table's `spawn` names one process |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag" | `EquipHire` | a person's step: one checklist (asset tag, three accounts), no order between them |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `ChooseLaptop` | a person's choice |
| "waiting means IT tries again the next working day" | `PlanRetry`, `AwaitRestock` | the time worked out, then a wait |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `PrepareWorkplace` | a person's step |
| "Payroll needs the signed contract file; if it is not attached, Payroll asks People Ops for it" | `CheckContract`, `AskContract` | a decision from data, a person's step |
| "Payroll registers the contract" | `RegisterContract` | a person's step |
| (engine) "When all three have confirmed" | `PublishConfirmation` | the confirmation written to the shared data for the parent |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `Welcome` / `WriteWelcome`, `ComposeWelcome` | a person's step, then code; `Welcome` groups the states sharing the email and its review |
| "The manager reviews it and either approves it or asks for changes (at most two rounds" | `ReviewWelcome` | a person's choice with text, bounded |
| "after that People Ops sends it as it stands and tells the manager" | `ReviewWelcome` (`acceptedAsIs`), `SendWelcome` | the bound's own event; telling the manager is on the sender's checklist |
| "The welcome email goes out three working days before the start date" | `HoldWelcome`, `SendWelcome` | a wait, a person's step (People Ops sends it from its own mailbox and confirms) |
| "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People" | `Prepare` (`timedOut`, `unconfirmed`), `Escalate` | a deadline, a person's choice |
| "who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `Escalate` to `SetDates`, or to `Cancel` | |
| (engine) "On day one" | `AwaitDayOne` | a wait |
| "the buddy (named by the manager in the request) meets the new hire" | `FirstWeek` / `FindBuddy`, `MeetBuddy` | a decision from data, a person's step; `FirstWeek` groups the states of the week, sharing the rating and the comment |
| "If no buddy was named, People Ops assigns one from the team" | `AssignBuddy` | a person's step |
| "At the end of the week, the new hire answers a short survey (1–5 rating and a comment)" | `AwaitWeekEnd`, `Survey` | a wait, a person's step |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `RateSurvey`, `FollowUp` | a decision on `rating` against `followUpRating`, a person's step |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | a `withdraw…` form beside `Request`, `Prepare`, `Escalate`, `ReviewWelcome`, `HoldWelcome`, `AwaitDayOne`; the decline of People Ops' own forms `WriteWelcome`, `SendWelcome`; then `Cancel` | a rule at any time; in `Prepare` it stops the three teams |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a part of the request missing, or a start date nobody can read | `CheckRequest` `incomplete` to `Request` (loop; the manager may decline) |
| the manager declines the request | `Request` `managerDeclined` to `Cancel`: the source's only end short of success |
| the laptop out of stock: the other model | `ChooseLaptop` `switched` to `EquipHire` (loop); the accounts made so far stay ticked |
| the laptop out of stock: wait | `ChooseLaptop` `waiting`, `PlanRetry`, `AwaitRestock` `timedOut` to `EquipHire` (loop, ended by the teams' deadline at the latest) |
| the contract not attached | `CheckContract` `missing` to `AskContract` |
| IT, Facilities, Payroll, the manager (laptop) or People Ops (contract) declines | the child ends `unconfirmed`: that team "has not confirmed"; the others finish, then `Prepare` `unconfirmed` to `Escalate` |
| a team has not confirmed by `confirmBy` | `Prepare` `timedOut` to `Escalate`; the unfinished children stop |
| the Head of People moves the date | `Escalate` `moved` to `SetDates`, then `Prepare` again for the teams without a confirmation (loop); the laptop model and the contract agreed so far are kept |
| the new date is missing or unreadable | `Escalate` `unusable` to itself (loop) |
| the Head of People cancels, or declines to decide | `Escalate` `calledOff` to `Cancel`, `status` telling the two apart |
| changes asked, rounds left | `ReviewWelcome` `changesAsked` to `WriteWelcome`, the notes shown there (loop, bounded by `maxChangeRounds`) |
| changes asked after two rounds | `ReviewWelcome` `acceptedAsIs` to `HoldWelcome`, the notes kept in `openNotes` |
| changes asked, none named | `ReviewWelcome` `unusable` to itself (loop) |
| the manager declines the review | `acceptedAsIs`: the source sends the email without an approval too, and the manager is told |
| the buddy cannot come | `MeetBuddy` `unavailable` to `AssignBuddy`: the new hire then has no buddy (loop) |
| after day one, a step nobody does (no buddy assigned, survey declined, follow-up not held) | `unfinished` end, new: the source cancels only before day one and calls the onboarding complete only when these are done |
| "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `completed` end: `RateSurvey` above `followUpRating`, or `FollowUp` once held |

## Sentences moved, left out or read together

| source | where, why |
| --- | --- |
| "Owner: People Operations" | the process description; People Ops is the role behind the checks and the withdrawals |
| "Use this checklist for every new employee" | one run per new employee |
| "from the team" | the form asks for a member of the team by name; no list of members to check against |
| "(at most two rounds" and "after that … as it stands" | read as two rounds of changes: the manager may send the email back twice, and a third request leaves it as it is |
| "before the start date" twice (five and three working days) and "with the new date" | all counted from `startDate`, the date in force, Monday to Friday, at 00:00 UTC |
| "goes out three working days before" against a review still open on that day | the review decides first: the email goes out as soon as it is approved or accepted |

## Welcome email contents

| item | carried by |
| --- | --- |
| start time, who to ask for at reception, first-week schedule | required fields of `WriteWelcome`, refused when blank |
| desk number | Facilities' confirmation, `desk`, placed by `ComposeWelcome` |
| start date | `startDate`, placed by `ComposeWelcome` (added: a start time needs its day) |

## Cast

| role | states | sends |
| --- | --- | --- |
| hiring manager (starts the run) | `Request`, `ChooseLaptop`, `ReviewWelcome` | `submitted`, `managerDeclined`, `switched`, `waiting`, `unconfirmed` (`ChooseLaptop`), `approved`, `changesAsked`, `unusable` (`ReviewWelcome`) |
| People Ops | `CheckRequest`, `Prepare`, `AskContract`, `WriteWelcome`, `ComposeWelcome`, `HoldWelcome`, `SendWelcome`, `AwaitDayOne`, `AssignBuddy`, `FollowUp`, `Cancel` | `offerWithdrawn` (assumed: the source does not say who reports it), `attached` (`AskContract`), `unconfirmed` (`AskContract`), `written`, `sent`, `assigned`, `unfinished` (`AssignBuddy`), `completed` (`FollowUp`), `unfinished` (`FollowUp`) |
| IT | `EquipHire`, `AwaitRestock` | `equipped`, `outOfStock`, `unconfirmed` (`EquipHire`) |
| Facilities | `PrepareWorkplace` | `prepared`, `unconfirmed` (`PrepareWorkplace`) |
| Payroll | `CheckContract`, `RegisterContract` | `registered`, `unconfirmed` (`RegisterContract`) |
| Head of People | `Escalate` | `moved`, `calledOff`, `unusable` (`Escalate`) |
| buddy | `MeetBuddy` | `met`, `unavailable` |
| new hire | `Survey` | `answered`, `unfinished` (`Survey`) |
| (check, decision) | `CheckRequest`, `ReviewWelcome`, `FindBuddy`, `RateSurvey`, `RouteTeam`, `CheckContract` | `complete`, `incomplete`, `acceptedAsIs`, `named`, `unnamed`, `lowRating`, `completed` (`RateSurvey`), `it`, `facilities`, `payroll`, `attached` (`CheckContract`), `missing` |
| (handler) | `SetDates`, `ComposeWelcome`, `PlanRetry`, `PublishConfirmation`, `Cancel` | `dated`, `composed`, `planned`, `confirmed`, `cancelled` |
| (join) | `Prepare` | `allConfirmed`, `unconfirmed` (`Prepare`) |
| (clock) | `Prepare`, `HoldWelcome`, `AwaitDayOne`, `AwaitWeekEnd`, `AwaitRestock` | `timedOut`: the clock reached `confirmBy`, `sendAt`, `startAt`, `weekEndAt`, `retryAt` |

## Goals

- `Onboarding`, "the survey is in" (`completed`): `FirstWeek` (`Survey`); "the follow-up is held when the rating calls for it" (`completed`): `RateSurvey`, `FollowUp`.
- `Onboarding`, "cancelled before day one, status naming why" (`cancelled`): `Request`, `Prepare`, `Escalate`, `Welcome`, `AwaitDayOne` set `status`, `Cancel` ends.
- `Onboarding`, "a step of the first week was not done, status naming it" (`unfinished`): `AssignBuddy`, `Survey`, `FollowUp`.
- `Welcome`, "with the new hire, approved or as it stands with the manager told": `WriteWelcome`, `ComposeWelcome`, `ReviewWelcome`, `HoldWelcome`, `SendWelcome` (`sent`).
- `FirstWeek`, "the buddy has met the new hire": `FindBuddy`, `AssignBuddy`, `MeetBuddy`; "the survey is in": `AwaitWeekEnd`, `Survey`.
- `TeamPreparation`, "the team confirmed" (`confirmed`): `EquipHire`, `PrepareWorkplace`, `RegisterContract`, `PublishConfirmation`; "somebody it depends on declined" (`unconfirmed`): those, `ChooseLaptop`, `AskContract`.
- Actions: "orders the laptop and creates the accounts": `EquipHire`, IT; "prepares the badge and the desk": `PrepareWorkplace`, Facilities; "registers the contract": `RegisterContract`, Payroll; "escalates": `Prepare` to `Escalate`; "sends it … and tells the manager": `SendWelcome`, People Ops.
