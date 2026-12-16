# MAPPING: New hire onboarding → `Onboarding`

Library: `processes/Onboarding` (root), `processes/It`, `processes/Facilities`, `processes/Payroll` (children of `Preparation/Prepare`, at the same time).

Start parameters of `Onboarding`: `dayMs` (length of one working day, default 86400000: with that value the code skips Saturdays and Sundays; tests pass a few seconds and count plain multiples), `startTime` (the start time the welcome email gives, default `"09:00"`: the source names it but nobody supplies it).

## Stages

| # | Source (quoted) | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 1 | "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)." | `Preparation/Request` | person's step (form `request`, role `hiringManager`) | Fields `name, role, team, startDate, laptop` plus `managerName`, `buddy`, `contractFile` (rows 9, 12, 14). `startDate` is an integer (epoch ms, local midnight): the form schema has no date type. |
| 2 | "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it." | `Request` → `incomplete` → `Request` | loop (asked until given) | The five fields are optional in the schema so the check can run; the trigger (People Ops' check, `(engine)`) names the missing fields in `requestNote`, shown as the next form's message, the earlier answer pre-filled. |
| 3 | "Three things then happen in parallel, each owned by a different team" | `Preparation/Prepare` | parallel group (spawns `It`, `Facilities`, `Payroll`, keys `it`, `facilities`, `payroll`) | Join on `job:*` `(engine)`. Each child writes `shared/teams/<team>.json` with its confirmation. |
| 4 | "IT orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop." | `It/Order` (form `order`, role `it`), `It/Accounts` (form `accounts`), `It/Confirm` (code) | person acting in an outside system → forms recording the result | Order: `decision` ordered/outOfStock + `assetTag`; an `ordered` without an asset tag is asked again (`incomplete`, loop). Accounts: three required fields (`email`, `chat`, `codeHosting`, the account names). Confirm writes `teams/it.json` with the asset tag. |
| 5 | "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `It/AskManager` (form `laptop`, role `hiringManager`, choice `otherModel` / `wait`) | person's choice | `otherModel` switches `laptop` (mac↔linux) and goes back to `Order`. |
| 6 | "waiting means IT tries again the next working day" | `It/Wait` → `retry` → `It/Order` | wait (clock, `dayMs`) | loop (unbounded: a person drives it; the escalation deadline, row 11, bounds it in time). |
| 7 | "Facilities prepares the badge and the desk. They confirm with the desk number." | `Facilities/Prepare` (form `facilities`, role `facilities`: `badgeId`, `deskNumber`, both required), `Facilities/Confirm` (code) | person acting outside → form | Confirm writes `teams/facilities.json` with the desk number. |
| 8 | "Payroll registers the contract." | `Payroll/Register` (form `register`, role `payroll`: `payrollRef` required), `Payroll/Confirm` (code) | person acting outside → form | Confirm writes `teams/payroll.json`. |
| 9 | "Payroll needs the signed contract file; if it is not attached, Payroll asks People Ops for it." | `Payroll/ContractCheck` (decision: `given`/`missing`), `Payroll/AskContract` (form `contract`, role `peopleOps`) | decision on data + person's step | The contract is attached to the request (`contractFile`, optional field: the name of the attached file), passed to `Payroll` as a parameter. |
| 10 | "When all three have confirmed, People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule." | `Preparation/Draft` | agent work (People Ops' writing, `welcome.md`) | Checklist of the agent: four required contents (row 17). "Who to ask for at reception": the hiring manager (`managerName` in the request). Start time: parameter `startTime`. |
| 11 | "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People" | `Prepare` → `late` → `Preparation/Escalate` | deadline (clock on `startDate − 5 working days`) | `Prepare`'s trigger names the teams that have not confirmed (`unconfirmed`), shown in the escalation form. Leaving `Prepare` cancels pending children; coming back re-spawns only those not done (same keys, same parameters). |
| 12 | "who either moves the start date (and the process continues with the new date) or cancels the onboarding" | `Escalate` (form `escalation`, role `headOfPeople`: `decision` move/cancel, `newStartDate`) → `moved` → `Prepare`; → `cancel` → `Cancel` | person's choice + loop | A `move` without a new date, or with one whose 5-working-day deadline has already passed, is asked again (`unusable`, loop, `escalationNote`). |
| 13 | "The manager reviews it and either approves it or asks for changes" | `Preparation/Review` (form `review`, role `hiringManager`, shows `welcome.md`) → `changes` → `Draft` | person's decision with text, loop | `changes` without text is asked again (`unclear`). The changes go to `Draft` as `feedback` and as the reason. |
| 14 | "(at most two rounds; after that People Ops sends it as it stands and tells the manager)" | `Review` → `limit` → `AwaitSend`; `Send` writes `manager-notice.md` | bounded loop | Reading: two rounds of changes are allowed; a third request for changes is not applied: the email goes as it stands (the version the manager just saw) and `manager-notice.md` tells the manager so. `changeRounds` counts the rounds. |
| 15 | "The welcome email goes out three working days before the start date." | `Preparation/AwaitSend` (clock on `startDate − 3 working days`) → `due` → `Preparation/Send` (code) | wait + code | Sending is an outside effect: `Send` writes `outbox/welcome.md` (the email as sent) and `welcomeSent`. |
| 16 | "On day one" | `Preparation/AwaitStart` (clock on `startDate`) → `started` | wait `(engine)` | Day one starts the first week; also the end of the withdrawal window. |
| 17 | (required contents of the email) start time / desk number / reception contact / first-week schedule | `Draft`'s outputs | list of required contents | Carried by: `startTime` (parameter), `deskNumber` (from `teams/facilities.json`, assigned by `Prepare`), `request.managerName`, `request.role`/`team` for the schedule. `welcome.md` lines fixed by the prompt: `Start time: …`, `Desk: …`, `At reception, ask for: …`, heading `## First week`. Checked by `Draft`'s trigger; a missing part sends it back (`incomplete`, bounded: `checkFailed` on the third failed check). |
| 18 | "the buddy (named by the manager in the request) meets the new hire" | `FirstWeek/BuddyCheck` (decision `named`/`none`) → `FirstWeek/MeetBuddy` (form `meeting`, role `buddy`, approval as an acknowledgement) | decision + person's step | `buddy` is an optional field of the request. |
| 19 | "If no buddy was named, People Ops assigns one from the team." | `FirstWeek/AssignBuddy` (form `buddy`, role `peopleOps`: `buddy` required) | person's step | |
| 20 | "At the end of the week, the new hire answers a short survey (1–5 rating and a comment)." | `FirstWeek/Survey` (form `survey`, role `newHire`) | person's step, loop | `rating` integer `minimum: 1`; above 5 is asked again (`outOfRange`, loop): the schema takes no maximum. "End of the week" is when the person answers: no timer (the source gives no consequence of a late survey). |
| 21 | "A rating of 2 or below opens a follow-up conversation with People Ops" | `FirstWeek/FollowupCheck` (decision `low`/`fine`) → `FirstWeek/HoldFollowup` (form `followup`, role `peopleOps`: `heldOn`, `notes`) | decision + person's step | |
| 22 | "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `FirstWeek/Complete` → `completed` | done when (code) | Its trigger checks `survey` is set and, when `survey.rating <= 2`, `followup.heldOn` is set. |
| 23 | "The onboarding is cancelled if the offer is withdrawn at any point before day one." | withdraw forms on every waiting leaf of `Preparation`: `Prepare` (`withdrawPrep`), `AwaitSend` (`withdrawSend`), `AwaitStart` (`withdrawStart`); the people's own forms of `Preparation` take the decline | "cancel at any point" of a phase | All go to `Preparation/Cancel` → `cancelled`, `status` telling them apart (`withdrawn`, `declined:<form>`, `cancelledByHead`). Forms inside the team children: their decline ends the child `declined`, which `Prepare` reads as `teamDeclined` → `Cancel`. |
| 24 | "Owner: People Operations. Use this checklist for every new employee from the signed offer to the end of their first week." | root `Onboarding` | context | One run per new hire; roles `peopleOps`, `hiringManager`, `it`, `facilities`, `payroll`, `headOfPeople`, `buddy`, `newHire`. |

## Ends

| End | Source | Required of it | Routes into it |
| --- | --- | --- | --- |
| `completed` | "the onboarding is complete when the survey is in and, if needed, the follow-up is held" | `survey` set; `followup` set when rating ≤ 2 (checked by `Complete`) | `FirstWeek/Complete` only |
| `cancelled` | "cancels the onboarding" (Head of People), "cancelled if the offer is withdrawn … before day one" | `status` says why (`cancelledByHead`, `withdrawn`, `declined:<form>`, `teamDeclined:<team>`) | `Preparation/Cancel` from `Request`, `Prepare`, `Escalate`, `Review`, `AwaitSend`, `AwaitStart` |
| `abandoned` | (new, patterns.md "Declines": the source limits cancelling to before day one) | `status: "declined:<form>"` | declines of `AssignBuddy`, `MeetBuddy`, `Survey`, `HoldFollowup` |
| `checkFailed` | (engine: bounded check of the agent's email) | the third check of `welcome.md` failed; `draftProblems` lists what was missing | `Draft` |
| `failed`, `timedOut` | (engine: the email agent failed or timed out) | – | `Draft` |

## Otherwise / if not

- "If any of these is missing" → `Request:incomplete` (loop). Otherwise → `submitted`.
- "If the chosen laptop is out of stock" → `AskManager`; otherwise → `Accounts`.
- "pick the other model or to wait" → `otherModel` → `Order`; `wait` → `Wait` → `Order`.
- "if it [contract] is not attached" → `AskContract`; otherwise → `Register`.
- "approves it or asks for changes" → `approve` → `AwaitSend`; `changes` → `Draft`; past two rounds → `limit` → `AwaitSend`.
- "If any of the three teams has not confirmed five working days before" → `late` → `Escalate`; otherwise (all confirmed) → `confirmed` → `Draft`.
- "moves the start date … or cancels" → `moved` → `Prepare`; `cancel` → `Cancel`.
- "If no buddy was named" → `AssignBuddy`; otherwise → `MeetBuddy`.
- "A rating of 2 or below" → `HoldFollowup`; otherwise → `Complete`.

## Loops

1. `Request` incomplete → `Request` (asked until given, person-driven).
2. `It/Order` incomplete (ordered without asset tag) → `It/Order`.
3. `It/Order` outOfStock → `AskManager` → (`otherModel` → `Order` | `wait` → `Wait` → `Order`).
4. `Prepare` late → `Escalate` moved → `Prepare`.
5. `Escalate` unusable → `Escalate`.
6. `Draft` incomplete → `Draft` (no person: bounded, `checkFailed` on the third failed check; `tries` reset by `Prepare:confirmed` and `Review:changes`).
7. `Review` changes → `Draft` → `Review` (bounded by the source: two rounds, then `limit`).
8. `Review` unclear → `Review` (changes without text).
9. `Survey` outOfRange → `Survey`.

## People

| Person | Asking states |
| --- | --- |
| hiring manager | `Request`, `It/AskManager`, `Review`; told by `manager-notice.md` (row 14) |
| People Ops | `Payroll/AskContract`, `FirstWeek/AssignBuddy`, `FirstWeek/HoldFollowup`; withdraw forms (People Ops records a withdrawn offer); the request check and the writing (agent `Draft`) |
| IT | `It/Order`, `It/Accounts` |
| Facilities | `Facilities/Prepare` |
| Payroll | `Payroll/Register` |
| Head of People | `Escalate` |
| buddy | `FirstWeek/MeetBuddy` |
| new hire | `FirstWeek/Survey` |

## Outside resources

- Laptop ordering, account creation, badge/desk, payroll system: people acting in their own systems, recorded by forms (patterns.md); no fake.
- The signed contract file: a reference (`contractFile`) in the request; nobody reads it in the run.
- Email: the welcome email is written to `outbox/welcome.md` by `Send` (no mail system); the manager's notice to `manager-notice.md`.
- Calendar (working days): computed in code (Mon–Fri) from `startDate` with `dayMs`.

## Goals

Root outcome: "The new hire was prepared for and went through the first week, with the survey in and any follow-up held; or the onboarding was cancelled (offer withdrawn, Head of People, a declined step)."

- "prepared for" → `Preparation` (its outcome below).
- "went through the first week, with the survey in and any follow-up held" → `FirstWeek`.
- "or cancelled" → `Preparation/Cancel` (and `FirstWeek`'s `abandoned` for declines after day one).

`Preparation` outcome: "The request is complete, IT, Facilities and Payroll have confirmed, the welcome email was sent three working days before the start date, and day one has come; or the onboarding is cancelled."

- request complete → `Request`.
- three teams confirmed (asset tag, desk number, payroll reference) → `Prepare` (+ `It`, `Facilities`, `Payroll`), `Escalate` when late.
- welcome email written and approved (or past two rounds) → `Draft`, `Review`.
- sent three working days before → `AwaitSend`, `Send`.
- day one has come → `AwaitStart`.
- cancelled → `Cancel`.

`FirstWeek` outcome: "The buddy met the new hire, the survey is in, and a rating of 2 or below had its follow-up held."

- buddy (named or assigned) → `BuddyCheck`, `AssignBuddy`.
- buddy met → `MeetBuddy`.
- survey in → `Survey`.
- follow-up if needed → `FollowupCheck`, `HoldFollowup`.
- complete check → `Complete`.

Children outcomes: `It` "The laptop is ordered (asset tag) and email, chat and code hosting accounts exist, recorded in teams/it.json" (`Order`, `AskManager`, `Wait`, `Accounts`, `Confirm`); `Facilities` "Badge and desk are ready, the desk number in teams/facilities.json" (`Prepare`, `Confirm`); `Payroll` "The contract is registered, with the payroll reference in teams/payroll.json" (`ContractCheck`, `AskContract`, `Register`, `Confirm`).
