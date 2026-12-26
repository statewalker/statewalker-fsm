# RESULT: New hire onboarding

Three processes, all events tables, no trigger or handler code. `Onboarding` (start parameters `offer`, `contractFile`, `dayMs`) runs what comes before day one as two `Preboarding` children side by side, the arrival and the watch on the offer, then the first week (`FirstWeek`). The arrival spawns four `Preparation` children at once: IT, Facilities, Payroll, and the watch on the start date. Ends: `completed`, `cancelled`, `incomplete`, and the engine's `childFailed`.

## Checks

| check | result |
| --- | --- |
| `validate --strict` | `valid: Onboarding, Preboarding, Preparation`, no warning |
| `check.sh --mapping` | `MAPPING.md: ok` |
| `check.sh --static` | `static: ok, 2 warning(s)`: 45/45 states reached, 11 ends witnessed, 37 table leaves |
| trial paths (`.scratch/paths/`, scripted) | 21 of 21 pass, none ambiguous |
| `real-welcome-reworked`, dry run with the stand-in | passes; not run with the real agent (the shell's trial does that) |

Counts: first turn 2 validate runs by hand, 5 static runs here, 2 on copies, 4 rounds of trial paths; second turn 4 static runs, 4 rounds of trial paths.

**The two warnings** (`READ BEFORE WRITE`, `Prepare` reading `tracks/facilities.json` and `tracks/startDate.json`): the children `Prepare` spawns write both files, and its rule reads them only once the team children have ended. The paths `full-run` and `date-moved` show the values arriving.

**Generated paths.** `--static --paths` makes none: 0 generated, 23 not, after about two minutes of search. (Before the second turn it made one, `gen-cancelled`, by answering the withdrawal form in the root; that form is now in a child.) It cannot build the data that brings a child through `Preboarding`, and no generated path waits on a clock, which every way to day one does. So `fixtures/smoke-params.json` (end `completed`) gives no smoke run either. The trial paths cover every end instead, every decision branch, and every loop through a person but one: `TellManager` asked again when the box is left unticked, which only the static check proves. Their start dates lie in the past, so each timer is due at once; `offer-withdrawn` uses a date in 2099 and `out-of-stock` a one-second day to show that the timers do wait.

## Decisions on what the source leaves open

| point | decision |
| --- | --- |
| "at most two rounds" of review | the manager may ask for changes twice, and both are worked in; the second rework goes out as it stands, not reviewed again |
| who writes the welcome email | an agent, the `welcome writer`, drafts it for People Ops from facts People Ops gives in a form (start time, reception contact, schedule: the source names no one else who has them); People Ops sends it, so a person reads it first |
| who records a withdrawn offer | People Ops, in a form open until day one, in a child of its own; declining it opens it again |
| working days | Monday to Friday; days begin at 00:00 UTC |
| "the end of the week" | the Friday of the start week; the next Friday for a weekend start |
| "tries again the next working day" | one day after the manager's answer, the following Monday from a Friday or a Saturday |
| a date moved to less than five working days ahead | a team still late is escalated again at once; the form says so |
| the teams confirm while the Head of People is deciding | the preparation goes on with the date in force |
| the date moves while a team's form is open | the team keeps its work and its form, which still shows the old date; forms opened later show the new one |
| an email finished after its sending day | it goes out as soon as it is ready |
| the buddy declines | People Ops assigns another |

**Declines** (every form can be declined). A team declining has not confirmed: its form opens again, and the escalation covers it. The manager declining to choose a laptop means waiting; declining to review sends the email as it stands. The Head of People declining cancels (`cancelledByHead`). Declining the request, the email facts or the sending cancels (`stepDeclined`), and those forms say so. After day one the source has no end for it, so `incomplete` is new, `status` naming the cause.

## Departures

- **Public holidays are not counted.** No table expression knows a calendar, and the source gives none.
- **A guard on each timed wait.** The five waits (`AwaitStock`, `AwaitDeadline`, `AwaitSendDay`, `AwaitDayOne`, `AwaitWeekEnd`) end on the engine's `at` timers. Each also has a rule sending the same event when the planned date is missing from the shared data, which no route leaves so. The static check has no notion of a timer: it wants a rule for every event and reports a wait as a gap.
- **`Preparation` and `Preboarding` are processes with a router** (`Route`), because a table leaf spawns one process.
- **`handover.json` and `dates.json` are declared `merge`**: `Preboard` starts two `Preboarding` children and validate cannot see that only the arrival writes these files.
- **`dayMs`** exists so that a test can shorten IT's wait; its default is a real day.

## Outside resources

The signed offer and the contract file are references the forms show; no state opens them. The laptop order, the accounts, the badge, the payroll system and the mail are handled by the teams, who record the result in their forms. No fakes.

## Agent

`WriteWelcome` (`normal`, `medium`) is the only agent state. A forgotten file or value is sent back like a wrong one: the outputs are optional for the engine and required by the check. The check covers the new hire's name, the three fact lines, the `First week` heading, and that a rework differs from the version reviewed. It does not check that every schedule item is there, since the manager may ask to change the schedule; the manager and People Ops read the email. A third failed check, or a failed call, ends the run on `childFailed`.

`.scratch/paths/real-welcome-reworked.json` is the trial: one rework asked by the manager (another start time, a line about lunch), then the approval.

## Review, round 1

| finding | answer |
| --- | --- |
| C3: a declined withdrawal form could not be reopened | fixed: `WatchOffer` runs as a child beside the arrival and asks again (`offerStands`); path `withdrawal-after-decline` declines twice, then withdraws, with the teams' work untouched |
| C6: a forgotten write failed `WriteWelcome` instead of sending it back | fixed: `welcome.md`, `statedStartTime`, `statedContact` are optional outputs, guarded in the rule; path `email-forgotten` |
| C4: the first week sat flat in the root | fixed: composite `FirstWeek`, with `rating` and `surveyComment` as its cells and `status` as its output |

The check's own advice, `contract-missing` ambiguous with `asked-again`, is fixed too: the path now counts its visits.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |

None was asked: ordinary practice settles each point above.

## Sequence

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  participant Shared as Run's shared data
  participant Preboarding as Preboarding
  actor role_hiring_manager as hiring manager
  actor role_People_Ops as People Ops
  participant Preparation as Preparation
  actor role_IT as IT
  actor role_Facilities as Facilities
  actor role_Payroll as Payroll
  actor role_Head_of_People as Head of People
  participant Preboarding_agent as Preboarding agent
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Shared-->>Onboarding: Preboard reads dates.json
  Shared-->>Onboarding: Preboard reads handover.json
  loop each item of constants.beforeDayOne
    Onboarding->>+Preboarding: Preboard spawns Preboarding (track, offer, contractFile, dayMs)
      Preboarding->>role_hiring_manager: Request: asks request
      role_hiring_manager-->>Preboarding: answers request
      Preboarding->>role_People_Ops: WatchOffer: asks withdrawal
      role_People_Ops-->>Preboarding: answers withdrawal
      Shared-->>Preboarding: Prepare reads tracks/facilities.json
      Shared-->>Preboarding: Prepare reads tracks/startDate.json
      loop each item of constants.tracks
        Preboarding->>+Preparation: Prepare spawns Preparation (track, newHire, role, team, laptop, startDate, contractFile, dayMs)
          Note over Preparation: ItSetup
          Preparation->>role_IT: OrderLaptop: asks order
          role_IT-->>Preparation: answers order
          Shared-->>Preparation: OrderLaptop reads tracks/startDate.json
          Preparation->>role_IT: ConfirmSetup: asks setup
          role_IT-->>Preparation: answers setup
          Shared-->>Preparation: ConfirmSetup reads tracks/startDate.json
          Preparation->>role_hiring_manager: ChooseModel: asks outOfStock
          role_hiring_manager-->>Preparation: answers outOfStock
          Shared-->>Preparation: PlanRetry reads tracks/it-retry.json
          Preparation->>Shared: PlanRetry writes tracks/*-retry.json
          Shared-->>Preparation: AwaitStock reads tracks/it-retry.json
          Note over Preparation: again: ChooseModel —otherModel→ OrderLaptop
          Note over Preparation: again: AwaitStock —nextWorkingDay→ OrderLaptop
          Preparation->>role_Facilities: PrepareDesk: asks desk
          role_Facilities-->>Preparation: answers desk
          Shared-->>Preparation: PrepareDesk reads tracks/startDate.json
          Note over Preparation: Payroll
          Preparation->>role_Payroll: RegisterContract: asks payroll
          role_Payroll-->>Preparation: answers payroll
          Shared-->>Preparation: RegisterContract reads tracks/startDate.json
          Preparation->>role_People_Ops: AskContract: asks contract
          role_People_Ops-->>Preparation: answers contract
          Shared-->>Preparation: AskContract reads tracks/startDate.json
          Note over Preparation: again: AskContract —provided→ RegisterContract
          Note over Preparation: Watch
          Shared-->>Preparation: PlanDeadline reads tracks/startDate.json
          Preparation->>Shared: PlanDeadline writes tracks/*.json
          Shared-->>Preparation: AwaitDeadline reads tracks/startDate.json
          Preparation->>role_Head_of_People: HeadDecision: asks escalation
          role_Head_of_People-->>Preparation: answers escalation
          Note over Preparation: again: HeadDecision —moved→ PlanDeadline
          Preparation->>Shared: Publish writes tracks/*.json
          Note over Preparation: again: PrepareDesk —deskConfirmed→ Publish
          Note over Preparation: again: Payroll —registered→ Publish
        Preparation-->>-Preboarding: confirmed | headCancelled (Prepare joins)
      end
      Shared-->>Preboarding: PlanDates reads dates.json
      Preboarding->>Shared: PlanDates writes dates.json
      Note over Preboarding: Welcome
      Preboarding->>role_People_Ops: GatherFacts: asks facts
      role_People_Ops-->>Preboarding: answers facts
      Preboarding->>Preboarding_agent: WriteWelcome (welcome.md, changes, deskNumber, newHire, receptionContact, reviewedText, role, schedule, startDate, startTime, team)
      Preboarding_agent-->>Preboarding: welcome.md, WriteWelcome_rounds, statedContact, statedStartTime
      Preboarding->>role_hiring_manager: ReviewWelcome: asks review
      role_hiring_manager-->>Preboarding: answers review
      Note over Preboarding: again: ReviewWelcome —changesAsked→ WriteWelcome
      Shared-->>Preboarding: AwaitSendDay reads dates.json
      Preboarding->>role_People_Ops: SendWelcome: asks send
      role_People_Ops-->>Preboarding: answers send
      Shared-->>Preboarding: AwaitDayOne reads dates.json
      Preboarding->>Shared: AwaitDayOne writes handover.json
      Preboarding->>role_People_Ops: TellManager: asks tell
      role_People_Ops-->>Preboarding: answers tell
      Note over Preboarding: again: CheckRequest —returned→ Request
      Note over Preboarding: again: Welcome —asItStands→ AwaitSendDay
      Note over Preboarding: again: TellManager —told→ AwaitDayOne
      Note over Preboarding: again: TellManager —notTold→ AwaitDayOne
    Preboarding-->>-Onboarding: withdrawn | stepDeclined | headCancelled | failed | dayOne (Preboard joins)
  end
  Note over Onboarding: FirstWeek
  Onboarding->>role_buddy: MeetNewHire: asks meeting
  role_buddy-->>Onboarding: answers meeting
  Onboarding->>role_People_Ops: AssignBuddy: asks assignBuddy
  role_People_Ops-->>Onboarding: answers assignBuddy
  Shared-->>Onboarding: AwaitWeekEnd reads dates.json
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_People_Ops: FollowUp: asks followUp
  role_People_Ops-->>Onboarding: answers followUp
  Note over Onboarding: again: MeetNewHire —buddyDeclined→ AssignBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ MeetNewHire
  Note over Onboarding: again: Preboard —headCancelled→ Cancel
  Note over Onboarding: again: Preboard —stepDeclined→ Cancel
```

## Shell (hybrid B)

Rounds: 1 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 2 warning(s) (3 processes, 45/45 states reached, 11 ends witnessed; 37 table leaves, 15005 cases; 65 reads checked)
  time: validate 82 ms, reach 7 ms, triggers 7421 ms, dataflow 9 ms; total 7562 ms (engine load 42 ms)
  warnings: 2 DATA READ BEFORE WRITE
warn  DATA  READ BEFORE WRITE Preboarding/Prepare shared:tracks/facilities.json: never written before this state on any route (the read is guarded) (route: Route:arrival Request:submitted CheckRequest:complete)
warn  DATA  READ BEFORE WRITE Preboarding/Prepare shared:tracks/startDate.json: never written before this state on any route (the read is guarded) (route: Route:arrival Request:submitted CheckRequest:complete)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## real-agent paths (kept for the trial)
real-welcome-reworked

## the design session's trial paths (.scratch/paths)
kept 21 of 21
PASS       asked-again (completed)
PASS       buddy-declined (incomplete)
PASS       contract-missing (completed)
PASS       date-moved (completed)
PASS       desk-line-once (completed)
PASS       email-forgotten (completed)
PASS       facts-declined (cancelled)
PASS       follow-up-declined (incomplete)
PASS       full-run (completed)
PASS       head-cancels (cancelled)
PASS       low-rating (completed)
PASS       offer-withdrawn (cancelled)
PASS       out-of-stock (completed)
PASS       request-declined (cancelled)
PASS       returned-request (completed)
PASS       review-declined (completed)
PASS       same-date-again (cancelled)
PASS       survey-declined (incomplete)
PASS       two-rounds (completed)
PASS       withdrawal-after-decline (cancelled)
PASS       writer-fails (childFailed)

## generated paths (check.sh --static --paths)
time: validate 70 ms, reach 6 ms, triggers 6983 ms, dataflow 15 ms, paths 424776 ms; total 431894 ms (engine load 44 ms)
  warnings: 2 DATA READ BEFORE WRITE
paths: 0 generated for Onboarding (0 pass, 0 fail), 23 not generated; ends 0/3, decision branches 0/15
  not generated end cancelled (Onboarding/Preboard: no child end makes its join take withdrawn (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated end incomplete (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated end completed (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated loop AssignBuddy:assigned MeetNewHire:buddyDeclined (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated loop MeetNewHire:reask (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated loop AssignBuddy:reask (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated loop Survey:reask (no route to it without a timer or an engine failure)
  not generated loop FollowUp:reask (no route to it without a timer or an engine failure)
  not generated branch Preboard:dayOne (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated branch Preboard:headCancelled (Onboarding/Preboard: no child end makes its join take headCancelled (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated branch Preboard:withdrawn (Onboarding/Preboard: no child end makes its join take withdrawn (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated branch Preboard:stepDeclined (Onboarding/Preboard: no child end makes its join take stepDeclined (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated branch BuddyNamed:named (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated branch BuddyNamed:noBuddy (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated branch AssignBuddy:assigned (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated branch AssignBuddy:incomplete (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated branch MeetNewHire:met (no route to it without a timer or an engine failure)
  not generated branch MeetNewHire:buddyDeclined (Onboarding/Preboard: no child end makes its join take dayOne (a child: Preboarding/Prepare: no child end makes its join take confirmed (a child: Preparation/Route: the simulated data takes startDate, not payroll (the route's earlier inputs decide it))))
  not generated branch Survey:lowRating (no route to it without a timer or an engine failure)
  not generated branch Survey:completed (no route to it without a timer or an engine failure)
  not generated branch Survey:incomplete (no route to it without a timer or an engine failure)
  not generated branch FollowUp:completed (no route to it without a timer or an engine failure)
  not generated branch FollowUp:incomplete (no route to it without a timer or an engine failure)

## full check (check.sh <work>, every path, scripted)
21 PASS
```

### Review

Verdict: pass.

### Contested

none

### Trial (one path with the real agent)

```
Trial: real-welcome-reworked with the real agent (check.sh <copy> claude real-welcome-reworked)
PASS       real-welcome-reworked (completed)

Run control: running, held: 0  [pause | continue | step]
┌─ root/Survey/1/survey
│ ▌ Ada Osei, how was your first week?
│ Rating* (1..5): []
│ Comment*: []
│ Reason (when declining): []
│ [▶ Submit]   [ Decline ]
│ open 
└─
answers[10] answers root/Survey/survey
── run 59acc338-c50c-4547-9c1e-5d3c58c1dc01 ──
Run control: running, held: 0  [pause | continue | step]

── run 59acc338-c50c-4547-9c1e-5d3c58c1dc01 ──
Run control: not live  [pause | continue | step]

run 59acc338-c50c-4547-9c1e-5d3c58c1dc01: ended (completed)
route: Onboarding > Preboard -dayOne-> FirstWeek > BuddyNamed -named-> MeetNewHire -met-> AwaitWeekEnd -weekEnded-> Survey -completed-> (end)
visits: {"Onboarding":1,"Preboard":1,"FirstWeek":1,"BuddyNamed":1,"MeetNewHire":1,"AwaitWeekEnd":1,"Survey":1} children: {"Preboarding":2,"Preparation":4}
vars: {"offer":"Offer 2027-014","contractFile":"contracts/2027-014-signed.pdf","dayMs":86400000,"newHire":"Ada Osei","team":"Data","buddy":"Kim","weekEndAt":"2026-02-06T00:00:00Z","rating":4,"surveyComment":"Good week","status":"completed"}
form meeting#1: Kim, you are the buddy of Ada Osei (team Data), who starts today. Meet them, then confirm it here.
form survey#1: Ada Osei, how was your first week?
form root.1/request#1: Onboarding request for the offer Offer 2027-014. Declining it cancels the onboarding.
form root.1/facts#1: All three teams have confirmed. For the welcome email to Ada Osei (Analyst, Data), starting on 2026-02-02: when do they start, who do they ask for, what does th
form root.1/review#1: Review the welcome email to Ada Osei: approve it, or reject it with the changes you want (request 1 of at most 2; after the last one it goes out as reworked, wi
form root.1/review#2: Review the welcome email to Ada Osei: approve it, or reject it with the changes you want (request 2 of at most 2; after the last one it goes out as reworked, wi
form root.1/send#1: Send this welcome email to Ada Osei now, then confirm it here. Declining cancels the onboarding. Subject: Welcome to the Data team, Ada Hi Ada Osei, Welcome! We
form root.1.1/order#1: Order a Mac laptop for Ada Osei (Analyst, Data), starting on 2026-02-02.
form root.1.1/setup#1: Create the accounts of Ada Osei (Analyst, Data), starting on 2026-02-02, then confirm with the asset tag of the Mac laptop.
form root.1.2/desk#1: Prepare the badge and the desk for Ada Osei (Analyst, Data), starting on 2026-02-02, then confirm with the desk number.
form root.1.3/payroll#1: Register the contract of Ada Osei (Analyst, Data), starting on 2026-02-02. The signed file: contracts/2027-014-signed.pdf.
form root.1.4/escalation#1: People Ops escalates: Ada Osei (Analyst, Data) starts on 2026-02-02 and these teams have not confirmed: IT, Facilities, Payroll. Move the start date or cancel t
form root.2/withdrawal#1: Answer this only when the offer Offer 2027-014 is withdrawn before day one: the onboarding is then cancelled. Leave it open while the offer stands.
root.1: Preboarding > Route -arrival-> Request -submitted-> CheckRequest -complete-> Prepare -confirmed-> PlanDates -planned-> Welcome > GatherFacts -given-> WriteWelcome -written-> RoundsLeft -forReview-> ReviewWelcome -changesAsked-> WriteWelcome -written-> RoundsLeft -forReview-> ReviewWelcome -approved-> AwaitSendDay -sendDay-> SendWelcome -sent-> AwaitDayOne -dayOne-> (end)
root.1.1: Preparation > Route -it-> ItSetup > OrderLaptop -ordered-> ConfirmSetup -itConfirmed-> Publish -confirmed-> (end)
root.1.2: Preparation > Route -facilities-> PrepareDesk -deskConfirmed-> Publish -confirmed-> (end)
root.1.3: Preparation > Route -payroll-> Payroll > ContractAttached -attached-> RegisterContract -registered-> Publish -confirmed-> (end)
root.1.4: Preparation > Route -startDate-> Watch > PlanDeadline -planned-> AwaitDeadline -escalated-> HeadDecision
root.2: Preboarding > Route -offer-> WatchOffer
```

Verified: yes
