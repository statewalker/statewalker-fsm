# MAPPING — New hire onboarding

Source: `evals/scenarios/s8-onboarding/source.md` ("New hire onboarding", owner People Operations). Processes: `Onboarding` (root), children `ItSetup`, `Facilities`, `Payroll` (one per team, spawned at once).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Use this checklist for every new employee from the signed offer to the end of their first week" | `Onboarding` (root): `Preparation` (before the start date), `FirstWeek` | composites |
| "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)" | `Preparation/Request` | a person's step (hiring manager), asked until complete; the start date defaults to the signed offer's (`startAt`) |
| "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it" | `Request` `incomplete` back to `Request`, note `note` | (check) on People Ops' behalf, loop |
| "Three things then happen in parallel, each owned by a different team" | `Preparation/Teams`, children `ItSetup`, `Facilities`, `Payroll` | a parallel group (one child per team), a join on the shared data `teams/<team>.json` |
| "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop" | `ItSetup/Order`, `ItSetup/Publish` | a person's step (IT) with a checklist (three accounts, asset tag), code |
| "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `Order` `outOfStock`, `ItSetup/LaptopChoice` | a person's choice (hiring manager) |
| "waiting means IT tries again the next working day" | `ItSetup/Retry` `retry` back to `Order` | a wait of one working day (`workingDayMs`) |
| "Facilities prepares the badge and the desk. They confirm with the desk number" | `Facilities/Prepare`, `Facilities/Publish` | a person's step (Facilities), code |
| "Payroll registers the contract. Payroll needs the signed contract file" | `Payroll/Contract`, `Payroll/Register`, `Payroll/Publish` | a decision from data (`contractFile`), a person's acknowledgement (Payroll), code |
| "if it is not attached, Payroll asks People Ops for it" | `Payroll/AskContract` | a person's step (People Ops), asked until given |
| "When all three have confirmed" | `Teams` `confirmed` | (join) |
| "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule" | `Preparation/Welcome` | agent work (People Ops), checked, bounded |
| "The manager reviews it and either approves it or asks for changes" | `Preparation/Review` | a person's choice with text (hiring manager), showing `welcome.md` |
| "(at most two rounds; after that People Ops sends it as it stands and tells the manager)" | `Review` `acceptedAsIs`, `Send` writes `outbox/manager-notice.md` | (check) bound, a notice as an output file |
| "The welcome email goes out three working days before the start date" | `Preparation/SendWait`, `Preparation/Send` | a wait until `startAt` − 3 working days, code writing `outbox/welcome-email.md` |
| "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People" | `Teams` `overdue` (clock), `Teams` `unconfirmed` (a team's child ended without confirming) | (clock), (join) |
| "who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `Preparation/Escalate` `moved` back to `Teams`, `stopped` | a person's choice (Head of People) |
| (engine) every cancel cause ends on one end | `Preparation/Cancelled` | pass-through sending `cancelled` |
| "On day one" | `Preparation/DayOne` `started` | a wait until `startAt` |
| "the buddy (named by the manager in the request) meets the new hire" | `FirstWeek/Buddy` `named`, `FirstWeek/Meet` | a decision from data, a person's acknowledgement (buddy) |
| "If no buddy was named, People Ops assigns one from the team" | `Buddy` `unnamed`, `FirstWeek/AssignBuddy` | a person's step (People Ops), asked until given |
| "At the end of the week" | `FirstWeek/EndOfWeek` `weekEnded` | a wait until `startAt` + 4 working days |
| "the new hire answers a short survey (1–5 rating and a comment)" | `FirstWeek/Survey` | a person's step (new hire) |
| "A rating of 2 or below opens a follow-up conversation with People Ops" | `FirstWeek/Rating` (`low`, `fine`), `FirstWeek/FollowUp` | a decision from data (rating ≤ 2), a person's acknowledgement (People Ops) |
| "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `FirstWeek/Complete` `completed` | pass-through |
| "The onboarding is cancelled if the offer is withdrawn at any point before day one" | a `withdraw<State>` form beside `Request`, `Teams`, `Escalate`, `Welcome`, `Review`, `SendWait`, `DayOne`, each `withdrawn` to `Cancelled` | cancel at any point (shapes.md), People Ops (assumed) records it |

## Sentences moved or left out

| sentence | where, why |
| --- | --- |
| "Owner: People Operations" | the role `peopleOps`; it checks the request, records a withdrawal, answers Payroll and assigns a buddy |
| "from the signed offer" | the run starts after the offer is signed: `startAt` (the offer's start date) and nothing else of the offer is a parameter |
| "goes out three working days before the start date" vs "The manager reviews it": the review may end after that time | `SendWait` sends at once when the time has passed (the source does not say to hold or to escalate); `RESULT.md` |
| "the process continues with the new date" | `Escalate` `moved` assigns `startAt` and `startDate`, back to `Teams`, which starts again only the teams without a result in shared data (keys per round) |
| the welcome email's "start time" | a start parameter `startTime` (default `09:00`, assumed: the source names no source for it) |
| "who to ask for at reception" | the buddy when the request names one, else the hiring manager (assumed: the buddy may only be assigned on day one) |
| what follows the survey and follow-up | out of scope: the source ends there |

## Required contents

| item | carried by |
| --- | --- |
| request: name, role, team, start date, laptop choice | `Request` schema fields; the trigger lists the missing ones in `note` (`incomplete`) |
| request: buddy (optional), contract file (optional, "attached") | `Request` fields `buddy`, `contractFile`; to `FirstWeek/Buddy` and to the `Payroll` child's parameter |
| IT: laptop ordered, accounts email, chat, code hosting, asset tag | `Order` fields `result`, `email`, `chat`, `codeHosting`, `assetTag`; `ItSetup/Publish` writes shared `teams/it.json` |
| Facilities: badge, desk number | `Prepare` fields `badge`, `desk`; shared `teams/facilities.json` |
| Payroll: contract registered | `Register` approval; shared `teams/payroll.json` with the contract file |
| welcome email: start time, desk number, who to ask for at reception, first-week schedule | `Welcome` prompt, its trigger (lines `Start time:`, `Desk:`, `Ask for at reception:`, heading `## First week`), from `startTime`, `confirmations.facilities.desk`, `request.buddy` |
| survey: 1–5 rating and a comment | `Survey` schema `rating` (integer 1..5), `comment` |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| a request item missing | `incomplete` back to `Request`, note naming each (loop, unbounded: the manager may decline); path `long` (same answer twice), its `forms` |
| IT ready without the asset tag or an account | `incomplete` back to `Order` with a note (loop); path `long`, its `visits` |
| laptop out of stock | `outOfStock` to `LaptopChoice`: `switched` (the other model) back to `Order`, `wait` to `Retry` then `retry` back to `Order` (loop, bounded only by the escalation deadline); path `long` |
| Facilities' desk of spaces or badge not ready | `incomplete` back to `Prepare` (loop); path `long` |
| no contract file | `Contract` `missing` to `AskContract`; a file name of spaces `unusable` back (loop); path `long` |
| a team declines its form (IT, Facilities, Payroll, People Ops for the contract, the manager's laptop choice) | that child ends `notConfirmed`; `Teams` `unconfirmed` to `Escalate` (the decline hands the work on: people.md); path `unconfirmed-stopped` |
| a team not confirmed five working days before the start | `Teams` `overdue` to `Escalate`; path `overdue-moved` |
| the Head moves the date without a valid date | `noDate` back to `Escalate` (loop); path `overdue-moved` |
| the Head moves the date | `moved` back to `Teams` (loop: escalation can repeat); path `overdue-moved`, its `visits` |
| the Head cancels | `stopped` to `Cancelled`, `status` `cancelledByHead`; path `unconfirmed-stopped`, its `vars` |
| the welcome email breaks its format | `revise` back to `Welcome`; `checkFailed` on the third failed check (loop, bounded), the root's `checkFailed` end; path `welcome-bound` |
| the welcome writer fails | `failed`, the root's `failed` end (no honest input makes it fail: untested) |
| the manager asks for changes | `changes` back to `Welcome` with the notes as `feedback` (loop, two rounds); a request without notes `noNotes` back to `Review`; path `long` |
| the manager asks for changes a third time | `acceptedAsIs` to `SendWait`, notes kept in `remainingNotes`, `outbox/manager-notice.md` tells the manager; path `long`, its `files` |
| a form declined before day one (manager's request or review, the Head's form) | `decline` to `Cancelled`, `status` `declined`; path `request-declined` |
| the offer withdrawn before day one | `withdrawn` to `Cancelled`, `status` `withdrawn`; paths `withdraw-teams` (children), `withdraw-welcome` (an agent), `withdraw-review` (a form), `overdue-moved` (a timer: `SendWait`) |
| no buddy named | `Buddy` `unnamed` to `AssignBuddy`; a name of spaces `unusable` back; People Ops declining: `noBuddy`, on without a buddy; path `long` |
| the buddy does not confirm the meeting | `notMet`, on to `EndOfWeek` (the source's completion does not need it), `buddyMet` false |
| a rating of 2 or below | `Rating` `low` to `FollowUp`; path `long` |
| the new hire declines the survey, People Ops does not hold the follow-up | `notCompleted` end (a decline after day one: a new end, people.md), `status` naming it; path `survey-declined` |
| success | `completed`: paths `main`, `long` |

Ends of `Onboarding`: `completed` (survey in, follow-up held when needed); `cancelled` (`status`: `withdrawn`, `declined`, `cancelledByHead`); `notCompleted` (`status`: `surveyDeclined`, `followUpNotHeld`); `checkFailed` (the welcome email failed its check three times); `failed` (the welcome writer failed).

## Cast

| role | states | sends |
| --- | --- | --- |
| hiringManager | `Request`, `LaptopChoice`, `Review` | `submitted`, `decline`, `switched`, `wait`, `notConfirmed` (`LaptopChoice`), `approved`, `changes`, `noNotes` |
| peopleOps | `Welcome` (the writer), `AskContract`, `AssignBuddy`, `FollowUp`, every `withdraw<State>` form (assumed) | `written`, `received`, `unusable`, `notConfirmed` (`AskContract`), `assigned`, `noBuddy`, `held`, `notCompleted` (`FollowUp`), `withdrawn` |
| it | `Order` | `ready`, `outOfStock`, `notConfirmed` (`Order`) |
| facilities | `Prepare` | `prepared`, `notConfirmed` (`Prepare`) |
| payroll | `Register` | `registered`, `notConfirmed` (`Register`) |
| headOfPeople | `Escalate` | `moved`, `stopped`, `decline` (`Escalate`) |
| buddy | `Meet` | `met`, `notMet` |
| newHire | `Survey` | `answered`, `notCompleted` (`Survey`) |
| (check) | `Request`, `Order`, `Prepare`, `AskContract`, `AssignBuddy`, `Escalate`, `Welcome`, `Review` | `incomplete`, `unusable`, `noDate`, `revise`, `checkFailed`, `acceptedAsIs` |
| (decision) | `Contract`, `Buddy`, `Rating` | `attached`, `missing`, `named`, `unnamed`, `low`, `fine` |
| (clock) | `Teams`, `Retry`, `SendWait`, `DayOne`, `EndOfWeek` | `overdue`, `retry`, `due`, `started`, `weekEnded` |
| (join) | `Teams` | `confirmed`, `unconfirmed` |
| (handler) | `Publish` (each child), `Send`, `Cancelled`, `Complete` | `confirmed` (`Publish`), `sent`, `cancelled`, `completed` |

## Goals

- `Onboarding`'s outcome "the welcome email went out three working days before the start date": `Welcome` (the text), `Review` (approved or as it stands), `SendWait`, `Send` (`outbox/welcome-email.md`); "the buddy met the new hire on day one (People Ops assigned one when none was named)": `DayOne`, `Buddy`, `AssignBuddy`, `Meet`; "the survey is in, and the follow-up held when the rating is 2 or below": `EndOfWeek`, `Survey`, `Rating`, `FollowUp`, `Complete`; each other end: the rows above leading to it.
- `Preparation`'s outcome "the request is complete": `Request`; "IT, Facilities and Payroll confirmed (asset tag, desk number, contract registered)": `Teams` with `ItSetup`, `Facilities`, `Payroll`; "the Head of People decided when a team was late": `Escalate`; "the welcome email holds start time, desk, reception contact and first-week schedule": `Welcome`; "the manager approved it, or it goes as it stands with the manager told": `Review`, `Send`; "day one has come": `DayOne`; or cancelled: `Cancelled`.
- `FirstWeek`'s outcome: `Buddy`, `AssignBuddy`, `Meet`, `EndOfWeek`, `Survey`, `Rating`, `FollowUp`, `Complete`.
- `ItSetup`'s outcome "shared teams/it.json holds the asset tag and the three accounts": `Order` (it), `LaptopChoice` (hiringManager), `Retry` (clock), `Publish` (handler).
- `Facilities`' outcome "shared teams/facilities.json holds the desk number, badge ready": `Prepare` (facilities), `Publish`.
- `Payroll`'s outcome "shared teams/payroll.json says the contract is registered": `Contract`, `AskContract` (peopleOps), `Register` (payroll), `Publish`.
- Actions the source assigns: "People Ops returns the request with a note" — `Request` check (peopleOps, assumed code); "IT asks the manager" — `LaptopChoice` (hiringManager answers); "Payroll asks People Ops" — `AskContract` (peopleOps answers); "People Ops escalates to the Head of People" — `Escalate` (headOfPeople answers); "People Ops sends it ... and tells the manager" — `Send` writes `outbox/welcome-email.md` and `outbox/manager-notice.md` (handler on People Ops' behalf: the email system is outside the run); "People Ops assigns one from the team" — `AssignBuddy` (peopleOps); "a follow-up conversation with People Ops" — `FollowUp` (peopleOps).
