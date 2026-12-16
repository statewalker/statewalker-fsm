# MAPPING: New hire onboarding → `Onboarding` (+ children `ItSetup`, `FacilitiesSetup`, `PayrollSetup`)

Source: `evals/scenarios/s8-onboarding/source.md`. Root process `Onboarding`; the three teams of step 2 are three child processes spawned at once (patterns.md, "Different steps at the same time").

## Stages

| # | Source words (quoted) | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 0 | "Owner: People Operations. Use this checklist for every new employee from the signed offer to the end of their first week." | `Onboarding` (root) | process | One run per new hire. "Owner" is context: People Ops is the role of every People Ops step below. |
| 1 | "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)." | `Request` | a person's step (form `request`, role `manager`) | Fields `name`, `role`, `team`, `startDate` (date), `laptop` (`mac`/`linux`), plus `buddy` (step 5: "named by the manager in the request") and `contract` (step 2: the signed contract file "attached" to the request, a file reference). All optional in the schema so that a missing one can happen. |
| 1a | "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it." | `Request` → `incomplete` → `Request` | loop (asked until given) | People Ops' check is mechanical (which of the five is empty, or a start date that is not a date): the `Request` trigger does it and sets `note` (shown on the next form, pre-filled with the earlier answer). Unbounded: a person drives it. `buddy` and `contract` are not in the list, so they may stay empty. |
| 1b | (decline of the request form) | `Request` → `declined` → `Cancelled` | decline | patterns.md "Declines": the manager not completing the request → the source's non-success end ("cancelled"), `status: "requestDeclined"`. |
| 2 | "Three things then happen in parallel, each owned by a different team" | `BeforeStart/Prepare` | parallel group (spawns `ItSetup`, `FacilitiesSetup`, `PayrollSetup` under keys `it`, `facilities`, `payroll`) | Join on `job:*`: all three `confirmed`. Each child writes its confirmation to the shared data (`confirmations/<team>.json`), the parent reads it in `Collect` (engine rule 4). |
| 2-IT | "**IT** orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop." | `ItSetup/ItOrder` | a person's step (form `itOrder`, role `it`) | `decision: ready` needs `assetTag`; the "ready" answer states the laptop is ordered and the three accounts exist (the form's message lists them). |
| 2-IT-a | (ready without asset tag) | `ItOrder` → `noTag` → `ItOrder` | loop (asked until given) `(engine)` | "IT confirms with the asset tag": a confirmation without one is asked again with a note. |
| 2-IT-b | "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `ItOrder` → `outOfStock` → `ItSetup/StockChoice` | a person's step (form `stockChoice`, role `manager`), choice `other` / `wait` | `other` swaps `laptop` (mac↔linux) and goes back to `ItOrder`. Declined → `wait` (the choice that does nothing new), `stockDecision: "declined"`. |
| 2-IT-c | "waiting means IT tries again the next working day" | `ItSetup/AwaitRestock` → `retry` → `ItOrder` | a wait (one `workingDayMs`) | loop: out of stock → wait → try again, unbounded (a person drives it; the escalation deadline bounds it in time). |
| 2-IT-d | (IT declines its form) | `ItOrder` → `declined` (child end) | decline | Child ends `declined`; the parent routes it to `Cancelled` with `status: "teamDeclined"` (a team that cannot do its part: the source's only non-success end). |
| 2-IT-e | (IT confirmation reaches the parent) | `ItSetup/PublishIt` | code `(engine)` | Writes `confirmations/it.json` `{ assetTag, laptop }` (engine rule 4). |
| 2-F | "**Facilities** prepares the badge and the desk. They confirm with the desk number." | `FacilitiesSetup/BadgeDesk` | a person's step (form `badgeDesk`, role `facilities`) | `deskNumber` required by the schema (`minLength: 1`), so no loop. Decline → child end `declined`. |
| 2-F-e | (confirmation to the parent) | `FacilitiesSetup/PublishFacilities` | code `(engine)` | `confirmations/facilities.json` `{ deskNumber }`. |
| 2-P | "**Payroll** registers the contract. Payroll needs the signed contract file;" | `PayrollSetup/ContractCheck` → `PayrollSetup/Register` | decision on `contract`, then a person's step (form `register`, `approval`, role `payroll`) | `approve` = registered; `reject` / decline → child end `declined`. |
| 2-P-a | "if it is not attached, Payroll asks People Ops for it." | `ContractCheck` → `missing` → `PayrollSetup/AskContract` | a person's step (form `askContract`, role `peopleOps`) | Field `contract` (`minLength: 1`). Decline → child end `declined` (no contract, no registration). |
| 2-P-e | (confirmation to the parent) | `PayrollSetup/PublishPayroll` | code `(engine)` | `confirmations/payroll.json` `{ contract }`. |
| 3a | "When all three have confirmed" | `Prepare` → `confirmed` → `Collect` | join + code `(engine)` | `Collect` reads the three shared confirmations into `assetTag`, `laptop`, `deskNumber`, `contract` (a trigger cannot read shared files at computed paths: code.md). |
| 3b | "People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule." | `BeforeStart/WriteWelcome` | agent work (People Ops' drafting) | Required contents (one checklist): start date and `startTime`, `deskNumber`, `receptionContact`, a `## First week` schedule. `startTime` and `receptionContact` are not in the request: start parameters with defaults (`09:00`, `People Operations`). The trigger checks each fact; a failed check sends it back (`fix`), at most 3 failed checks (`checkFailed`). |
| 3c | "The manager reviews it and either approves it or asks for changes" | `BeforeStart/ReviewWelcome` | a person's step (form `review`, role `manager`, shows `welcome.md`) | `approve` → `AwaitSend`; `changes` + text → `WriteWelcome` (feedback in `feedback`, the reason too). `changes` with no text → asked again (`unclear`, note). |
| 3d | "(at most two rounds; after that People Ops sends it as it stands and tells the manager)" | `ReviewWelcome` → `asIs` → `AwaitSend`; `SendWelcome` writes `manager-notice.md` | bound of the review loop | Reading: at most two review rounds; the second "changes" is not drafted again: the email goes as it stands, the unapplied changes in `pendingChanges`, the manager told (`manager-notice.md`). Review declined → same route (`reviewAnswer: "declined"`): the email can go without the review. |
| 4a | "The welcome email goes out three working days before the start date." | `BeforeStart/AwaitSend` (wait until start − 3 working days) → `BeforeStart/SendWelcome` | a wait, then code | Sending an email is an outside effect: `SendWelcome` writes the email to `outbox/welcome.md` (`To:` the new hire) for the mail system (patterns.md, "Outside systems"). Approved late → it goes at once. |
| 4b | "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People" | `Prepare` → `late` → `BeforeStart/Escalate` | deadline on the join (start − 5 working days) | Reaching the deadline leaves `Prepare` (children cancelled); returning re-spawns only the teams with no confirmation yet (chart.md, `spawns`). |
| 4c | "who either moves the start date (and the process continues with the new date) or cancels the onboarding." | `Escalate` (form `escalate`, role `headOfPeople`): `move` → `Prepare` with `startDate` replaced; `cancel` → `Cancelled` | a person's decision | `move` without a valid new date → asked again (`unclear`, note): loop. Decline → `Cancelled` (`status: "headCancelled"`, as a cancel: an approver who declines rejects). Moving again if late again: loop (person-driven, unbounded). |
| 5a | "On day one" | `BeforeStart/AwaitDayOne` (wait until the start date) | a wait | Before day one, so inside the cancellable phase. |
| 5b | "the buddy (named by the manager in the request) meets the new hire." | `FirstWeek/BuddyCheck` → `FirstWeek/MeetBuddy` (form `meet`, role `buddy`, acknowledgement) | decision, then a person's step | `approve` = met (`buddyMet: true`). Decline → on without it (`buddyMet: false`): the completion rule (6) does not need the meeting. |
| 5c | "If no buddy was named, People Ops assigns one from the team." | `BuddyCheck` → `none` → `FirstWeek/AssignBuddy` (form `assignBuddy`, role `peopleOps`) | a person's step | `buddy` (`minLength: 1`). Decline → on without a buddy (`buddyMet: false`, `MeetBuddy` skipped). |
| 6a | "At the end of the week" | `FirstWeek/AwaitWeekEnd` (until start + 4 working days: the Friday of a Monday start) | a wait | |
| 6b | "the new hire answers a short survey (1–5 rating and a comment)." | `FirstWeek/Survey` (form `survey`, role `newHire`) | a person's step | `rating` integer 1–5, `comment` string. Decline → `NotCompleted` (`missing: "survey"`). |
| 6c | "A rating of 2 or below opens a follow-up conversation with People Ops;" | `FirstWeek/RatingCheck` → `low` → `FirstWeek/FollowUp` (form `followUp`, role `peopleOps`, acknowledgement + notes) | decision + a person's step | `approve` = held. Decline → `NotCompleted` (`missing: "followUp"`). |
| 6d | "the onboarding is complete when the survey is in and, if needed, the follow-up is held." | `RatingCheck` → `ok` / `FollowUp` → `held` → `FirstWeek/Done` → `completed` | end (done when) | Checked by `RatingCheck` (survey in, rating > 2) and `FollowUp` (held). |
| 7 | "The onboarding is cancelled if the offer is withdrawn at any point before day one." | forms `withdrawPrepare`, `withdrawWelcome`, `withdrawReview`, `withdrawSend`, `withdrawDayOne` (role `peopleOps`, `manager`) → `withdrawn` → `Cancelled` | cancel at any point (patterns.md) | Every leaf of `BeforeStart` that stays active a while opens one; the request itself is withdrawn by declining it, the Head's form by `cancel`, the children are covered by `withdrawPrepare` (their parent leaf). `status: "withdrawn"`. |

## Ends

| End (root event) | Required by the source | Routes into it |
| --- | --- | --- |
| `completed` | the survey is in; the follow-up held when rating ≤ 2 | `RatingCheck:ok`, `FollowUp:held` (via `Done`) |
| `cancelled` | "cancelled": nothing more is done; `status` says why | `Request` declined (`requestDeclined`), a team declined (`teamDeclined`), `Escalate:cancel` or declined (`headCancelled`), any `withdraw*` (`withdrawn`), all via the `Cancelled` leaf |
| `notCompleted` (new: a decline after day one, patterns.md "Declines" limited in time) | the onboarding is not complete: `missing` names what | `Survey` declined, `FollowUp` declined |
| `checkFailed` (engine, patterns.md: a loop with no person) | the welcome email never met its required contents in 3 checks | `WriteWelcome` |
| `failed` / `timedOut` (engine) | the welcome agent failed or timed out | `WriteWelcome` (`timedOut` routed where `failed` goes) |

## Loops

- `Request` → `incomplete` → `Request` (asked until given, unbounded).
- `ItOrder` → `noTag` → `ItOrder` (asked until given).
- `ItOrder` → `outOfStock` → `StockChoice` → `other` → `ItOrder`; → `wait` → `AwaitRestock` → `retry` → `ItOrder` (unbounded, person-driven).
- `Prepare` → `late` → `Escalate` → `move` → `Prepare` (person-driven); `Escalate` → `unclear` → `Escalate` (asked until given).
- `WriteWelcome` → `fix` → `WriteWelcome` (no person: at most 3 failed checks → `checkFailed`).
- `ReviewWelcome` → `changes` → `WriteWelcome` → `ReviewWelcome` (at most two rounds → `asIs`); `ReviewWelcome` → `unclear` → `ReviewWelcome` (asked until given).

## People

| Person | Where |
| --- | --- |
| hiring manager (`manager`) | `Request`, `StockChoice`, `ReviewWelcome`, withdraw forms; told by `manager-notice.md` |
| People Ops (`peopleOps`) | `AskContract`, `AssignBuddy`, `FollowUp`, withdraw forms; its writing of the email is the agent `WriteWelcome`; its check of the request is the `Request` trigger |
| IT (`it`) | `ItOrder` |
| Facilities (`facilities`) | `BadgeDesk` |
| Payroll (`payroll`) | `Register` |
| Head of People (`headOfPeople`) | `Escalate` |
| buddy (`buddy`) | `MeetBuddy` |
| new hire (`newHire`) | `Survey`; receives the welcome email (`outbox/welcome.md`) |

## Outside resources

- The mail system (welcome email): an output file `outbox/welcome.md`; nothing is sent by the run.
- Laptop ordering, account creation, badge, desk, payroll system: done by the teams outside the run, reported through their forms (patterns.md: a person who acts in an outside system and reports back).
- The signed contract file: a reference (name or link) in the request or given by People Ops; the run does not read it.
- A calendar of working days: none; Mon–Fri counting (FRICTION in LOG.md).

## Sentences moved or left out

- "Owner: People Operations": context, no state.
- "from the signed offer to the end of their first week": the run starts at the request and ends after the survey.
- "(Mac or Linux)": the `laptop` enum; "the other model" is the other value.
- The buddy is named in the request (step 5's parenthesis), moved into the `Request` form.
- The contract being "attached" to the request (step 2) is a `contract` field of the `Request` form.

## Goals

Root outcome: "The new hire's onboarding is complete (survey in, follow-up held when the rating is 2 or below, the welcome email in the outbox), or it is cancelled before day one with `status` saying why, or it ends `notCompleted` naming what is missing."

- request complete (name, role, team, start date, laptop) → `Request`
- three teams confirmed (asset tag, desk number, contract registered) → `BeforeStart/Prepare` (children `ItSetup`, `FacilitiesSetup`, `PayrollSetup`), `Collect`
- start date moved or onboarding cancelled when late → `Escalate`
- welcome email written with its four contents → `WriteWelcome`; reviewed → `ReviewWelcome`; sent three working days before the start → `AwaitSend`, `SendWelcome`; manager told when sent as it stands → `SendWelcome`
- day one reached, buddy met → `AwaitDayOne`, `BuddyCheck`, `AssignBuddy`, `MeetBuddy`
- survey in → `AwaitWeekEnd`, `Survey`; follow-up held when ≤ 2 → `RatingCheck`, `FollowUp`; → `Done`
- cancelled with a status → `Cancelled`; not completed with `missing` → `NotCompleted`

`BeforeStart` outcome: "The welcome email is in the outbox and day one has come, or the onboarding is withdrawn or cancelled." → `Prepare`…`AwaitDayOne`.
`FirstWeek` outcome: "The survey is in and, when the rating is 2 or below, the follow-up is held; or the survey or follow-up was declined." → `BuddyCheck`…`Done`.
