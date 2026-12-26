# MAPPING

Two processes: `NewHireOnboarding` (the root) and `PreparationTask` (one team's task, spawned once per team by `NewHireOnboarding/AwaitConfirmations`). The composites are `NewHireOnboarding/Request`, `NewHireOnboarding/Preparation`, `NewHireOnboarding/Welcome`, `NewHireOnboarding/FirstWeek`, `NewHireOnboarding/DayOneWithBuddy` and `NewHireOnboarding/EndOfWeekSurvey`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `NewHireOnboarding/FillRequest` (in `NewHireOnboarding/Request`) | a person's step |
| "If any of these is missing" | `NewHireOnboarding/CheckRequest` | a decision from data |
| "People Ops returns the request with a note saying what is missing, and the manager completes it" | `NewHireOnboarding/ReturnRequest`, back to `NewHireOnboarding/FillRequest` | a person's step, a loop |
| "Three things then happen in parallel, each owned by a different team" | `NewHireOnboarding/PrepareArrival`, `NewHireOnboarding/AwaitConfirmations` (in `NewHireOnboarding/Preparation`), child `PreparationTask/PreparationTask` | a parallel group: the tasks are set up, then spawned and joined |
| (engine) each spawned team task goes to its own first step | `PreparationTask/RoutePreparationTask` | a router |
| (engine) each team's answer is published for the parent: "When all three have confirmed" | `PreparationTask/ReportPreparationTask` | a handler writing shared data |
| "IT orders the laptop" | `PreparationTask/OrderLaptop` | a person's step |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `PreparationTask/ChooseLaptopOrWait` | a person's choice |
| "waiting means IT tries again the next working day" | `PreparationTask/AwaitNextWorkingDay` | a wait, reported by IT |
| "and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop" | `PreparationTask/CreateAccounts` | a person's step |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `PreparationTask/PrepareBadgeAndDesk` | a person's step |
| "Payroll registers the contract. Payroll needs the signed contract file" | `PreparationTask/CheckContract`, `PreparationTask/RegisterContract` | a decision, a person's step |
| "if it is not attached, Payroll asks People Ops for it" | `PreparationTask/ProvideContract` | a person's step |
| "When all three have confirmed" | `NewHireOnboarding/AwaitConfirmations` | a wait and a join |
| "People Ops escalates to the Head of People, who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `NewHireOnboarding/DecideStartDate` | a person's decision |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `NewHireOnboarding/WriteWelcomeEmail` (in `NewHireOnboarding/Welcome`) | a person's step |
| "The manager reviews it and either approves it or asks for changes" | `NewHireOnboarding/ReviewWelcomeEmail` | a person's choice with text |
| "The welcome email goes out three working days before the start date" | `NewHireOnboarding/AwaitSendDay`, `NewHireOnboarding/SendWelcomeEmail` | a wait, a person's step |
| "On day one, the buddy (named by the manager in the request) meets the new hire" | `NewHireOnboarding/AwaitDayOne`, `NewHireOnboarding/MeetNewHire` (in `NewHireOnboarding/DayOneWithBuddy`, in `NewHireOnboarding/FirstWeek`) | a wait, a person's step |
| "If no buddy was named, People Ops assigns one from the team" | `NewHireOnboarding/CheckBuddy`, `NewHireOnboarding/AssignBuddy` | a decision, a person's step |
| "At the end of the week, the new hire answers a short survey (1–5 rating and a comment)" | `NewHireOnboarding/AwaitEndOfWeek`, `NewHireOnboarding/AnswerSurvey` (in `NewHireOnboarding/EndOfWeekSurvey`) | a wait, a person's step |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `NewHireOnboarding/CheckRating`, `NewHireOnboarding/HoldFollowUp` | a decision, a person's step |

## Moved and left out

| source | where and why |
| --- | --- |
| "Owner: People Operations" | the `People Ops` role in the Cast; no state of its own |
| "Use this checklist for every new employee from the signed offer to the end of their first week" | the scope of one run of `NewHireOnboarding`: out of scope as a step, since starting a run per new employee is done outside it |
| "email, chat, code hosting" | no account system is called (outside resource below): IT creates them by hand in `PreparationTask/CreateAccounts` |
| the headings "Before the start date", "First week" | out of scope: headings; they match the composites |

## Done when, ends, otherwise

| row | route and check |
| --- | --- |
| done: "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `completed`: from `NewHireOnboarding/CheckRating` (rating above `lowRatingThreshold`, survey in from `NewHireOnboarding/AnswerSurvey`) or from `NewHireOnboarding/HoldFollowUp` (follow-up held) |
| end `completed` requires, on every route in | the survey is in and, when its rating is 2 or below, the follow-up is held |
| end `cancelled` requires, on every route in | the onboarding is cancelled and the phase's end-cause says why: the Head of People cancelled, People Ops recorded the offer withdrawn, or a decline of the request, its return or the start-date decision. Routes: `NewHireOnboarding/FillRequest`, `ReturnRequest`, `AwaitConfirmations`, `DecideStartDate`, `WriteWelcomeEmail`, `ReviewWelcomeEmail`, `AwaitSendDay`, `SendWelcomeEmail`, `AssignBuddy`, `AwaitDayOne` |
| end `notCompleted` requires, on every route in | neither cancelled nor complete, and the declined step is named: `NewHireOnboarding/WriteWelcomeEmail`, `SendWelcomeEmail`, `AssignBuddy`, `MeetNewHire`, `AnswerSurvey`, `HoldFollowUp` |
| ends of `PreparationTask`: `confirmed`, `declined` | written to shared data by `PreparationTask/ReportPreparationTask`; `NewHireOnboarding/AwaitConfirmations` joins them |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | People Ops records it in the forms that stay open before day one: the `cancelled` events above. No later state offers it |
| a team declines its task instead of being late | `declined` in the child, then `taskDeclined` and `NewHireOnboarding/DecideStartDate` at once |
| the manager declines the review | `declined` (`ReviewWelcomeEmail`): on to `NewHireOnboarding/AwaitSendDay` |
| the review is unfinished on the send day | `sendDayReached` (`ReviewWelcomeEmail`): the email goes as it stands and the manager is told |
| "at most two rounds; after that People Ops sends it as it stands and tells the manager" | `finalChangesMade`: no third review; `NewHireOnboarding/SendWelcomeEmail` asks that the manager be told |
| People Ops declines to report day one or the end of the week | `declined` (`AwaitDayOne`): on to `NewHireOnboarding/MeetNewHire`; `declined` (`AwaitEndOfWeek`): on to `NewHireOnboarding/AnswerSurvey` |

## Loops

| loop | bound |
| --- | --- |
| `NewHireOnboarding/ReturnRequest` back to `NewHireOnboarding/FillRequest` (`returned`, then `submitted`) | none: the source repeats until nothing is missing; declining ends it |
| `PreparationTask/AwaitNextWorkingDay` back to `PreparationTask/OrderLaptop` (`retryDayCame`) | none: ends when the laptop is ordered, the step is declined or the onboarding ends |
| `PreparationTask/ChooseLaptopOrWait` back to `PreparationTask/OrderLaptop` (`otherModelPicked`) | none |
| `NewHireOnboarding/DecideStartDate` back to `NewHireOnboarding/AwaitConfirmations` (`moved`) | none: the Head of People may cancel instead |
| `DecideStartDate`, through `AwaitConfirmations`, gives a declined task again at `PreparationTask/OrderLaptop`, `ChooseLaptopOrWait`, `CreateAccounts`, `PrepareBadgeAndDesk` or `CheckContract` (`choiceResumed`, `accountsResumed`, `laptopTask`, `badgeTask`, `contractTask`) | none: each needs a new decision of the Head of People |
| `NewHireOnboarding/ReviewWelcomeEmail` back to `NewHireOnboarding/WriteWelcomeEmail` (`changesAsked`) | `maxChangeRounds` (2) rounds of changes; the model's bound of 3 counts the writings |

## Outside resources

| resource | fake |
| --- | --- |
| accounts (email, chat, code hosting) | a folder of files: the account request is written there and IT's confirmation is the step's answer; no account system is called |
| outgoing email | an outbox folder, one message file per email; People Ops adds the address from the signed offer and sends it |

## Conflicts

The model records no conflict between sentences of the source. The one order chosen where the source is silent: the send day wins over an unfinished review ("The welcome email goes out three working days before the start date").

## Cast

| role | states | sends |
| --- | --- | --- |
| hiring manager (starts the run: `NewHireOnboarding`) | `FillRequest`, `ReviewWelcomeEmail`, `ChooseLaptopOrWait` | `submitted`, `cancelled` (`FillRequest`), `approved`, `changesAsked`, `declined` (`ReviewWelcomeEmail`), `otherModelPicked`, `waitChosen`, `declined` (`ChooseLaptopOrWait`) |
| People Ops | `ReturnRequest`, `AwaitConfirmations`, `ProvideContract`, `WriteWelcomeEmail`, `AwaitSendDay`, `SendWelcomeEmail`, `AssignBuddy`, `AwaitDayOne`, `AwaitEndOfWeek`, `HoldFollowUp` | `returned`, `cancelled` (`ReturnRequest`), `cancelled` (`AwaitConfirmations`), `escalated`, `declined` (`AwaitConfirmations`), `provided`, `declined` (`ProvideContract`), `written`, `finalChangesMade`, `notCompleted` (`WriteWelcomeEmail`), `cancelled` (`WriteWelcomeEmail`), `cancelled` (`ReviewWelcomeEmail`), `sendDayReached` (`ReviewWelcomeEmail`), `sendDayReached` (`AwaitSendDay`), `cancelled` (`AwaitSendDay`), `sent`, `notCompleted` (`SendWelcomeEmail`), `cancelled` (`SendWelcomeEmail`), `buddyAssigned`, `cancelled` (`AssignBuddy`), `notCompleted` (`AssignBuddy`), `dayOneCame`, `cancelled` (`AwaitDayOne`), `declined` (`AwaitDayOne`), `weekEnded`, `declined` (`AwaitEndOfWeek`), `completed` (`HoldFollowUp`), `notCompleted` (`HoldFollowUp`) |
| IT | `OrderLaptop`, `AwaitNextWorkingDay`, `CreateAccounts` | `ordered`, `outOfStock`, `declined` (`OrderLaptop`), `retryDayCame`, `declined` (`AwaitNextWorkingDay`), `confirmed` (`CreateAccounts`), `declined` (`CreateAccounts`) |
| Facilities | `PrepareBadgeAndDesk` | `confirmed` (`PrepareBadgeAndDesk`), `declined` (`PrepareBadgeAndDesk`) |
| Payroll | `RegisterContract` | `confirmed` (`RegisterContract`), `declined` (`RegisterContract`) |
| Head of People (out of run) | `DecideStartDate` | `moved`, `cancelled` (`DecideStartDate`) |
| buddy (out of run) | `MeetNewHire` | `met`, `notCompleted` (`MeetNewHire`) |
| new hire (out of run) | `AnswerSurvey` | `surveyed`, `notCompleted` (`AnswerSurvey`) |
| (check, decision, clock) | `CheckRequest`, `PrepareArrival`, `RoutePreparationTask`, `CheckContract`, `CheckBuddy`, `CheckRating` | `complete`, `incomplete`, `started`, `choiceResumed`, `accountsResumed`, `laptopTask`, `badgeTask`, `contractTask`, `attached`, `notAttached`, `buddyNamed`, `buddyMissing`, `ratingLow`, `completed` (`CheckRating`) |
| (handler, join) | `AwaitConfirmations`, `ReportPreparationTask` | `confirmed` (`AwaitConfirmations`), `taskDeclined`, `confirmed` (`ReportPreparationTask`), `declined` (`ReportPreparationTask`) |

`cancelled` of `FillRequest` also comes from People Ops (the offer withdrawn) and `cancelled` of `DecideStartDate` also from People Ops; each row names one sender, and the end-cause variable tells them apart.

## Goals

- `NewHireOnboarding`'s outcome "completed, cancelled with its cause, or not completed with the declined step named": `completed` from `CheckRating` or `HoldFollowUp`; `cancelled` from the states listed under the ends; `notCompleted` from the states listed under the ends. Engine ends: `failed` (a state or child fails in the engine), `checkFailed`.
- `Request`'s outcome "the onboarding request is complete": `CheckRequest` (`complete`), after `FillRequest` and any `ReturnRequest`.
- `Preparation`'s outcome "IT, Facilities and Payroll have all confirmed for the current start date": `AwaitConfirmations` (`confirmed`); the asset tag from `CreateAccounts`, the desk number from `PrepareBadgeAndDesk`, the registration from `RegisterContract`, a moved date from `DecideStartDate`.
- `Welcome`'s outcome "the welcome email is sent": `SendWelcomeEmail` (`sent`).
- `FirstWeek`'s outcome "the survey is in and any needed follow-up is held": `EndOfWeekSurvey`; the buddy from `FillRequest` or `AssignBuddy`.
- `DayOneWithBuddy`'s outcome "the buddy has met the new hire": `MeetNewHire`.
- `EndOfWeekSurvey`'s outcome "the survey is in and any needed follow-up is held": `AnswerSurvey`, `CheckRating`, `HoldFollowUp`.
- `PreparationTask`'s outcome "the team's answer is in the run's shared data": `ReportPreparationTask`.
