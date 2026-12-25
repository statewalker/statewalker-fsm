# MAPPING — New hire onboarding → `Onboarding`

Library: `processes/Onboarding` (root), children `ItSetup`, `FacilitiesSetup`, `PayrollSetup` (one per team of step 2).

## Stages

| # | Source (quoted) | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 0 | "Owner: People Operations. Use this checklist for every new employee from the signed offer to the end of their first week." | `Onboarding` (root) | process | One run per new hire; starts after the signed offer. |
| 1 | "The hiring manager fills in the onboarding request: the new hire's name, role, team, start date and laptop choice (Mac or Linux)." | `Request` | person's step (form `request`, role hiringManager) | Fields name, role, team, startDate (format date), laptop (enum mac/linux) are optional in the schema so a missing one can be detected; plus `buddy` (step 5) and `contractFile` (step 2, Payroll). |
| 1a | "If any of these is missing, People Ops returns the request with a note saying what is missing, and the manager completes it." | `CheckRequest` → `incomplete` → `Request` | decision (People Ops, code) | Loop, asked until given: the note is `facts.reason` ("The request is missing: team.") shown in the `request` form's message, the form pre-filled with the earlier answer. An unparseable start date counts as missing. |
| 2 | "Three things then happen in parallel, each owned by a different team" | `Prepare` | parallel group (spawns `ItSetup`, `FacilitiesSetup`, `PayrollSetup`) | Join on the shared files `teams/it.json`, `teams/facilities.json`, `teams/payroll.json`. |
| 2a | "**IT** orders the laptop and creates the accounts (email, chat, code hosting). IT confirms with the asset tag of the laptop." | `ItSetup/OrderLaptop` | person's step (form `order`, role it) | Done when: decision `ordered`, an asset tag (trimmed, non-empty) and all three accounts ticked; else asked again (`unclear`) with a note. |
| 2b | "If the chosen laptop is out of stock, IT asks the manager to pick the other model or to wait" | `ItSetup/PickLaptop` | person's step (form `pick`, choice, role hiringManager) | `otherModel` → `OrderLaptop` with the other model; `wait` → `WaitDay`. |
| 2c | "waiting means IT tries again the next working day." | `ItSetup/WaitDay` → `OrderLaptop` | wait (one working day, `workingDayMs`) | Loop (person-driven, unbounded: the manager can always pick the other model). |
| 2d | "**Facilities** prepares the badge and the desk. They confirm with the desk number." | `FacilitiesSetup/PrepareDesk` | person's step (form `desk`, role facilities) | Done when the desk number is non-empty and the badge is ticked ready; else asked again. |
| 2e | "**Payroll** registers the contract." | `PayrollSetup/RegisterContract` | person's step (form `register`, approval, role payroll) | approve = registered. A reject = Payroll could not register: not confirmed. |
| 2f | "Payroll needs the signed contract file; if it is not attached, Payroll asks People Ops for it." | `PayrollSetup/HasContract` → `AskContract` | decision + person's step (form `contract`, role peopleOps) | The contract is a file name attached to the request (`contractFile`); a missing one is asked from People Ops. |
| 2g | (engine) each child's result back to the parent (rule 4) | `PublishIt`, `PublishFacilities`, `PublishPayroll` | code | Writes `shared:/teams/<team>.json` `{ status, … }` on every end, confirmed or not. |
| 3 | "When all three have confirmed, People Ops writes the welcome email: start time, desk number, who to ask for at reception, and the first-week schedule." | `Welcome/WriteWelcome` | agent work (role peopleOps, played by an agent) | `welcome.md` with four required parts (see contents below); trigger checks them; bounded check loop (3 tries → `checkFailed`). |
| 3a | "The manager reviews it and either approves it or asks for changes" | `Welcome/ReviewWelcome` | person's step (form `review`, role hiringManager; shows welcome.md) | `approve` → `Approved`; `changes` (with text) → `WriteWelcome` with the feedback. |
| 3b | "(at most two rounds; after that People Ops sends it as it stands and tells the manager)" | `ReviewWelcome` `asIs` → `TellManager` | bound + code | Reading: a round = a request for changes and its revision; two rounds are honoured; a third request for changes is not, the email goes as it stands and `manager-notice.md` tells the manager, with the changes not made. Bounded: `ReviewWelcome` visited at most 3 times. |
| 4 | "The welcome email goes out three working days before the start date." | `AwaitSend` → `SendWelcome` | wait (until startAt − 3 working days) + code | Sending email is an outside action: `SendWelcome` writes `outbox/welcome.md` (what would be sent) — no mail system in the run. If that moment has passed already, it goes at once (rule 6). |
| 4a | "If any of the three teams has not confirmed five working days before the start date, People Ops escalates to the Head of People" | `Prepare` `late` → `Escalate` | deadline in the join (startAt − 5 working days) | Only while the teams have not all confirmed. |
| 4b | "who either moves the start date (and the process continues with the new date) or cancels the onboarding." | `Escalate` (form `escalation`, role headOfPeople) | person's step | `moved` → `Prepare` again with the new date (only teams not yet confirmed are spawned again); `cancelled` → end `cancelled`. Move without a usable date → asked again (`unclear`). |
| 5 | "On day one, the buddy (named by the manager in the request) meets the new hire." | `AwaitStart` → `FirstWeek/HasBuddy` → `MeetBuddy` | wait (until startAt) + decision + person's step (form `meeting`, role buddy) | The buddy records the meeting. |
| 5a | "If no buddy was named, People Ops assigns one from the team." | `FirstWeek/AssignBuddy` (form `buddy`, role peopleOps) | person's step | |
| 6 | "At the end of the week, the new hire answers a short survey (1–5 rating and a comment)." | `FirstWeek/AwaitWeekEnd` → `Survey` (form `survey`, role newHire) | wait (startAt + 4 working days) + person's step | rating integer 1–5, comment string (minLength 1). |
| 6a | "A rating of 2 or below opens a follow-up conversation with People Ops" | `FirstWeek/RouteRating` → `FollowUp` (form `followUp`, role peopleOps) | decision + person's step | `low` (≤ 2) / `fine` (≥ 3). |
| 6b | "the onboarding is complete when the survey is in and, if needed, the follow-up is held." | `FirstWeek/Complete` → end `completed` | pass-through | Done when: survey variable present; when low, `followUp` notes recorded. |
| 7 | "The onboarding is cancelled if the offer is withdrawn at any point before day one." | `withdraw<State>` forms on every leaf before day one that stays active a while → end `cancelled` | cancel at any point (role peopleOps) | Leaves: `Prepare` (children), `Escalate` (another person's form), `WriteWelcome` (agent), `ReviewWelcome` (another person's form), `AwaitSend`, `AwaitStart` (timers). `Request` and `CheckRequest`: the manager's own decline of `request`. After day one there is no withdraw. |

## Sentences moved or left out

- "Owner: People Operations." → the role `peopleOps` of the root; the owner is not a state.
- "from the signed offer" → the run starts after it; the offer itself is out of run.
- "each owned by a different team" → one child process per team (patterns.md, "Different steps at the same time").
- "The welcome email goes out" → the email is written to `outbox/welcome.md` (no mail system; outside action becomes an output). Delivering it to the new hire's mailbox is out of scope of the run.
- "start time" → not among the request's fields: a start parameter `startTime` (default `"09:00"`), listed in RESULT.md as an ambiguity.
- "who to ask for at reception" → the buddy when named, else the hiring manager of the team (the request has no other contact); the agent's prompt says so.
- "the first-week schedule" → the agent drafts it from role and team, marked as a proposal (no schedule is given by the source).

## Required contents

- Request: name, role, team, start date, laptop (mac/linux) — `request` variable, checked by `CheckRequest`; buddy (optional) and contractFile (optional).
- IT's confirmation: asset tag — `assetTag` (shared `teams/it.json`), checked by `OrderLaptop`; accounts email, chat, code hosting — booleans checked by `OrderLaptop`.
- Facilities' confirmation: desk number — `deskNumber` (shared `teams/facilities.json`), checked by `PrepareDesk`; badge — boolean.
- Payroll: contract registered — `registered` (shared `teams/payroll.json`), from `RegisterContract`.
- Welcome email: start time (`Start time:` line with `startTime` and the start date), desk number (`Desk:` line equal to `deskNumber`), who to ask for at reception (`Reception:` line, non-empty), first-week schedule (`## First-week schedule` heading with at least one item) — `welcome.md`, checked by the `WriteWelcome` trigger.
- Survey: rating 1–5 and a comment — `survey` variable (form schema).

## Done when

- request complete — `CheckRequest` trigger (every field present, date parseable).
- IT confirmed — `OrderLaptop` trigger (asset tag + three accounts); Facilities confirmed — `PrepareDesk` trigger (desk + badge); Payroll confirmed — `RegisterContract` trigger (approve).
- all three confirmed — `Prepare` join (`teams/*.json` all `confirmed`).
- welcome email written — `WriteWelcome` trigger (four parts); approved — `ReviewWelcome` (approve, or as it stands at the bound).
- onboarding complete — `RouteRating` (survey in) and `FollowUp` (held, notes recorded) → `Complete`.

## Otherwise / if not

- request field missing → `incomplete` back to `Request` (loop).
- laptop out of stock → `PickLaptop`: other model or wait (loop through `WaitDay`).
- contract not attached → `AskContract`.
- manager asks for changes → `WriteWelcome` again; past two rounds → `asIs` → `TellManager`.
- a team not confirmed five working days before → `Escalate`; Head moves → `Prepare`; Head cancels → `cancelled`.
- no buddy → `AssignBuddy`.
- rating ≤ 2 → `FollowUp`; else `Complete`.
- offer withdrawn before day one → `cancelled`.
- welcome draft fails its check → back to `WriteWelcome` with the reason (engine: loop with no person, bounded, `checkFailed` on the third failed check).

## Ends

| End (root event) | What the source requires | Routes into it |
| --- | --- | --- |
| `completed` | survey in; follow-up held when rating ≤ 2 | `FirstWeek/Complete` (from `RouteRating:fine` or `FollowUp:held`) |
| `cancelled` | onboarding stopped before day one (`status`: `declined`, `withdrawn`, `headCancelled`, `headDeclined`) | `Request` decline, `withdraw*` forms, `Escalate` cancel/decline |
| `unfinished` | (new end, patterns.md "Declines": a decline after day one, when `cancelled` is limited to before day one) `status` says which form | `Survey` or `FollowUp` declined |
| `checkFailed` | (engine) the welcome draft failed its check three times | `WriteWelcome` |
| `failed` / `timedOut` | (engine) the agent writing the welcome failed or hung | `WriteWelcome` |

## Loops

- Request returned until complete (asked until given; person-driven, unbounded).
- IT: out of stock → other model / wait a working day → order again (person-driven, unbounded).
- Escalation → moved date → `Prepare` again (person-driven, unbounded).
- Welcome review: changes → rewrite, at most two rounds (bounded, `asIs` at the third request).
- Welcome check: wrong draft → rewrite (no person, bounded: `checkFailed` on the third failed check).
- Forms asked again on an unusable answer: `order` (no asset tag / account missing), `desk` (no desk / badge), `escalation` (move without a date), `contract` (blank).

## Declines

- `request` (manager) → `cancelled` (`status: "declined"`): the source's only non-success end before day one.
- `order` (IT), `pick` (manager), `desk` (Facilities), `contract` (People Ops), `register` (Payroll) → the team did not act: its child ends `notConfirmed`; the join waits and the five-day escalation follows.
- `escalation` (Head) → `cancelled` (`status: "headDeclined"`): an approver who declines rejects.
- `review` (manager) → the work can do without it: sent as it stands (`asIs`, `reviewAnswer: "declined"`), the manager told.
- `buddy` (People Ops) → on without a buddy (`buddy: ""`); `meeting` (buddy) → on, meeting not held (`buddyMet: false`).
- `survey` (new hire), `followUp` (People Ops) → `unfinished` (`status: "surveyDeclined"` / `"followUpDeclined"`).
- `withdraw*` forms: a decline of a withdraw form is not a withdrawal (the form stays as it is; nothing happens).

## People

- Hiring manager → `Request`, `PickLaptop`, `ReviewWelcome`; told via `manager-notice.md` (`TellManager`).
- People Ops → `CheckRequest` (code), `AskContract`, `WriteWelcome` (agent), `TellManager`, `SendWelcome` (code), `AssignBuddy`, `FollowUp`, `withdraw*`.
- IT → `OrderLaptop`; Facilities → `PrepareDesk`; Payroll → `RegisterContract`.
- Head of People → `Escalate`.
- Buddy → `MeetBuddy`.
- New hire → `Survey`; receives the welcome email (out of run: `outbox/welcome.md`).

## Cast

Roles: `hiringManager`, `peopleOps`, `it`, `facilities`, `payroll`, `headOfPeople`, `buddy`, `newHire`; the welcome writer is `peopleOps` played by an agent.

| State | Participants | Event → initiator |
| --- | --- | --- |
| Request | hiringManager | submitted, cancelled → hiringManager |
| CheckRequest | peopleOps | complete, incomplete → peopleOps (code) |
| Prepare | peopleOps, it, facilities, payroll | confirmed → engine (join); late → engine (clock); cancelled → peopleOps |
| ItSetup/OrderLaptop | it | ordered, outOfStock, unclear, notDone → it |
| ItSetup/PickLaptop | hiringManager, it | otherModel, wait, notDone → hiringManager |
| ItSetup/WaitDay | it | nextDay → engine (clock) |
| FacilitiesSetup/PrepareDesk | facilities | ready, unclear, notDone → facilities |
| PayrollSetup/HasContract | payroll | attached, missing → payroll (code) |
| PayrollSetup/AskContract | payroll, peopleOps | attached, unclear, notDone → peopleOps |
| PayrollSetup/RegisterContract | payroll | registered, notDone → payroll |
| Publish* | engine | confirmed, notConfirmed → engine (code) |
| Escalate | peopleOps, headOfPeople | moved, unclear, cancelled → headOfPeople (cancelled also peopleOps by withdrawal) |
| WriteWelcome | peopleOps (agent) | written, fix, checkFailed → engine (check); cancelled → peopleOps |
| ReviewWelcome | hiringManager, peopleOps | approve, changes, asIs → hiringManager; cancelled → peopleOps |
| TellManager | peopleOps | told → engine (code) |
| AwaitSend / AwaitStart | peopleOps | sendTime / dayOne → engine (clock); cancelled → peopleOps |
| SendWelcome | peopleOps | sent → engine (code) |
| HasBuddy | peopleOps | named, none → engine (code) |
| AssignBuddy | peopleOps | assigned, skipped → peopleOps |
| MeetBuddy | buddy, newHire | met, missed → buddy |
| AwaitWeekEnd | peopleOps | weekEnd → engine (clock) |
| Survey | newHire | answered, unfinished → newHire |
| RouteRating | peopleOps | low, fine → engine (code) |
| FollowUp | peopleOps, newHire | held, unfinished → peopleOps |

Availability (a team member away, a manager on leave) is a wait on the form, never a state.

## Outside resources

- Mail system (the welcome email) → output file `outbox/welcome.md`; no fake needed.
- The signed contract file → a file name in the request (`contractFile`) or given by People Ops; the run does not read it.
- IT's ordering system, accounts, Facilities' badge system, Payroll's system → people acting outside and reporting back through forms (patterns.md); no fakes.
- The calendar ("working days") → `workingDayMs` (default one day; Saturdays and Sundays skipped at that length) and the start date.

## Goals

Root outcome: "The onboarding ended completed (the survey is in, and when its rating is 2 or below, the follow-up is held), cancelled before day one, or unfinished after day one; when completed, the welcome email went out to `outbox/welcome.md` before the start date."
- request complete → `Request` + `CheckRequest` (hiringManager, peopleOps).
- laptop ordered with asset tag, accounts created → `ItSetup` (it), choice of model on out-of-stock by hiringManager.
- badge and desk with desk number → `FacilitiesSetup` (facilities).
- contract registered → `PayrollSetup` (payroll; contract from peopleOps when missing).
- all three confirmed or escalated → `Prepare` (join), `Escalate` (headOfPeople moves or cancels).
- welcome email written with its four parts → `WriteWelcome` (peopleOps agent).
- welcome email approved or sent as it stands, manager told → `ReviewWelcome` (hiringManager), `TellManager` (peopleOps).
- welcome email sent three working days before start → `AwaitSend` + `SendWelcome` (peopleOps).
- buddy meets new hire on day one → `AwaitStart` + `HasBuddy`/`AssignBuddy` (peopleOps) + `MeetBuddy` (buddy).
- survey in at the end of the week → `AwaitWeekEnd` + `Survey` (newHire).
- follow-up held when rating ≤ 2 → `RouteRating` + `FollowUp` (peopleOps).
- cancelled when the offer is withdrawn before day one → `withdraw*` forms (peopleOps) and `Request` decline.
Composite `Welcome` outcome: "welcome.md names the start time, the desk number, whom to ask for at reception and a first-week schedule, and the manager approved it, or it goes as it stands after two rounds of changes with manager-notice.md written." → `WriteWelcome`, `ReviewWelcome`, `TellManager`, `Approved`.
Composite `FirstWeek` outcome: "The survey is in, and when its rating is 2 or below the follow-up notes are recorded; or a survey or follow-up was declined." → `HasBuddy`, `AssignBuddy`, `MeetBuddy`, `AwaitWeekEnd`, `Survey`, `RouteRating`, `FollowUp`, `Complete`.
