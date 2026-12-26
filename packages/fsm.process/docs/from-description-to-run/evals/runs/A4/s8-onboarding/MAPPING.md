# MAPPING: New hire onboarding

Source: `evals/scenarios/s8-onboarding/source.md`. Root process `Onboarding`; one child process `Preparation`, spawned four times by `Prepare` (`it`, `facilities`, `payroll`, `deadline`).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `BeforeStart/Request` | a person's step (form) |
| "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it" | `CheckRequest` | a decision from data; `returned` back to `Request` with `missing` in its message, the earlier answers as defaults (loop through a person) |
| "Three things then happen in parallel, each owned by a different team" | `Prepare`, child `Preparation` | a parallel group: one child per strand; `ChooseStrand` (engine) routes by `kind` |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag" | `Preparation/Laptop/OrderLaptop` | a person's step; the checklist is asset tag and accounts |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `Laptop/ChooseLaptop` | a person's choice |
| "waiting means IT tries again the next working day" | `Laptop/PlanRetry` (engine: computes `retryAt`), `Laptop/WaitForStock` | a wait (`at` `retryAt`), then `OrderLaptop` again |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `Preparation/PrepareDesk` | a person's step |
| "Payroll needs the signed contract file; if it is not attached" | `Preparation/CheckContract` | a decision from data |
| "Payroll asks People Ops for it" | `Preparation/AskContract` | a person's step |
| "Payroll registers the contract" | `Preparation/RegisterContract` | a person's step (confirmation) |
| "When all three have confirmed" | `Publish` (engine: hands the confirmation to the parent), the join of `Prepare` | join on `children` |
| "If any of the three teams has not confirmed five working days before the start date" | `Preparation/Deadline`: `PlanDeadline` (engine: computes `deadlineAt`), `WaitDeadline` | a wait (`at`), beside the teams' work so that it is not interrupted |
| "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `Deadline/Escalate` | a person's choice; `moved` back to `PlanDeadline`; `cancelled` |
| "The welcome email goes out three working days before the start date" | `PlanDates` (engine: computes `emailAt`, `dayOneAt`, `surveyAt`), `HoldEmail`, `SendEmail` | a decision computing dates, a wait (`at` `emailAt`), a person's step |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `Welcome/ArrivalDetails` (engine: the facts nobody gave yet), `Welcome/WriteEmail` | a person's form; agent work for People Ops, bounded check |
| "The manager reviews it and either approves it or asks for changes" | `Welcome/ReviewEmail` | a person's step; `changesRequested` back to `WriteEmail` (loop through a person) |
| "at most two rounds; after that People Ops sends it as it stands and tells the manager" | `ReviewEmail` (`acceptedAsIs`, `maxChangeRounds`), `SendEmail` (writes `manager-notice.md`) | a bound; a notice |
| (engine) serving "On day one" | `WaitDayOne` | a wait (`at` `dayOneAt`) |
| "If no buddy was named, People Ops assigns one from the team" | `FirstWeek/CheckBuddy`, `FirstWeek/AssignBuddy` | a decision, a person's step |
| "On day one, the buddy (named by the manager in the request) meets the new hire" | `FirstWeek/MeetNewHire` | a person's step |
| "At the end of the week, the new hire answers a short survey (1–5 rating and a comment)" | `FirstWeek/WaitWeekEnd`, `FirstWeek/Survey` | a wait (`at` `surveyAt`), a person's step |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `FirstWeek/CheckRating` (`followUpRating`), `FirstWeek/FollowUp` | a decision, a person's step |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | `cancelled` out of `BeforeStart` from every state that waits: forms `withdrawPrepare`, `withdrawReview`, `withdrawHold`, `withdrawDayOne`; the decline of `Request`, `ArrivalDetails`, `SendEmail` | a cancel at any point of a phase |

## Sentences moved or left out

| source | where, why |
| --- | --- |
| "Use this checklist for every new employee from the signed offer to the end of their first week" | one run per new hire; no state |
| "each owned by a different team" | the roles and addressees of the child's states |
| "The welcome email goes out three working days before" (in step 4, after the review) | after `Welcome`: `HoldEmail` waits only when the review ended earlier; an email approved later goes at once |
| "If any of the three teams has not confirmed five working days before" (in step 4, after the email) | its order is by date, not by position: it runs during `Prepare` |
| Required contents: name, role, team, start date, laptop | fields of `Request`, checked by `CheckRequest`, passed to each `Preparation` |
| Required contents of the email: start time, who to ask for, schedule | `ArrivalDetails` → `arrival` → `WriteEmail`'s inputs and check |
| Required contents of the email: desk number | `PrepareDesk` → `preparation/facilities.txt` → `deskNumber` → `WriteEmail`'s check |
| the signed contract file, the buddy ("named by the manager in the request") | optional fields of `Request`: the source routes their absence itself |
| an offer withdrawn while the agent writes (`WriteEmail`) | no form there: the work lasts minutes, and `ReviewEmail` after it takes the withdrawal |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| IT done: asset tag, three accounts created | `itConfirmed` rule |
| Facilities done: desk number, badge ready | `deskConfirmed` rule |
| Payroll done: registered, the contract file known | `contractRegistered` rule |
| onboarding "complete when the survey is in and, if needed, the follow-up is held" | `complete` from `CheckRating` or `FollowUp` |
| a team declines its form (owner answer `teams`) | `notYet`: asked again; the deadline escalates |
| the Head of People declines to decide | `undecided`: asked again (the source gives them two answers only) |
| the manager declines the laptop choice | `wait` (did not pick the other model) |
| the manager declines the review | `notReviewed`: the email goes without their approval, and they are told |
| the manager asks for changes without naming any | `incomplete` in `ReviewEmail`: asked again with a reason |
| People Ops declines to assign a buddy, the buddy declines the meeting | `noBuddy`, `notMet`: on to the survey, `buddyMet` false |
| the new hire declines the survey, People Ops the follow-up (owner answer `survey`) | end `incomplete` |
| the email never passes its check, the agent fails | `revise` back to `WriteEmail`, ends `checkFailed`, `failed` |
| an unusable form answer | `reask`, the engine's own |
| loops | `Request`–`CheckRequest`; `OrderLaptop`–`ChooseLaptop`(–`WaitForStock`); `Escalate`–`PlanDeadline`; `WriteEmail`–`ReviewEmail`, two rounds |

Two sentences, one case: "The manager reviews it and either approves it or asks for changes" and "at most two rounds; after that People Ops sends it as it stands": at the third request the second sentence wins (`acceptedAsIs`), pinned in `cases.json`.

## Outside resources

| resource | carried by |
| --- | --- |
| the laptop order, the accounts, the badge, the payroll system, the email system | people act in them and confirm in a form; no fake |
| the signed contract file | a link or path in the request (`contract`), read by Payroll |

## Cast

| role | states | sends |
| --- | --- | --- |
| hiring manager (starts the run: `Onboarding`) | `Request`, `ChooseLaptop`, `ReviewEmail` | `submitted`, `cancelled` (`Request`), `otherModel`, `wait`, `approved`, `changesRequested`, `incomplete` (`ReviewEmail`), `notReviewed` |
| People Ops | `ArrivalDetails`, `SendEmail`, `HoldEmail`, `WaitDayOne`, `AskContract`, `AssignBuddy`, `FollowUp` | `detailed`, `sent`, `cancelled` (`ArrivalDetails`), `cancelled` (`SendEmail`), `cancelled` (`HoldEmail`), `cancelled` (`WaitDayOne`), `cancelled` (`ReviewEmail`), `cancelled` (`Prepare`), `offerStands` (declines a withdrawal form: it opens again), `provided`, `notYet` (`AskContract`), `buddyAssigned`, `noBuddy`, `complete` (`FollowUp`), `incomplete` (`FollowUp`) |
| IT | `OrderLaptop` | `itConfirmed`, `outOfStock`, `notYet` (`OrderLaptop`) |
| Facilities | `PrepareDesk` | `deskConfirmed`, `notYet` (`PrepareDesk`) |
| Payroll | `RegisterContract` | `contractRegistered`, `notYet` (`RegisterContract`) |
| Head of People | `Escalate` | `moved`, `undecided`, `cancelled` (`Escalate`) |
| buddy | `MeetNewHire` | `met`, `notMet` |
| new hire | `Survey` | `surveyed`, `incomplete` (`Survey`) |
| (check) | `CheckRequest`, `WriteEmail`, `ReviewEmail` | `returned`, `accepted`, `written`, `revise`, `checkFailed`, `acceptedAsIs` |
| (decision) | `ChooseStrand`, `CheckContract`, `PlanRetry`, `PlanDeadline`, `PlanDates`, `CheckBuddy`, `CheckRating` | `it`, `facilities`, `payroll`, `deadline`, `attached`, `notAttached`, `planned`, `buddyNamed`, `noBuddyNamed`, `lowRating`, `complete` (`CheckRating`) |
| (handler) | `Publish` | `confirmed` |
| (join) | `Prepare` | `allConfirmed` |
| (clock) | `WaitForStock`, `WaitDeadline`, `HoldEmail`, `WaitDayOne`, `WaitWeekEnd` | `nextWorkingDay`, `deadlinePassed`, `sendingDay`, `dayOne`, `weekEnded` |

## Goals

- `Onboarding`, "prepared for, welcomed": `BeforeStart` (holds at `complete`, `incomplete`).
- `Onboarding`, "met on day one, surveyed, with the follow-up held when the rating asks for it": `FirstWeek` (`complete`); at `incomplete` the survey or the follow-up is lacking, `status` says which.
- `Onboarding`, "when the onboarding is cancelled … status says why": `BeforeStart` (`cancelled`); `FirstWeek` (`incomplete`).
- the email never passed its check (`checkFailed`), the writing failed (`failed`): `WriteEmail`.
- `BeforeStart`, "the request is complete": `Request`, `CheckRequest`; "IT, Facilities and Payroll have confirmed": `Prepare`; "the welcome email is sent": `PlanDates`, `Welcome`, `HoldEmail`, `SendEmail`; "day one has come": `WaitDayOne`; "status says why": every state sending `cancelled`.
- `Welcome`, "the start time, the desk number, who to ask for at reception and the first-week schedule": `ArrivalDetails`, `WriteEmail`; "whether the manager approved it": `ReviewEmail`.
- `FirstWeek`, "whether the buddy met the new hire": `CheckBuddy`, `AssignBuddy`, `MeetNewHire`; "the survey is in": `WaitWeekEnd`, `Survey`; "the follow-up is held": `CheckRating`, `FollowUp`.
- `Preparation`, "its confirmation": `Laptop`, `PrepareDesk`, `CheckContract`, `AskContract`, `RegisterContract`, `Publish`; "the start date in force": `Deadline`.
- `Laptop`, "asset tag, accounts": `OrderLaptop`, `ChooseLaptop`, `PlanRetry`, `WaitForStock`. `Deadline`, "the start date in force, unless cancelled": `PlanDeadline`, `WaitDeadline`, `Escalate`.
- Actions: "escalates to the Head of People" (`Escalate`, People Ops through the clock); "tells the manager" (`SendEmail`, People Ops); "asks People Ops for it" (`AskContract`, Payroll).
