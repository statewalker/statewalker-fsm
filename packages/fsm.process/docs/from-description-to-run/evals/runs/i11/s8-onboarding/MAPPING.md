# MAPPING — New hire onboarding → `Onboarding` (+ children `It`, `Facilities`, `Payroll`)

Source: `evals/scenarios/s8-onboarding/source.md`. Library: `processes/`.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Owner: People Operations. Use this checklist for every new employee from the signed offer to the end of their first week." | `Onboarding` (root) | process scope; one run per new hire |
| 1 | "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)." | `Request` (form `request`, addressee `manager`) | a person's step |
| 1a | — required content: "name" | `request.name` (var `request`, `newHire`) → `WriteWelcome`, children | item |
| 1b | — "role" | `request.role` → `WriteWelcome` | item |
| 1c | — "team" | `request.team` → `WriteWelcome`, `AssignBuddy` message | item |
| 1d | — "start date" | var `startDate` → every date computation | item |
| 1e | — "laptop choice (Mac or Linux)" | var `laptop` (`mac`/`linux`) → child `It` | item |
| 1f | "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it." | `Request` trigger → `incomplete` back to `Request`, `note` var shown in the next form, form pre-filled | asked-until-given loop (People Ops' check is the trigger) |
| 2 | "Three things then happen in parallel, each owned by a different team" | `Prepare` (spawns `It`, `Facilities`, `Payroll`; join on `job:*`) | parallel group |
| 2a | "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop." | child `It` / `Setup` (form `setup`, addressee `it`): `assetTag`, `emailCreated`, `chatCreated`, `codeHostingCreated` | a person acting in outside systems and reporting back (no agent, no fake) |
| 2a' | (engine) "IT confirms with the asset tag": a `ready` answer without an asset tag or an account is not a confirmation | `Setup` → `incomplete` back to `Setup` with `note` | asked-until-given loop |
| 2b | "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `Setup` → `outOfStock` → `StockChoice` (form `stock`, addressee `manager`, choice `switchModel`/`wait`) | a person's choice |
| 2c | "waiting means IT tries again the next working day" | `WaitNextDay` (clock: next working day 08:00 UTC; test knob `dayMs`) → `Setup` | a wait; loop driven by people (unbounded) |
| 2d | "Facilities prepares the badge and the desk. They confirm with the desk number." | child `Facilities` / `Desk` (form `desk`, addressee `facilities`: `deskNumber`, `badgeReady`) | a person's step |
| 2e | "Payroll registers the contract." | child `Payroll` / `Register` (approval `register`, addressee `payroll`) | a person's step |
| 2f | "Payroll needs the signed contract file; if it is not attached, Payroll asks People Ops for it." | `Payroll` / `ContractCheck` (decision on param `contractFile`: `attached`/`missing`) → `AskContract` (form `contract`, addressee `peopleOps`) | data decision + a person's step |
| 2g | (engine) each team's confirmation reaches the parent | `PublishIt`, `PublishFacilities`, `PublishPayroll` (code: `shared/teams/<team>.json`) | code (rule 4) |
| 3 | "When all three have confirmed" | `Prepare` trigger: every job of this round ended `confirmed` → `confirmed` (assigns `deskNumber`, `assetTag` from shared data) | join |
| 3a | "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule." | `WriteWelcome` (agent, writes `welcome.md`) | agent work (People Ops' drafting) |
| 3a-1 | — "start time" | param `startTime` (default `09:00`) → `welcome.md` | item |
| 3a-2 | — "desk number" | var `deskNumber` (from `shared/teams/facilities.json`) → `welcome.md` | item |
| 3a-3 | — "who to ask for at reception" | param `manager` (the hiring manager) → `welcome.md` | item |
| 3a-4 | — "the first-week schedule" | `welcome.md` section `## First-week schedule`, written by the agent from role, team, start date (and buddy when named) | item |
| 3a' | (engine) the four items are binding: the trigger checks them, sends the draft back (reason) | `WriteWelcome` → `incomplete` (self), `tries` bounded at 3 → `checkFailed` | loop with no person (bounded) |
| 3b | "The manager reviews it and either approves it or asks for changes" | `Review` (form `review`, addressee `manager`; `decision` approve/changes + `changes` text) → `approved` / `changes` → `WriteWelcome` (var `feedback`) | a person's choice with text; loop |
| 3b' | (engine) "asks for changes" needs the changes | `Review` → `unclear` back to `Review` with `note` | asked-until-given loop |
| 3c | "(at most two rounds; after that People Ops sends it as it stands and tells the manager)" | `Review` counts `changeRounds`; a third request for changes → `asItStands` → `TellManager` (code, writes `manager-notice.md`) | bound on a person's loop |
| 4 | "The welcome email goes out three working days before the start date." | `AwaitSendDate` (clock: start date − 3 working days, 08:00 UTC) → `SendWelcome` (code: `outbox/welcome-email.md`) | a wait + outside action written as an output file |
| 4a | "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People" | `Prepare` trigger: clock reached start − 5 working days with a job not confirmed → `overdue` → `Escalate` (form `escalation`, addressee `headOfPeople`) | deadline |
| 4b | "who either moves the start date (and the process continues with the new date)" | `Escalate` → `moved` (assign `startDate`) → `Prepare` again: only teams not yet confirmed are spawned again (keys `<team>-r<visit>`) | a person's choice; loop driven by a person |
| 4b' | (engine) "moves the start date" needs a new valid date after the old one | `Escalate` → `unusable` back with `note` | asked-until-given loop |
| 4c | "or cancels the onboarding" | `Escalate` → `cancelled` (`status: "cancelledByHead"`) → end `cancelled` | end |
| 5 | "On day one, the buddy (named by the manager in the request) meets the new hire." | `AwaitDayOne` (clock: start date 08:00 UTC) → `BuddyCheck` → `MeetNewHire` (acknowledgement `meet`, addressee `buddy`) | wait + a person's step |
| 5a | "(named by the manager in the request)" | `request.buddy` (optional field) → var `buddy` | item |
| 5b | "If no buddy was named, People Ops assigns one from the team." | `BuddyCheck` (decision `named`/`none`) → `AssignBuddy` (form `buddy`, addressee `peopleOps`) | data decision + a person's step |
| 6 | "At the end of the week, the new hire answers a short survey (1–5 rating and a comment)." | `AwaitWeekEnd` (clock: start date + 4 working days, 16:00 UTC) → `Survey` (form `survey`, addressee `newHire`: `rating` 1..5, `comment`) | wait + a person's step |
| 6a | "A rating of 2 or below opens a follow-up conversation with People Ops" | `Survey` → `low` → `FollowUp` (form `followUp`, addressee `peopleOps`: `notes`) | data decision in the trigger + a person's step |
| 6b | "the onboarding is complete when the survey is in and, if needed, the follow-up is held." | `Survey` → `satisfied` / `FollowUp` → `held` → `Completed` (pass-through) → end `completed` | end |
| 7 | "The onboarding is cancelled if the offer is withdrawn at any point before day one." | a decline of any form before day one → end `cancelled` (`status: "withdrawn"`); while no form is open (waiting for a date), the run's Cancel (engine `cancel`, run control) | end; see note |

## Sentences moved or left out

- "Owner: People Operations." → no state; People Ops is the addressee role `peopleOps` of `AskContract`, `AssignBuddy`, `FollowUp`; its checks (step 1) are triggers; its drafting is the agent `WriteWelcome`; its "sending" is the code state `SendWelcome`.
- "each owned by a different team" → three child processes, one per team (patterns.md, "Different steps at the same time").
- Ordering the laptop and creating accounts happen in outside systems (procurement, directory): IT does them by hand and reports back on the form (patterns.md: a person who acts in an outside system and reports back → a form, no agent, no fake).
- Sending the email is an outside action: written as `outbox/welcome-email.md` (to: the new hire, send date) for the mail system; "tells the manager" → `manager-notice.md`.

## People

| Person | Asking state(s) |
| --- | --- |
| hiring manager (`manager`) | `Request`, `StockChoice` (child It), `Review` |
| People Ops (`peopleOps`) | `AskContract` (child Payroll), `AssignBuddy`, `FollowUp`; its checks are triggers, its drafting the agent |
| IT (`it`) | `Setup` |
| Facilities (`facilities`) | `Desk` |
| Payroll (`payroll`) | `Register` |
| Head of People (`headOfPeople`) | `Escalate` |
| buddy (`buddy`) | `MeetNewHire` |
| new hire (`newHire`) | `Survey` |

## Outside resources

- The signed contract file: start parameter `contractFile` (a path or link; optional — missing → `AskContract`). Nothing reads its content (Payroll is a person), so no fake.
- The mail system: `outbox/welcome-email.md` (output file).
- Procurement / account systems: IT's own (form reports the results).
- Calendar of working days: Monday–Friday (no holiday calendar given), computed in code.

## Done-when checks

| Item | "Done when" | Checked by |
| --- | --- | --- |
| request | name, role, team, start date (YYYY-MM-DD) and laptop (mac/linux) all present | `Request` trigger |
| IT | confirmed with an asset tag (and email, chat, code-hosting accounts created) | `Setup` trigger |
| Facilities | confirmed with a desk number (badge ready) | `Desk` form schema (`minLength`, `enum [true]`) + `Desk` trigger |
| Payroll | contract registered (a contract file is known) | `ContractCheck`, `AskContract` (schema), `Register` triggers |
| the three teams | "all three have confirmed" | `Prepare` join (`job:*` of this round all `confirmed`, earlier rounds via `shared/teams/*.json`) |
| welcome email | names start time, desk number, reception contact, first-week schedule (and the start date) | `WriteWelcome` trigger |
| review | approved, or two change rounds used up | `Review` trigger |
| email sent | three working days before the start date | `AwaitSendDate` trigger (clock), `SendWelcome` |
| day one | buddy met the new hire | `MeetNewHire` trigger |
| onboarding complete | survey in, and follow-up held when rating ≤ 2 | `Survey`, `FollowUp` triggers |

## Ends

| End | Required by the source | Routes into it |
| --- | --- | --- |
| `completed` | survey in; follow-up held if rating ≤ 2 | `Survey:satisfied` → `Completed`; `FollowUp:held` → `Completed` |
| `cancelled` | offer withdrawn before day one, or the Head of People cancels; `status` says which | `Request` decline, any child form decline (child ends `withdrawn` → `Prepare:cancelled`), `Escalate` cancel/decline, `Review` decline, `AssignBuddy`/`MeetNewHire`/`Survey`/`FollowUp` decline (no other non-success end: patterns.md) |
| `checkFailed` | (engine) the welcome draft failed its check three times | `WriteWelcome` |
| `failed` | (engine) agent failure / timeout | `WriteWelcome:failed`, `WriteWelcome:timedOut` |

## Loops

1. Request returned incomplete (`Request:incomplete`) — person, asked until given.
2. IT out of stock → wait → retry next working day (`Setup` → `StockChoice:wait` → `WaitNextDay` → `Setup`) — person, unbounded.
3. IT out of stock → switch model (`StockChoice:switchModel` → `Setup`).
4. IT `ready` without tag/accounts (`Setup:incomplete`) — asked until given.
5. Welcome draft check (`WriteWelcome:incomplete`) — no person, bounded 3.
6. Manager review changes (`Review:changes` → `WriteWelcome`) — person, bounded by the source at two rounds.
7. Review "changes" without text (`Review:unclear`) — asked until given.
8. Escalation move (`Escalate:moved` → `Prepare`) — person.
9. Escalation move without a valid date (`Escalate:unusable`) — asked until given.
10. Facilities `Desk` with a desk number of spaces (`Desk:incomplete`) — asked until given.

## Goals

Root outcome: "The new hire had a welcome email sent three working days before the start, met the buddy on day one and answered the first-week survey (with a follow-up held when the rating was 2 or below), or the onboarding is cancelled."

- welcome email sent → `SendWelcome` (after `WriteWelcome`, `Review`/`TellManager`, `AwaitSendDate`)
- the email's contents (start time, desk, reception contact, schedule) → `WriteWelcome`, fed by `Prepare` (desk number) and `Request`
- the three teams confirmed (precondition of the email) → `Prepare` (children `It`, `Facilities`, `Payroll`); `Escalate` keeps the date honest
- met the buddy on day one → `AwaitDayOne`, `BuddyCheck`/`AssignBuddy`, `MeetNewHire`
- survey answered, follow-up held → `AwaitWeekEnd`, `Survey`, `FollowUp`, `Completed`
- or cancelled → `Request`/`Escalate`/declines

Child `It` outcome: "shared/teams/it.json holds the asset tag and the laptop model, the accounts are created" → `Setup` (tag, accounts), `StockChoice`/`WaitNextDay` (getting a laptop), `PublishIt`.
Child `Facilities` outcome: "shared/teams/facilities.json holds the desk number; the badge is ready" → `Desk`, `PublishFacilities`.
Child `Payroll` outcome: "shared/teams/payroll.json records the registered contract file" → `ContractCheck`/`AskContract` (the file), `Register`, `PublishPayroll`.
