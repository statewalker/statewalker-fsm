# MAPPING: New hire onboarding

Two processes: `Onboarding` (root) and `TeamPreparation`, a child per team (IT, Facilities, Payroll).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)." | `Onboarding/FillRequest` | a person's form |
| "If any of these is missing, People Ops returns the request with a note saying what is missing" | `Onboarding/CheckRequest` | a decision from data; it composes `note` for People Ops |
| "and the manager completes it" | `Onboarding/CompleteRequest` | a person's form showing `note`, pre-filled; back to `CheckRequest` |
| (engine) the dates counted from "the start date" in step 4, "day one" and "the end of the week" | `Onboarding/CountDays`, `Onboarding/Schedule` | decisions computing `startDay`, then `startAt`, `emailAt`, `escalateAt`, `weekEndAt` |
| "Three things then happen in parallel, each owned by a different team" | `Onboarding/Prepare` | a parallel group: one `TeamPreparation` child per team, and the join |
| (engine) which team a child works for | `TeamPreparation/PickTeam` | a decision on the parameter `team` |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop." | `TeamPreparation/OrderLaptop` | a person's form: order, accounts, asset tag |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `TeamPreparation/ChooseModel` | a person's choice |
| "waiting means IT tries again the next working day" | `TeamPreparation/PlanRetry`, `TeamPreparation/AwaitRetry` | a decision computing `retryAt`, then a wait (`at`), back to `OrderLaptop` |
| "Facilities prepares the badge and the desk. They confirm with the desk number." | `TeamPreparation/PrepareDesk` | a person's form: badge, desk number |
| "Payroll needs the signed contract file" | `TeamPreparation/CheckContract` | a decision on the parameter `contract` |
| "if it is not attached, Payroll asks People Ops for it" | `TeamPreparation/AskContract` | a person's form |
| "Payroll registers the contract." | `TeamPreparation/RegisterContract` | a person's confirmation |
| (engine) "When all three have confirmed": a child's confirmation reaching its parent | `TeamPreparation/Confirm` | a composed shared file, `confirmations/<team>.txt` |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `Onboarding/WriteEmail` | agent work on behalf of People Ops, its table checking the four items; bounded (`rounds`, `checkFailed`) |
| "at most two rounds; after that People Ops sends it as it stands" | `Onboarding/CheckRounds` | a decision: `changeRounds` against `maxChangeRounds` |
| "The manager reviews it and either approves it or asks for changes" | `Onboarding/ReviewEmail` | a person's approval; changes go back to `WriteEmail` |
| "The welcome email goes out three working days before the start date." | `Onboarding/HoldEmail`, `Onboarding/SendEmail` | a wait (`at` `emailAt`), then a composed file `sent-email.md` |
| "and tells the manager" | `Onboarding/SendEmail` | a notice: `manager-notice.md`, composed when the email goes out as it stands |
| "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People" | `Onboarding/Prepare` | the timer `at` `escalateAt` |
| "who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `Onboarding/Escalate` | a person's form; `moved` recomputes the dates and goes back to `Prepare` |
| "On day one" | `Onboarding/AwaitDayOne` | a wait (`at` `startAt`) |
| "the buddy (named by the manager in the request)" / "If no buddy was named" | `Onboarding/CheckBuddy` | a decision on `buddy` |
| "People Ops assigns one from the team" | `Onboarding/AssignBuddy` | a person's form |
| "On day one, the buddy … meets the new hire" | `Onboarding/MeetNewHire` | a person's confirmation |
| "At the end of the week" | `Onboarding/AwaitWeekEnd` | a wait (`at` `weekEndAt`: Friday of the start week, 15:00 UTC) |
| "the new hire answers a short survey (1–5 rating and a comment)" | `Onboarding/Survey` | a person's form |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `Onboarding/CheckRating`, `Onboarding/FollowUp` | a decision (`followUpRating`), a person's confirmation |
| "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `Onboarding/Close` | a composed file `onboarding-record.md`, and the final decision |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one." | a form `withdraw<State>` in `FillRequest`, `CompleteRequest`, `Prepare`, `Escalate`, `WriteEmail`, `ReviewEmail`, `HoldEmail`, `AwaitDayOne`; `Onboarding/Cancel` | a cancel at any point; `Cancel` composes `cancellation.md` |

## Moved, out of scope, narrowed

| source | where |
| --- | --- |
| "Owner: People Operations. Use this checklist for every new employee from the signed offer …" | context: one run per new hire, started by People Ops |
| "the signed offer" | out of scope: the run starts once the offer is signed |
| "working day" | Monday to Friday; public holidays are a departure (the run holds no calendar) |
| "IT orders the laptop and creates the accounts", the badge, the contract's registration | done by the teams in their own systems; the process records their confirmation, so no fake |
| "The welcome email goes out" | the process writes `sent-email.md` for the mail system; it calls none |

## Required contents of the welcome email

| item | carried by | checked by |
| --- | --- | --- |
| "start time" | the parameter `startTime` | `containsLoose` in `drafted` |
| "desk number" | `deskNumber`, from Facilities' confirmation | `containsLoose` in `drafted` |
| "who to ask for at reception" | the parameter `receptionContact` | `containsLoose` in `drafted` |
| "the first-week schedule" | the parameter `firstWeekSchedule` | the heading `Your first week`, and each line in the file |

## Done when, otherwise, loops, conflicts

| row | route |
| --- | --- |
| IT done: asset tag and accounts | `ordered` tests both; otherwise the form is asked again (`reask`) |
| Facilities done: desk number and badge | `deskReady` tests both; otherwise `reask` |
| Payroll done: contract registered | `registered` |
| all three done | `prepared` tests every child's end and the three confirmation files |
| loop: request returned until complete | `incomplete`, `submitted`; unbounded (the manager may decline) |
| loop: out of stock | `outOfStock`, then `switched` or `waiting`, `planned`, `retryDue`; unbounded in the child, ended by the parent's escalation |
| a team, or People Ops for the contract, declines | the child ends `unconfirmed`; when the other teams are done, `teamUnconfirmed` goes to `Escalate` at once (owner's answer) |
| loop: escalation | `moved` to `CountDays`, `Schedule`, `Prepare`; only unconfirmed teams are started again |
| a move without a usable date | `dateUnusable`: `Escalate` asks again with the reason |
| the Head of People declines the form | `notMoved`: cancelled, the cause saying so |
| the email lacks a required item | `revise` back to `WriteEmail`; `checkFailed` after three attempts |
| loop: changes to the email | `changesAsked`; two rounds, then `asItStands` with no third review (owner's answer) |
| the manager declines the review | `reviewDeclined`: the email goes out, `emailStatus` saying so |
| People Ops declines a withdrawal form while the run only waits | `kept`: the same wait, the form open again |
| nobody can be assigned as buddy; the buddy did not meet the new hire | `noBuddy`, `notMet`: the week goes on, `meeting` saying so |
| the survey or the follow-up is declined | `surveyDeclined`, `notHeld`: the `incomplete` end (owner's answer) |
| the request is declined | `notRequested`: cancelled |
| conflict: "When all three have confirmed" (step 3) and "If any of the three teams has not confirmed five working days before" (step 4) | the join wins when all have confirmed; otherwise the timer; two `Prepare` cases in `cases.json` |
| conflict: "asks for changes" and "after that People Ops sends it as it stands" | `CheckRounds` decides before each review; three cases in `cases.json` |

## Outside resources

| resource | in the process |
| --- | --- |
| the signed contract file | the parameter `contract` (a path or link, never opened), or `AskContract` |
| IT's, Facilities' and Payroll's systems, the mail system | none called |

## Cast

| role | states | sends |
| --- | --- | --- |
| People Ops (starts the run: `Onboarding`) | `FillRequest`, `CompleteRequest`, `Prepare`, `Escalate`, `WriteEmail`, `ReviewEmail`, `HoldEmail`, `AwaitDayOne`, `AssignBuddy`, `FollowUp`, `AskContract` | `withdrawn` (assumed: the source does not say who records it), `kept`, `assigned`, `noBuddy`, `held`, `notHeld`, `contractGiven`, `unconfirmed` (`AskContract`) |
| hiring manager | `FillRequest`, `CompleteRequest`, `ReviewEmail`, `ChooseModel` | `submitted`, `notRequested`, `approved`, `changesAsked`, `reviewDeclined`, `switched`, `waiting` |
| Head of People | `Escalate` | `moved`, `notMoved` |
| IT | `OrderLaptop` | `ordered`, `outOfStock`, `unconfirmed` (`OrderLaptop`) |
| Facilities | `PrepareDesk` | `deskReady`, `unconfirmed` (`PrepareDesk`) |
| Payroll | `RegisterContract` | `registered`, `unconfirmed` (`RegisterContract`) |
| buddy | `MeetNewHire` | `met`, `notMet` |
| new hire | `Survey` | `answered`, `surveyDeclined` |
| (check) | `WriteEmail`, `Escalate`, `CheckRequest` | `drafted`, `revise`, `checkFailed`, `dateUnusable`, `complete`, `incomplete` (`CheckRequest`) |
| (decision) | `CountDays`, `Schedule`, `CheckRounds`, `CheckBuddy`, `CheckRating`, `Close`, `PickTeam`, `PlanRetry`, `CheckContract` | `counted`, `scheduled`, `reviewDue`, `asItStands`, `named`, `unnamed`, `followUpNeeded`, `satisfied`, `completed`, `incomplete` (`Close`), `it`, `facilities`, `payroll`, `planned`, `attached`, `missing` |
| (join) | `Prepare` | `prepared`, `teamUnconfirmed` |
| (handler) | `SendEmail`, `Cancel`, `Confirm` | `sent`, `cancelled`, `confirmed` |
| (clock) | `Prepare`, `HoldEmail`, `AwaitDayOne`, `AwaitWeekEnd`, `AwaitRetry` | `escalated`, `emailDue`, `dayOne`, `weekEnded`, `retryDue` |

## Goals

- "The onboarding is complete: the survey is in" (`completed`): `Survey` (rating, surveyComment), `Close` (onboarding-record.md).
- "when its rating is low, the follow-up conversation is held" (`completed`): `CheckRating`, `FollowUp` (followUp).
- "closed as incomplete with what is missing" (`incomplete`): `Survey` or `FollowUp` (gap), `Close` (onboarding-record.md).
- "cancelled with its cause" (`cancelled`): the state it happened in (cancelCause, cancelReason), `Cancel` (cancellation.md).
- Engine ends, where no fact of the outcome holds: `failed` (the agent could not write the email), `checkFailed` (the email never passed its check), both from `WriteEmail`; `childFailed` (a team's child crashed), from `Prepare`.
- Actions the source assigns: the request `FillRequest`, `CompleteRequest` (hiring manager); laptop and accounts `OrderLaptop` (IT); badge and desk `PrepareDesk` (Facilities); the contract `RegisterContract` (Payroll), `AskContract` (People Ops); the welcome email `WriteEmail`, `SendEmail` (People Ops); its review `ReviewEmail` (hiring manager); telling the manager `SendEmail` (manager-notice.md); the escalation `Escalate` (Head of People); the buddy `AssignBuddy` (People Ops), `MeetNewHire` (buddy); the survey `Survey` (new hire); the follow-up `FollowUp` (People Ops).
- `TeamPreparation`'s outcome "confirmations/<team>.txt holds the team's confirmation": `OrderLaptop`, `PrepareDesk` or `RegisterContract` (confirmation), `Confirm` (the file); "the team ends unconfirmed": `unconfirmed`, no file.
