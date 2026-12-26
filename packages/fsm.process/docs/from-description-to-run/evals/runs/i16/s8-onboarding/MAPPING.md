# MAPPING — New hire onboarding

Source: `evals/scenarios/s8-onboarding/source.md` ("New hire onboarding", owner People Operations).
Processes: `Onboarding` (root: composites `Preparation`, `FirstWeek`, leaf `Cancelled`), children `ItSetup`, `FacilitiesSetup`, `PayrollSetup` (one per team, spawned at once by `Setup`).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Use this checklist for every new employee from the signed offer to the end of their first week" | `Onboarding` (root), `Preparation`, `FirstWeek` | composites: before the start date, first week |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `Preparation/Request` (form `request`) | a person's step, re-asked until complete |
| "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it" | `Request` `incomplete` → `Request`, the note as reason and form message | (engine) check in the trigger, on People Ops' behalf; loop |
| "Three things then happen in parallel, each owned by a different team" | `Preparation/Setup` (spawns `ItSetup`, `FacilitiesSetup`, `PayrollSetup`, keys `it-r<n>`, `facilities-r<n>`, `payroll-r<n>`) | parallel group of three child kinds, a join on the shared data |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop" | `ItSetup/Order` (form `itOrder`) | a person (team) acting in outside systems and reporting back: a form, no fake |
| (asset tag or an account missing from IT's confirmation) | `Order` `incomplete` → `Order` | asked until given (loop) |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `Order` `outOfStock` → `ItSetup/AskManager` (form `stock`) | a person's choice |
| "waiting means IT tries again the next working day" | `ItSetup/Retry` (`nextDay` after `workingDayMs`) → `Order` | a wait; loop |
| "pick the other model" | `AskManager` `otherModel` → `Order`, `laptop` switched | loop |
| (engine) IT's confirmation to the parent | `ItSetup/RecordIt` → shared `confirmations/it.json` | code |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `FacilitiesSetup/Prepare` (form `facilities`), `incomplete` on a desk number of spaces | a person's step, asked until given |
| (engine) Facilities' confirmation to the parent | `FacilitiesSetup/RecordDesk` → shared `confirmations/facilities.json` | code |
| "Payroll registers the contract. Payroll needs the signed contract file" | `PayrollSetup/Register` (approval `register`, message naming the file) | a person's step (registration in Payroll's system, reported back) |
| "if it is not attached, Payroll asks People Ops for it" | `PayrollSetup/Contract` (`attached`, `missing`), `PayrollSetup/AskContract` (form `contract`; `provided`, `incomplete`) | a decision from data (start parameter `contractFile`), a person's step asked until given |
| (engine) Payroll's confirmation to the parent | `PayrollSetup/RecordPayroll` → shared `confirmations/payroll.json` | code |
| "When all three have confirmed" | `Setup` `allConfirmed` (all three files under shared `confirmations/`) → `Preparation/Gather` | (engine) join; code collecting the confirmations into `confirmations` |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `Preparation/Draft` (agent, role `peopleOpsWriter`) | agent work, checked, bounded |
| "The manager reviews it and either approves it or asks for changes" | `Preparation/Review` (approval `review`, showing `welcome-email.md`); `approved`, `changesRequested` → `Draft` | a person's approval with text; loop |
| "(at most two rounds; after that People Ops sends it as it stands and tells the manager)" | `Review` `acceptedAsIs` (third change request) → `SendWait`; `Send` writes `outbox/manager-notice.md` | bound; the bound's own event |
| "The welcome email goes out three working days before the start date" | `Preparation/SendWait` (`due` at `sendAt`), `Preparation/Send` (writes `outbox/welcome-email.md`) | a wait, then code writing what would be sent |
| "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People" | `Setup` `overdue` (clock past `escalateAt`) → `Preparation/Escalate` (form `escalation`) | a deadline, then a person's choice |
| "who either moves the start date (and the process continues with the new date)" | `Escalate` `moved` → `Setup`, `startAt`, `escalateAt`, `sendAt`, `surveyAt` recomputed; `unusable` (move without a date) → `Escalate` | loop: Setup re-spawns only the teams without a confirmation |
| "or cancels the onboarding" | `Escalate` `headCancelled` → end `headCancelled` | an end |
| (wait for day one) "On day one" | `Preparation/DayOneWait` (`dayOne` at `startAt`) | a wait; the exit of `Preparation` |
| "the buddy (named by the manager in the request) meets the new hire" | `FirstWeek/Buddy` (`named`, `unnamed`), `FirstWeek/Meet` (approval `meeting`; `met`, `notMet`) | a decision from data, a person's report |
| "If no buddy was named, People Ops assigns one from the team" | `FirstWeek/AssignBuddy` (form `buddy`; `assigned`, `noBuddy`) | a person's step |
| "At the end of the week" | `FirstWeek/SurveyWait` (`weekEnded` at `surveyAt`: the 5th working day from the start, 00:00 of the day after counting four) | a wait |
| "the new hire answers a short survey (1–5 rating and a comment)" | `FirstWeek/Survey` (form `survey`; `surveyIn`, `lowRating`, `surveyDeclined`) | a person's step; the trigger routes by rating |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `Survey` `lowRating` → `FirstWeek/FollowUp` (approval `followUp`; `held`, `followUpDeclined`) | a person's report |
| "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `FirstWeek/Completed` (`completed`) | pass-through: one exit for both routes |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | a `withdraw<State>` form (People Ops, assumed sender) on every waiting leaf of `Preparation`: `withdrawRequest`, `withdrawSetup`, `withdrawEscalate`, `withdrawDraft`, `withdrawReview`, `withdrawSend`, `withdrawDayOne`; each returns `offerWithdrawn` → end `offerWithdrawn` | cancel at any point of a phase (shapes.md) |
| (engine) one end for declined steps | `Cancelled` (`cancelled`) | pass-through at the root |

## Moved or left out

| sentence | where | why |
| --- | --- | --- |
| "Owner: People Operations" | `peopleOps` role in the `Cast`; senders `(assumed)` below | names who owns unnamed steps |
| "from the signed offer" | start parameter `offerStartDate` (the offer's start date, used when the request leaves the date empty), `contractFile` | the process starts from the signed offer; what it carries is a parameter (assumption, `RESULT.md`) |
| "each owned by a different team" | one child process per team | different kinds of work at once (children.md) |
| "to the end of their first week" | `FirstWeek` ends with `Completed` | the source's end |
| what IT, Facilities and Payroll do in their own systems | forms recording the result (`itOrder`, `facilities`, `register`) | a person acting in an outside system and reporting back: no agent, no fake (people.md) |
| "The welcome email goes out" | `Send` writes `outbox/welcome-email.md` | an outside action (email) is an output file (outside.md) |
| "and tells the manager" | `Send` writes `outbox/manager-notice.md` | a message to a person outside the form flow is an output file |
| sending to the new hire's address | out of scope | the request holds no address; the outbox file is what would be sent |

## Required contents of the welcome email

| item | carried to the writer by | checked by |
| --- | --- | --- |
| start time | start parameter `startTime` (+ `startDateText` from `Request`/`Escalate`) | `Draft` trigger: line `Start: … <startTime>` |
| desk number | `FacilitiesSetup/Prepare` → shared `confirmations/facilities.json` → `Gather` → `confirmations.deskNumber` | `Draft` trigger: line `Desk: <deskNumber>` |
| who to ask for at reception | `request.buddy` when named, else the hiring manager (assumption) | `Draft` trigger: line `At reception, ask for: <non-empty>` |
| the first-week schedule | start parameter `firstWeekSchedule` | `Draft` trigger: heading `## First week` followed by at least one line |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| done when the request has name, role, team, start date and laptop | `Request` `submitted`; otherwise `incomplete` → `Request` (loop, unbounded: the manager may decline) |
| done when IT confirms with the asset tag (and the accounts) | `Order` `ordered`; otherwise `incomplete` → `Order` (loop) |
| out of stock: other model / wait | `AskManager` `otherModel` → `Order`; `wait` → `Retry` → `nextDay` → `Order` (loops, unbounded: the manager may decline) |
| done when Facilities gives the desk number | `Prepare` `prepared`; otherwise `incomplete` → `Prepare` (loop) |
| contract attached or not | `Contract` `attached` → `Register`; `missing` → `AskContract` (`provided`, or `incomplete` → `AskContract`, loop) |
| done when all three have confirmed | `Setup` `allConfirmed` (the join on shared `confirmations/*`) |
| a team ends without confirming (IT, the manager, Facilities, People Ops or Payroll declined in a child) | `Setup` `teamDeclined` → `Escalate` (the team cannot confirm; escalated at once rather than at the deadline: decision in `RESULT.md`) |
| not all confirmed five working days before the start date | `Setup` `overdue` → `Escalate` |
| the Head of People moves the date | `Escalate` `moved` → `Setup` (loop: the process continues with the new date) |
| the Head of People cancels | `headCancelled` end |
| the manager approves / asks for changes | `Review` `approved` → `SendWait`; `changesRequested` → `Draft` (loop, two rounds) |
| a third change request | `Review` `acceptedAsIs` → `SendWait` (the bound: sent as it stands, the manager told) |
| the email lacks a required part | `Draft` `revise` → `Draft`; `checkFailed` on the third (loop, bounded, no person) |
| the writer fails or times out | `failed`, `timedOut` ends |
| buddy named / not named | `Buddy` `named` → `Meet`; `unnamed` → `AssignBuddy` |
| rating ≤ 2 / above | `Survey` `lowRating` → `FollowUp`; `surveyIn` → `Completed` |
| offer withdrawn before day one | `offerWithdrawn` from every waiting leaf of `Preparation` → end `offerWithdrawn` |
| declines | manager's request → `requestDeclined`; Head of People → `escalationDeclined`; new hire's survey → `surveyDeclined`; People Ops' follow-up → `followUpDeclined`: each → `Cancelled` → `cancelled`. Manager's review → `reviewDeclined` → `SendWait` (sent as it stands, the manager told). People Ops' buddy → `noBuddy`, the buddy's meeting → `notMet` (on without it). A team's form in a child → the child ends without confirming (`itDeclined`, `managerDeclined`, `facilitiesDeclined`, `contractDeclined`, `payrollDeclined`) → `teamDeclined`. |
| end `completed` | the survey is in, the follow-up held when the rating is ≤ 2; the welcome email was sent (`Send` before `DayOneWait`) |
| end `offerWithdrawn` | the offer was withdrawn before day one; nothing more is sent |
| end `headCancelled` | the Head of People cancelled after an escalation |
| end `cancelled` | a step the onboarding cannot do without was declined; `status` names it |
| ends `checkFailed`, `failed`, `timedOut` | the welcome email did not pass its check three times, or its writer failed |

Two sentences deciding one case differently: "If any of the three teams has not confirmed five working days before the start date, People Ops escalates" and "The welcome email goes out three working days before the start date": no conflict (escalation is only while waiting for the teams). "The onboarding is cancelled if the offer is withdrawn at any point before day one" and the Head of People's choice: both lead out; the withdrawal is checked first in every trigger (the more general rule, but any time; no path depends on order since one answer arrives at a time).

## Outside resources

| resource | model |
| --- | --- |
| IT's ordering and account systems, Facilities' badge system, Payroll's system | people acting there and reporting back by a form (no fake) |
| the signed contract file | start parameter `contractFile` (a path; Payroll reads it, the process only checks it is given) |
| email (the welcome email, the note to the manager) | output files `outbox/welcome-email.md`, `outbox/manager-notice.md` |
| the calendar (working days) | `workingDayMs`: at its default 86 400 000 weekends are skipped; paths shorten it |

## Cast

| role | states | sends |
| --- | --- | --- |
| hiringManager | `Request`, `Review`, `ItSetup/AskManager` | `submitted`, `requestDeclined`, `approved`, `changesRequested`, `reviewDeclined`, `otherModel`, `wait`, `managerDeclined` |
| peopleOps | `Request`, `Setup`, `Escalate`, `Gather`, `Draft`, `Review`, `SendWait`, `Send`, `DayOneWait` (withdraw forms), `AssignBuddy`, `FollowUp`, `PayrollSetup/AskContract` | `offerWithdrawn` (assumed: the owner records the withdrawal), `incomplete` of `Request` (assumed: the check on People Ops' behalf), `assigned`, `noBuddy`, `held`, `followUpDeclined`, `provided`, `contractDeclined`, `gathered` and `sent` (the handlers) |
| peopleOpsWriter (agent for People Ops) | `Draft` | `drafted`, `revise`, `checkFailed` (its output's check), `failed`, `timedOut` (engine) |
| it | `ItSetup/Order`, `Retry`, `RecordIt` | `ordered`, `incomplete`, `outOfStock`, `itDeclined`, `recorded` (handler) |
| facilities | `FacilitiesSetup/Prepare`, `RecordDesk` | `prepared`, `incomplete`, `facilitiesDeclined`, `recorded` (handler) |
| payroll | `PayrollSetup/Register`, `RecordPayroll` | `registered`, `payrollDeclined`, `recorded` (handler) |
| headOfPeople | `Escalate` | `moved`, `unusable` (its check), `headCancelled`, `escalationDeclined` |
| buddy | `Meet` | `met`, `notMet` |
| newHire | `Survey` | `surveyIn`, `lowRating`, `surveyDeclined` |
| (check, decision, clock, join) | `Setup`, `Buddy`, `Contract`, `Retry`, `SendWait`, `DayOneWait`, `SurveyWait`, `Review`, `Completed`, `Cancelled` | `allConfirmed`, `teamDeclined` (join), `overdue`, `nextDay`, `due`, `dayOne`, `weekEnded` (clock), `named`, `unnamed`, `attached`, `missing` (decisions), `acceptedAsIs` (the rounds check), `completed`, `cancelled` (pass-throughs) |

## Goals

- Root `Onboarding` outcome:
  - "outbox/welcome-email.md was sent with the start time, desk number, reception contact and first-week schedule": `Draft` (the text, checked), `Review` (approval or as it stands), `SendWait` + `Send` (the outbox file), fed by `Gather` (`confirmations`) from `Setup` and the children `ItSetup`/`RecordIt`, `FacilitiesSetup`/`RecordDesk`, `PayrollSetup`/`RecordPayroll`.
  - "the buddy step ran": `Buddy`, `AssignBuddy`, `Meet`.
  - "survey holds the rating and comment, with the follow-up held when ≤ 2": `SurveyWait`, `Survey`, `FollowUp`, `Completed`.
  - "the offer was withdrawn before day one": every `withdraw<State>` form, end `offerWithdrawn`.
  - "the Head of People cancelled": `Escalate`, end `headCancelled`; "moves the start date": `Escalate` `moved` (role headOfPeople) and `Setup` re-entered.
  - "someone declined a step the onboarding cannot do without": `Cancelled`.
  - "the welcome email failed its check or its writer failed": `Draft` (`checkFailed`, `failed`, `timedOut`).
- `Preparation` outcome: `Request`, `Setup`, `Escalate`, `Gather`, `Draft`, `Review`, `SendWait`, `Send`, `DayOneWait`.
- `FirstWeek` outcome: `Buddy`, `AssignBuddy`, `Meet`, `SurveyWait`, `Survey`, `FollowUp`, `Completed`.
- Actions the source assigns: "People Ops returns the request with a note" — `Request` (check on peopleOps' behalf); "IT orders … creates the accounts … confirms" — `ItSetup/Order` (it); "IT asks the manager" — `AskManager` (hiringManager); "IT tries again the next working day" — `Retry` (it); "Facilities prepares … confirm" — `FacilitiesSetup/Prepare` (facilities); "Payroll registers" — `PayrollSetup/Register` (payroll); "Payroll asks People Ops for it" — `AskContract` (peopleOps); "People Ops writes the welcome email" — `Draft` (peopleOpsWriter); "The manager reviews it" — `Review` (hiringManager); "People Ops sends it … and tells the manager" — `Send` (peopleOps); "People Ops escalates" — `Setup` `overdue` → `Escalate` (peopleOps opens the escalation); "moves the start date … or cancels" — `Escalate` (headOfPeople); "the buddy … meets the new hire" — `Meet` (buddy); "People Ops assigns one" — `AssignBuddy` (peopleOps); "the new hire answers a short survey" — `Survey` (newHire); "a follow-up conversation with People Ops" — `FollowUp` (peopleOps).
- Child outcomes: `ItSetup` — `Order`, `AskManager`, `Retry`, `RecordIt`; `FacilitiesSetup` — `Prepare`, `RecordDesk`; `PayrollSetup` — `Contract`, `AskContract`, `Register`, `RecordPayroll`. Their ends without confirming: `itDeclined`, `managerDeclined`, `facilitiesDeclined`, `contractDeclined`, `payrollDeclined`.
