# MAPPING: New hire onboarding

Source: `evals/scenarios/s8-onboarding/source.md`. Two processes: `Onboarding` (root) and `TeamPreparation` (one child per team, chosen by its parameter `team`). The three owner answers are in `logs/owner-1.json`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `Onboarding/FillRequest` | a person's form; no field is required by the schema, so an incomplete request can be submitted and returned |
| "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it" | `Onboarding/CheckRequest` | a decision from data; `incomplete` back to `FillRequest`, the note in `missing`, shown by the reopened form |
| "Three things then happen in parallel, each owned by a different team" | `Onboarding/Prepare` | a parallel group: one `TeamPreparation` per team, joined on all three confirmations |
| (engine) the child's first step, for "each owned by a different team" | `TeamPreparation/PickTeam` | a decision on `team` |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop" | `TeamPreparation/OrderLaptop` | a person's form: result, asset tag, one box per account |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `TeamPreparation/PickLaptop` | a person's choice |
| "waiting means IT tries again the next working day" | `TeamPreparation/AwaitNextDay` | a wait (`after` 1d), then `OrderLaptop` again; departure 1 |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `TeamPreparation/PrepareDesk` | a person's form: badge ready, desk number |
| "Payroll registers the contract" | `TeamPreparation/RegisterContract` | a person's confirmation |
| "Payroll needs the signed contract file; if it is not attached" | `TeamPreparation/CheckContract` | a decision from data |
| "Payroll asks People Ops for it" | `TeamPreparation/RequestContract` | a person's form |
| (engine) hands each confirmation back, for "When all three have confirmed" | `TeamPreparation/Publish` | a composed file, `teams/<team>.txt` in the shared data |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `Onboarding/WriteEmail` | agent work for People Ops, its table checking each content; bounded (`rounds`) |
| (engine) the facts of that list the run does not hold | `Onboarding/GiveFacts` | a person's form: start time, reception, schedule |
| "The manager reviews it and either approves it or asks for changes" | `Onboarding/ReviewEmail` | a person's review; `changesAsked` back to `WriteEmail` |
| "at most two rounds; after that People Ops sends it as it stands" | `Onboarding/CheckRounds` | a decision: `changeRounds` against `maxChangeRounds` |
| "The welcome email goes out three working days before the start date" | `Onboarding/AwaitSendDate` | a wait (`at` `sendAt`) |
| "sends it as it stands and tells the manager" | `Onboarding/SendEmail` | a person sends and confirms; what to tell the manager is in the form's text, by `emailStatus` |
| "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People" | `Onboarding/Prepare` (`late`) | a timer (`at` `confirmBy`) |
| "who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `Onboarding/Escalate` | a person's decision; `moved` to `CheckRequest`, which counts the dates again |
| "the buddy (named by the manager in the request)" | `Onboarding/CheckBuddy` | a decision from data |
| "If no buddy was named, People Ops assigns one from the team" | `Onboarding/AssignBuddy` | a person's form |
| "On day one" | `Onboarding/AwaitDayOne` | a wait (`at` `startDate`) |
| "the buddy … meets the new hire" | `Onboarding/MeetNewHire` | a person's confirmation |
| "At the end of the week" | `Onboarding/AwaitWeekEnd` | a wait (`at` `surveyAt`) |
| "the new hire answers a short survey (1–5 rating and a comment)" | `Onboarding/Survey` | a person's form |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `Onboarding/FollowUp` | a person's confirmation, opened by `lowRating` (`followUpRating`) |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | `Onboarding/Cancel` | (engine) the one pass-through leaf of every cancel; `withdrawn` reaches it from each state that waits |

Composites: `Welcome` (`GiveFacts` to `SendEmail`: they share the email, the facts, the comment and the rounds) and `FirstWeek` (`MeetNewHire` to `FollowUp`: they share the rating, the comment and `buddyMet`). The root keeps ten states: the others share only root cells. `TeamPreparation` stays flat: a group per team would share only the parameter it is given, so it would hide nothing.

## Sentences moved, narrowed or left out

| source | where, and why |
| --- | --- |
| "Use this checklist for every new employee from the signed offer to the end of their first week" | one run per new employee; out of scope: starting the runs |
| "Owner: People Operations" | the role People Ops |
| "If no buddy was named, People Ops assigns one" (step 5, day one) | moved before `AwaitDayOne`: the buddy meets the new hire on day one, so has to be known by then |
| "The welcome email goes out" (step 4) and "A rating of 2" | the numbers are the parameters `sendWorkingDays`, `confirmWorkingDays`, `maxChangeRounds`, `followUpRating`, each with the source's value as default |
| "orders the laptop", "creates the accounts", "registers the contract", "sends" | people act in their own systems and report back in a form; the run touches no outside system, so there is no fake |
| "the signed contract file" | the run holds where the file is (a link or a path), not the file |

## Required contents of the welcome email

| item | carried by |
| --- | --- |
| start time | `GiveFacts` (`facts.startTime`), checked through `emailStartTime` |
| desk number | `PrepareDesk` → `teams/facilities.txt` → `deskNumber`, checked in the file |
| who to ask for at reception | `GiveFacts` (`facts.reception`), checked through `emailReception` |
| the first-week schedule | `GiveFacts` (`facts.schedule`), checked by the heading "Your first week" |

## Done when, otherwise

| source | rule or route |
| --- | --- |
| the request is complete | `CheckRequest.complete`: four fields present and not blank, and a date |
| "IT confirms with the asset tag" | `OrderLaptop.equipped`: a tag and all three accounts |
| "They confirm with the desk number" | `PrepareDesk.deskReady`: a number and the badge |
| Payroll has confirmed | `RegisterContract.registered` |
| "When all three have confirmed" | `Prepare.confirmed`: all children done and the three files in the shared data |
| a team declines its form (source silent) | `notConfirmed`, then `unconfirmed`: escalated as a team that has not confirmed |
| "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `Survey.onboarded`, `FollowUp.onboarded`; otherwise `incomplete` |

## Two sentences on one case

| sentences | order chosen |
| --- | --- |
| "The manager reviews it and either approves it or asks for changes" and "The welcome email goes out three working days before the start date", when the review is not settled by then | the date wins (owner): `ReviewEmail.due` sends it as it stands and the manager is told |
| "asks for changes (at most two rounds" and "People Ops sends it as it stands", on the second request | the second changes are made, then no third review (owner): `CheckRounds.roundsUsed`; `cases.json`, `CheckRounds` |
| "the onboarding is cancelled if the offer is withdrawn at any point before day one" and any open step | the withdrawal wins: `withdrawn` is the first rule of each state another person is working in |

## Ends and loops

| end or loop | what holds |
| --- | --- |
| `onboarded` | email sent, survey in, follow-up held when the rating asks for it |
| `cancelled` | `status`: offerWithdrawn, requestDeclined, cancelledByHead |
| `incomplete` | after day one the survey or the follow-up is missing (assumed: the source has no word for it) |
| `failed`, `checkFailed` | the email's writer could not work, or its email never passed the check |
| loop: `FillRequest` ↔ `CheckRequest` | until complete |
| loop: `WriteEmail` → `CheckRounds` → `ReviewEmail` → `WriteEmail` | `maxChangeRounds` |
| loop: `Escalate` → `CheckRequest` → `Prepare` | each time a date passes unconfirmed; only the teams without a confirmation are asked again (owner) |
| loop: `OrderLaptop` → `PickLaptop` → `OrderLaptop`, or through `AwaitNextDay` | until ordered |
| (engine) asked again: `Escalate` (`undated`), `ReviewEmail` (`uncommented`) | until a move has its date, a request for changes its comment. Rules of their own: the engine's re-ask waits for every form of the state, the open withdrawal form included |

## Withdrawal before day one

Every state before day one where someone other than People Ops works, or that waits, opens a small form for People Ops: `Prepare`, `Escalate`, `ReviewEmail`, `AwaitSendDate`, `AwaitDayOne`. On People Ops' own forms (`GiveFacts`, `SendEmail`, `AssignBuddy`) the decline, or a reject, says it. `FillRequest` is the manager's: declining it cancels. `WriteEmail` is an agent call of a minute with no form: the withdrawal is taken at the next state.

## Departures

| no | source | instead, and why |
| --- | --- | --- |
| 1 | "tries again the next working day" | `after` 1d: no rule may read the clock, so the wait cannot skip a weekend; a retry opened on a Saturday waits as an open form until IT is back |
| 2 | "working days" | Monday to Friday: the run holds no calendar of public holidays |

## Cast

| role | states | sends |
| --- | --- | --- |
| hiring manager (starts the run: `Onboarding`) | `FillRequest`, `ReviewEmail`, `PickLaptop` | `submitted`, `declined`, `approved`, `changesAsked`, `reviewDeclined`, `otherModel`, `waitForStock`, `noChoice` |
| People Ops | `Prepare`, `Escalate`, `GiveFacts`, `ReviewEmail`, `AwaitSendDate`, `SendEmail`, `AssignBuddy`, `AwaitDayOne`, `FollowUp`, `RequestContract` | `withdrawn`, `factsGiven`, `sent`, `assigned`, `onboarded` (`FollowUp`), `incomplete` (`FollowUp`), `contractGiven`, `notConfirmed` (`RequestContract`) |
| IT | `OrderLaptop` | `equipped`, `outOfStock`, `notConfirmed` (`OrderLaptop`) |
| Facilities | `PrepareDesk` | `deskReady`, `notConfirmed` (`PrepareDesk`) |
| Payroll | `RegisterContract` | `registered`, `notConfirmed` (`RegisterContract`) |
| Head of People | `Escalate` | `moved`, `headCancelled` |
| buddy | `MeetNewHire` | `met`, `notMet` |
| new hire | `Survey` | `lowRating`, `onboarded` (`Survey`), `incomplete` (`Survey`) |
| (check) | `CheckRequest`, `WriteEmail`, `Escalate`, `ReviewEmail` | `complete`, `incomplete` (`CheckRequest`), `written`, `revise`, `checkFailed`, `undated`, `uncommented` |
| (decision) | `PickTeam`, `CheckContract`, `CheckRounds`, `CheckBuddy`, `Cancel` | `itTeam`, `facilitiesTeam`, `payrollTeam`, `contractAttached`, `contractMissing`, `toReview`, `roundsUsed`, `buddyNamed`, `noBuddy`, `cancelled` |
| (join) | `Prepare` | `confirmed` (`Prepare`), `unconfirmed` |
| (handler) | `Publish` | `confirmed` (`Publish`) |
| (clock) | `Prepare`, `ReviewEmail`, `AwaitSendDate`, `AwaitDayOne`, `AwaitWeekEnd`, `AwaitNextDay` | `late`, `due`, `sendDay`, `dayOne`, `weekEnd`, `nextDay` |

## Goals

`Onboarding`:
- "the welcome email sent" (`onboarded`, `incomplete`): `Welcome`.
- "the survey in and, after a low rating, the follow-up held" (`onboarded`): `FirstWeek`.
- "status says why it was cancelled" (`cancelled`): `FillRequest`, `Prepare`, `Escalate`, `Welcome`, `AssignBuddy`, `AwaitDayOne` set it, `Cancel` closes.
- "left incomplete" (`incomplete`): `FirstWeek`.
- no welcome email could be written (`failed`, `checkFailed`): `WriteEmail`; an engine end, no status.
- serving these: a complete request and its dates, `FillRequest`, `CheckRequest`; the three confirmations and the desk number, `Prepare`; a new date, `Escalate`; the buddy, `CheckBuddy`, `AssignBuddy`; day one, `AwaitDayOne`.

`Welcome`:
- "start time … reception contact and first-week schedule": `GiveFacts` (the facts), `WriteEmail` (the email).
- "is sent": `AwaitSendDate` (its date), `SendEmail`.
- "the manager is told when it went out without their approval": `CheckRounds`, `ReviewEmail` (`emailStatus`), `SendEmail` (People Ops tells them).

`FirstWeek`:
- "The survey is in": `AwaitWeekEnd`, `Survey`.
- "the follow-up conversation is held": `FollowUp`.
- the buddy meets the new hire: `MeetNewHire`; not needed for the end (the source's "complete when" does not name it), shown to People Ops in `FollowUp`.

`TeamPreparation`:
- "IT's asset tag": `OrderLaptop`, with `PickLaptop` and `AwaitNextDay` when out of stock.
- "Facilities' desk number": `PrepareDesk`.
- "Payroll's registration": `CheckContract`, `RequestContract`, `RegisterContract`.
- the confirmation in the shared data: `Publish`; `PickTeam` picks the team's work.

Actions the source assigns: orders and accounts (`OrderLaptop`, IT); badge and desk (`PrepareDesk`, Facilities); registration (`RegisterContract`, Payroll); asking People Ops for the contract (`RequestContract`); escalation (`Escalate`, Head of People decides); telling the manager (`SendEmail`, People Ops); assigning a buddy (`AssignBuddy`, People Ops).
