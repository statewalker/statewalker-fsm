# MAPPING

The source ("New hire onboarding", owner: People Operations) is mapped to one root process, `Onboarding`, and two children: `TeamSetup` (one team's part of step 2) and `DateWait` (a wait during which no form is open). Every quote below is the source's words. The source names only people and teams, so there is no agent state.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Use this checklist for every new employee from the signed offer to the end of their first week" | `Onboarding` | the root: one run per new employee |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `Onboarding/FillRequest` | a person's step; it also takes "the buddy (named by the manager in the request)" and "the signed contract file", both optional |
| "If any of these is missing, People Ops returns the request with a note saying what is missing" | `Onboarding/CheckRequest` | a decision from data, whose note names each missing item |
| "and the manager completes it" | `Onboarding/FillRequest` again | loop, the form pre-filled with what was typed |
| (engine) the dates of "three working days before", "five working days before", "On day one", "At the end of the week" | `Onboarding/PlanDates` | a computation from the start date |
| "Three things then happen in parallel, each owned by a different team" | `Onboarding/PrepareTeams`, one child `TeamSetup` per team | a parallel group: a fan-out and a join |
| (engine) each child takes its own team's steps | `TeamSetup/PickTeam` | a decision on the parameter `owner` |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop" | `TeamSetup/OrderLaptop` | a person's step; confirmed only with the asset tag and the accounts created |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `TeamSetup/ChooseLaptop` | a person's choice |
| "waiting means IT tries again the next working day" | `TeamSetup/AwaitWorkingDay`, child `DateWait` | a wait, back to `OrderLaptop` |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `TeamSetup/PrepareDesk` | a person's step; confirmed only with the desk number and the badge ready |
| "Payroll needs the signed contract file; if it is not attached" | `TeamSetup/CheckContract` | a decision from data |
| "Payroll asks People Ops for it" | `TeamSetup/RequestContract` | a person's step, asked until given |
| "Payroll registers the contract" | `TeamSetup/RegisterContract` | a person's step |
| (engine) "confirm", "confirmed": the parent reads each confirmation | `TeamSetup/Confirm` | writes `confirmations/<team>.txt` to the run's shared data |
| "If any of the three teams has not confirmed five working days before the start date, People Ops escalates" | `Onboarding/PrepareTeams`, its timer on `escalateAt` | a deadline (`confirmLeadDays`, default 5) |
| "to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `Onboarding/Escalate` | a person's choice |
| "When all three have confirmed, People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `Onboarding/WelcomeEmail/WriteEmail` | a person's step |
| (engine) the email the manager reviews and People Ops sends is one text | `Onboarding/WelcomeEmail/ComposeEmail` | writes `welcome-email.md` from the parts and the desk number Facilities confirmed |
| "The manager reviews it and either approves it or asks for changes (at most two rounds" | `Onboarding/WelcomeEmail/ReviewEmail` | a person's choice with text, bounded (`maxReviewRounds`, default 2) |
| "The welcome email goes out three working days before the start date" | `Onboarding/WelcomeEmail/AwaitSendDay` | a wait: a timer on `emailAt` (`emailLeadDays`, default 3); a day already past ends it at once |
| "People Ops sends it as it stands and tells the manager" | `Onboarding/WelcomeEmail/SendEmail` | a person's step in an outside system, reported in a form; without the manager's approval it is done only when they were told |
| "On day one" / "at any point before day one" | `Onboarding/AwaitDayOne` | a wait: a timer on `dayOneAt`, during which the offer may still be withdrawn |
| "If no buddy was named" | `Onboarding/CheckBuddy` | a decision from data |
| "People Ops assigns one from the team" | `Onboarding/AssignBuddy` | a person's step |
| "the buddy (named by the manager in the request) meets the new hire" | `Onboarding/MeetNewHire` | a person's step |
| "At the end of the week" | `Onboarding/AwaitWeekEnd`, child `DateWait` | a wait |
| "the new hire answers a short survey (1–5 rating and a comment)" | `Onboarding/Survey` | a person's step; both fields are needed |
| "A rating of 2 or below" | `Onboarding/CheckRating` | a decision from data (`followUpMaxRating`, default 2) |
| "opens a follow-up conversation with People Ops" | `Onboarding/FollowUp` | a person's step |
| (engine) a wait during which no form is open, used by `AwaitWeekEnd` and `AwaitWorkingDay` | `DateWait/AwaitDate`, `DateWait/Reached` | a timer on `dueAt`, then the child's end |

`WelcomeEmail` is a composite because its five states share the email's parts, the rounds, the review's outcome and `welcome-email.md`; no other group of states shares enough to hide.

## The required contents

| item | carried by |
| --- | --- |
| request: name, role, team, start date, laptop | `FillRequest`'s fields; `CheckRequest` returns the request while one is empty |
| email: start time, who to ask for at reception, first-week schedule | `WriteEmail`'s required fields, then `ComposeEmail` |
| email: desk number | `PrepareDesk`, `Confirm` (`confirmations/facilities.txt`), then `ComposeEmail` |
| accounts: email, chat, code hosting | `OrderLaptop`'s message and its `accountsCreated` field |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| something missing in the request | `CheckRequest` `returned` to `FillRequest`, the note as its reason (loop, unbounded: the manager may decline) |
| a start date that is no date | `FillRequest` `malformed`, asked again with what was typed |
| the laptop is out of stock | `OrderLaptop` `outOfStock` to `ChooseLaptop`: `otherModel` back to `OrderLaptop` with the other model, `waiting` through `AwaitWorkingDay` (`nextDay`) back to `OrderLaptop` with the same one (loop, bounded by the escalation deadline) |
| the manager declines to choose a model | `ChooseLaptop` `waiting`: the model they first chose stands |
| the contract is not attached | `CheckContract` `notAttached` to `RequestContract`, `attached` to `RegisterContract` |
| a team, or People Ops for the contract, declines its form | the child ends `notConfirmed`; once the other teams are done, `PrepareTeams` `unconfirmed` to `Escalate` (that team has not confirmed, and waiting for the deadline would change nothing) |
| the deadline passes first | `PrepareTeams` `timedOut` to `Escalate` |
| the day the email goes out comes | `AwaitSendDay` `timedOut` to `SendEmail` |
| day one comes | `AwaitDayOne` `timedOut` to `CheckBuddy` |
| the start date is moved | `Escalate` `moved` to `CheckRequest`, `PlanDates` and `PrepareTeams` again: only the teams that have not confirmed are asked again, with the new date, the laptop last chosen and the contract already given (loop, unbounded: the Head of People may cancel) |
| the manager asks for changes, rounds left | `ReviewEmail` `changesRequested` to `WriteEmail` (loop, bounded by `maxReviewRounds`) |
| "after that People Ops sends it as it stands" | `ReviewEmail` `acceptedAsIs` to `AwaitSendDay`, the changes not applied kept for `SendEmail` |
| changes asked for without saying which | `ReviewEmail` `noteMissing`, asked again |
| the manager declines to review | `ReviewEmail` `unreviewed` to `AwaitSendDay`; People Ops tells them it went out as it stands |
| the buddy cannot meet the new hire | `MeetNewHire` `unavailable` to `AssignBuddy` (loop, unbounded: People Ops may decline) |
| nobody can be the buddy | `AssignBuddy` `noBuddy` to `AwaitWeekEnd`, `buddyMeeting` saying so |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | the next table |
| end `onboarded`: "complete when the survey is in and, if needed, the follow-up is held" | from `CheckRating` (a rating above the limit) or `FollowUp` (held); every route in passes `Survey` `answered` |
| end `cancelled`: "cancels the onboarding", "The onboarding is cancelled" | before day one only; `status` says why |
| end `incomplete` (assumed): the survey or the follow-up is declined | the source calls the onboarding complete only with both, and allows cancelling only before day one, so neither end fits; `status` says which is missing |

## The offer withdrawn "at any point before day one"

| state before day one | how it is recorded |
| --- | --- |
| `FillRequest` | the manager declines the request |
| `PrepareTeams`, `ReviewEmail`, `AwaitSendDay`, `AwaitDayOne` | People Ops answers a second form that stays open beside the state's work |
| `Escalate` | the Head of People cancels |
| `WriteEmail`, `SendEmail` | People Ops declines its own form |
| `CheckRequest`, `PlanDates`, `ComposeEmail` | take no time |

In the two waits a declined withdrawal form means that the offer stands (`kept`): it opens again. From day one no form offers it.

## Moved, narrowed or left out

| sentence | where, why |
| --- | --- |
| "Owner: People Operations" | the root's description |
| "Owned by a different team" | each form's addressee and the states' roles |
| "People Ops escalates to the Head of People" | no act of its own: the deadline opens the Head of People's form, whose message says who escalates and which teams are missing |
| "People Ops returns the request" | done by the check on People Ops' behalf: whether an item is missing is a fact of the data |
| "from the team" | asked in `AssignBuddy`'s form; the process holds no list of members to check it against |

No two sentences of the source decide one case differently. No outside system is called: the laptop order, the accounts, the badge, the contract's registration and the email are acts of people who report them in forms, so there is no fake.

## Cast

| role | states | sends |
| --- | --- | --- |
| hiring manager (starts the run: `Onboarding`) | `FillRequest`, `ReviewEmail`, `ChooseLaptop` | `submitted`, `cancelled` (`FillRequest`), `approved`, `changesRequested`, `unreviewed`, `otherModel`, `waiting` |
| People Ops | `CheckRequest`, `PlanDates`, `PrepareTeams`, `WriteEmail`, `ComposeEmail`, `ReviewEmail`, `AwaitSendDay`, `SendEmail`, `AwaitDayOne`, `CheckBuddy`, `AssignBuddy`, `CheckRating`, `FollowUp`, `PickTeam`, `RequestContract` | `written`, `sent`, `kept`, `assigned`, `noBuddy`, `cancelled` (`PrepareTeams`, `WriteEmail`, `ReviewEmail`, `AwaitSendDay`, `SendEmail`, `AwaitDayOne`), `onboarded` (`FollowUp`), `incomplete` (`FollowUp`), `attached` (`RequestContract`), `notConfirmed` (`RequestContract`) |
| IT | `PrepareTeams`, `OrderLaptop`, `AwaitWorkingDay`, `Confirm` | `ready` (`OrderLaptop`), `outOfStock`, `notConfirmed` (`OrderLaptop`) |
| Facilities | `PrepareTeams`, `PrepareDesk`, `Confirm` | `ready` (`PrepareDesk`), `notConfirmed` (`PrepareDesk`) |
| Payroll | `PrepareTeams`, `CheckContract`, `RegisterContract`, `Confirm` | `ready` (`RegisterContract`), `notConfirmed` (`RegisterContract`) |
| Head of People | `Escalate` | `moved`, `cancelled` (`Escalate`) |
| buddy | `MeetNewHire` | `met`, `unavailable` |
| new hire | `AwaitWeekEnd`, `Survey`, `FollowUp` | `answered`, `incomplete` (`Survey`) |
| (check) | `FillRequest`, `CheckRequest`, `ReviewEmail` | `malformed`, `complete`, `returned`, `noteMissing`, `acceptedAsIs` |
| (decision) | `CheckBuddy`, `CheckRating`, `PickTeam`, `CheckContract`, `PlanDates`, `AwaitDate` | `named`, `unnamed`, `low`, `onboarded` (`CheckRating`), `it`, `facilities`, `payroll`, `attached` (`CheckContract`), `notAttached`, `planned`, `noDate` |
| (join) | `PrepareTeams` | `confirmed` (`PrepareTeams`), `unconfirmed` |
| (handler) | `ComposeEmail`, `Confirm` | `composed`, `confirmed` (`Confirm`) |
| (clock) | `PrepareTeams`, `AwaitSendDay`, `AwaitDayOne`, `AwaitWeekEnd`, `AwaitWorkingDay`, `AwaitDate`, `Reached` | `timedOut`, `weekEnded`, `nextDay`, `reached` |

`reask` is the engine's: a form whose answer no rule takes opens again with the rule's message.

## Goals

- `Onboarding`'s outcome "onboarded when the survey is in and, for a low rating, the follow-up was held" (`onboarded`): `Survey` (the rating and the comment), `CheckRating`, `FollowUp`.
- "otherwise why it was cancelled" (`cancelled`), `status` being `requestDeclined` (`FillRequest`), `cancelledByHead` (`Escalate`) or `withdrawn` (`PrepareTeams`, `WelcomeEmail`, `AwaitDayOne`).
- "or closed incomplete" (`incomplete`), `status` being `surveyDeclined` (`Survey`) or `followUpNotHeld` (`FollowUp`).
- `WelcomeEmail`'s outcome "sent, with its start time, desk number, reception contact and first-week schedule" (`sent`): `WriteEmail` and `ComposeEmail` (the contents), `ReviewEmail` (the manager's say), `AwaitSendDay` (the day), `SendEmail` (sent, the manager told); "or the offer was withdrawn first" (`cancelled`): each of its states that waits for a person.
- `TeamSetup`'s outcome "holds the team's confirmation": `OrderLaptop` (the asset tag), `PrepareDesk` (the desk number), `RegisterContract` (the registered contract), `Confirm` (the file); "or the team did not confirm" (`notConfirmed`): their declines.
- `DateWait`'s outcome "the time dueAt names has come" (`reached`): `AwaitDate`, `Reached`.
- Acts the source assigns: IT orders and creates the accounts (`OrderLaptop`), Facilities prepares the badge and the desk (`PrepareDesk`), Payroll registers (`RegisterContract`), People Ops writes, sends and tells the manager (`WriteEmail`, `SendEmail`), the buddy meets the new hire (`MeetNewHire`).
