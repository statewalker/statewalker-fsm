# RESULT

A process library for "New hire onboarding" in `processes/`: `Onboarding` (the root, one run per new employee), `TeamSetup` (one team's part of the preparation, three at once) and `DateWait` (a wait during which no form is open). It is valid under `--strict`, its routes and rules pass the layers, and seven scripted rehearsal runs reached the ends expected of them.

A run ends on `onboarded`, `cancelled` or `incomplete`; `status` says why.

## Checks

| check | result |
| --- | --- |
| `validate --strict` | `valid: DateWait, Onboarding, TeamSetup`, no warning |
| `check.sh --routes` | `routes: ok` |
| `check.sh --cases` | `cases: ok` (29 table leaves, 6803 cases, 32 of them by hand in `processes/cases.json`); see the first departure for `DateWait/AwaitDate` |
| `check.sh --mapping` | `MAPPING.md: ok` |
| `check.sh --paths-needed` | 33 crossings `NEEDED`, expected: this library has no test path by design |
| the dates | the library's own `CheckRequest` and `PlanDates` rules agree with a day-by-day calendar walk on every date tried from 2020 to 2040 (about 3,500), 0 wrong |
| rehearsal, in a copy under `.scratch/rehearse` | 7 of 7 runs PASS |

Validate runs by hand, both turns: 7 (one of them on a probe copy). Check runs: 8 of the layers here, 4 full rehearsals in a copy; the smoke generator was tried 3 times in a copy.

The rehearsal runs, which are not part of the library: the plain run; every loop at once (a bad date, a missing laptop choice, out of stock, the contract asked for, three requests for changes, a buddy who cannot come, a low rating); a team that declines, the start date moved and only that team asked again; the deadline passed and the Head of People cancelling; the offer withdrawn during the preparation; the offer withdrawn while the email waits; no buddy and no survey.

**The generated smoke run will not reach its end, and this is the generator's limit.** `fixtures/smoke-params.json` holds the right start parameters, and the rehearsed plain run ends on `onboarded` with them. But the generator finds no answers for a route that leaves a state with a form through that state's timer, as `AwaitSendDay` and `AwaitDayOne` do, so it leaves every form of the root unanswered: the run stops at `FillRequest` as `NOT ENDED`. It also answers one route per child process, so it would fill in IT's forms but never Facilities' or Payroll's.

Those parameters set `confirmLeadDays` to -5000 so that a start date in the past does not escalate at once. Use that value for rehearsals only.

## Decisions on what the source leaves open

No question was put to the owner: none of these seemed to need an answer before the chart could be drawn. The first five are the ones to look at.

| point | decision |
| --- | --- |
| "at most two rounds; after that People Ops sends it as it stands" | the manager may have the email changed twice; asking a third time sends it as it stands, and People Ops tells them what was not applied |
| the start date moves: do teams that have confirmed confirm again? | no: only the teams still missing are asked again, with the new date. Nothing tells the others, and a contract already registered keeps the old date unless someone acts |
| fewer than five working days are left when the request is complete, or after a move | the deadline has already passed, so the Head of People is asked at once, as the source literally says |
| a team declines its form | it has not confirmed: once the others are done, the Head of People is asked without waiting for the deadline |
| the survey or the follow-up is declined | a new end, `incomplete`: the source calls the onboarding complete only with both, and cancels only before day one |
| who records a withdrawn offer | People Ops (assumed), in a form that stays open beside each long step; the manager and the Head of People through their own forms |
| the email is late (day three before the start is past) | it goes out as soon as it is approved |
| working days and hours | Monday to Friday, no public holidays, in UTC: deadlines and the email at 09:00, the end of the week at 16:00 |
| "the end of the week" | the fifth working day, the start date counted; Friday for a Monday start |
| the buddy cannot come, or nobody can | People Ops assigns another; without any, the onboarding goes on and the follow-up form says so |
| the manager does not choose a model, or does not review the email | IT waits for the model first chosen; the email goes out as it stands and People Ops tells the manager |
| "People Ops returns the request with a note" | the check does it, since a missing item is a fact of the data |
| who writes the welcome email | People Ops, in a form: the source gives them the act, and nothing in the run holds the start time, the reception contact or the schedule |

Roles assumed: none beyond the source's own. The actors are the hiring manager, People Ops, IT, Facilities, Payroll, the Head of People, the buddy and the new hire.

## Departures

- **A rule that exists for the lint.** Validation requires a table on every leaf, and the rule layer reports a leaf that only waits for its timer as a `GAP`. `DateWait/AwaitDate` therefore has one rule, `noDate` (a `dueAt` of 0 ends the wait at once), which nothing in the library uses. The layer passes there because 0 is the only value it tries; the timer itself was seen working in the rehearsals.
- **Two waits run in a child process.** `AwaitWeekEnd` opens no form, so with a timer of its own it would be the bare timer leaf described above. `AwaitWorkingDay` works out its date as it starts, which a rule may not do (the layer refuses one that reads the clock) but a child's parameter may. Both use `DateWait`. The waits with a form open (`PrepareTeams`, `AwaitSendDay`, `AwaitDayOne`) have timers of their own, whose event the layer accepts only under the name `timedOut`.
- **One child process for three teams.** The skill suggests a process per kind of work, but a table's `spawn` names one process. `TeamSetup` takes the team as its parameter `owner` and follows that team's steps.
- **The buddy "from the team"** cannot be checked: the process holds no list of members, so the form asks for it.
- **A withdrawal form declined during the preparation stays closed**, because opening it again would restart the teams' forms. It opens again at the next step. In the two waits it reopens.
- **The signed contract is a path or a link**, not an upload, in the request and in Payroll's question alike.

## Outside resources and fakes

None is called by the process: the laptop order, the accounts, the badge, the contract's registration and the email are done by people, who report them in forms. There is no fake.

## Agents

None: no agent states. So there are no prompts, stand-ins, model tiers or efforts, and step 5b (the real agent) has no path to take.

**Next step:** have People Ops confirm the first five decisions above, then run one real onboarding with the default parameters.

## Review, round 1

| finding | what was done |
| --- | --- |
| C4: `AwaitSendDay` and `AwaitDayOne` spawn a child to wait for a date they already hold | agreed and fixed: each has its own timer (`emailAt`, `dayOneAt`), and `timedOut` leads where the child's end did. One reason for the child had been to let the smoke generator go further, which is no reason to shape the process |
| flow advice: `ComposeEmail` reads `welcome-email.md` unwritten | the file is written by that state itself; it is no longer declared as an input |

## Sequence

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor Person
  participant Shared as Run's shared data
  participant TeamSetup as TeamSetup
  participant DateWait as DateWait
  Onboarding->>Person: FillRequest: asks request
  Person-->>Onboarding: answers request
  Onboarding->>Person: PrepareTeams: asks withdrawPrepare
  Person-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: PrepareTeams reads confirmations/*.txt
  Shared-->>Onboarding: PrepareTeams reads contract/payroll.txt
  Shared-->>Onboarding: PrepareTeams reads laptop/it.txt
  loop each item of constants.teams
    Onboarding->>+TeamSetup: PrepareTeams spawns TeamSetup (owner, newHire, role, team, startDate, laptop, contractFile)
      TeamSetup->>Person: OrderLaptop: asks laptop
      Person-->>TeamSetup: answers laptop
      TeamSetup->>Shared: OrderLaptop writes laptop/*.txt
      TeamSetup->>Person: PrepareDesk: asks desk
      Person-->>TeamSetup: answers desk
      TeamSetup->>Shared: Confirm writes confirmations/*.txt
      TeamSetup->>Person: ChooseLaptop: asks model
      Person-->>TeamSetup: answers model
      TeamSetup->>Person: RegisterContract: asks register
      Person-->>TeamSetup: answers register
      TeamSetup->>Shared: RegisterContract writes contract/*.txt
      TeamSetup->>Person: RequestContract: asks contract
      Person-->>TeamSetup: answers contract
      loop each item of [(state.enteredAt / 86400000 + ((state.enteredAt / 86400000 + 3) % 7 >= 4 ? 7 - (state.enteredAt / 86400000 + 3) % 7 : 1)) * 86400000 + 9 * 3600000]
        TeamSetup->>+DateWait: AwaitWorkingDay spawns DateWait (dueAt)
          Note over DateWait: again: AwaitDate —noDate→ Reached
        DateWait-->>-TeamSetup: reached (AwaitWorkingDay joins)
      end
      Note over TeamSetup: again: PrepareDesk —ready→ Confirm
      Note over TeamSetup: again: ChooseLaptop —otherModel→ OrderLaptop
      Note over TeamSetup: again: RegisterContract —ready→ Confirm
      Note over TeamSetup: again: RequestContract —attached→ RegisterContract
      Note over TeamSetup: again: AwaitWorkingDay —nextDay→ OrderLaptop
    TeamSetup-->>-Onboarding: notConfirmed | confirmed (PrepareTeams joins)
  end
  Note over Onboarding: WelcomeEmail
  Onboarding->>Person: WriteEmail: asks email
  Person-->>Onboarding: answers email
  Shared-->>Onboarding: WriteEmail reads confirmations/facilities.txt
  Shared-->>Onboarding: ComposeEmail reads confirmations/facilities.txt
  Onboarding->>Person: ReviewEmail: asks review
  Person-->>Onboarding: answers review
  Onboarding->>Person: ReviewEmail: asks withdrawReview
  Person-->>Onboarding: answers withdrawReview
  Onboarding->>Person: AwaitSendDay: asks withdrawSendDay
  Person-->>Onboarding: answers withdrawSendDay
  Onboarding->>Person: SendEmail: asks send
  Person-->>Onboarding: answers send
  Note over Onboarding: again: ReviewEmail —changesRequested→ WriteEmail
  Note over Onboarding: again: ReviewEmail —acceptedAsIs→ AwaitSendDay
  Note over Onboarding: again: ReviewEmail —unreviewed→ AwaitSendDay
  Onboarding->>Person: Escalate: asks escalation
  Person-->>Onboarding: answers escalation
  Shared-->>Onboarding: Escalate reads confirmations/*.txt
  Onboarding->>Person: AwaitDayOne: asks withdrawDayOne
  Person-->>Onboarding: answers withdrawDayOne
  Onboarding->>Person: MeetNewHire: asks meeting
  Person-->>Onboarding: answers meeting
  Onboarding->>Person: AssignBuddy: asks assign
  Person-->>Onboarding: answers assign
  loop each item of [vars.weekEndAt]
    Onboarding->>+DateWait: AwaitWeekEnd spawns DateWait (dueAt)
      Note over DateWait: again: AwaitDate —noDate→ Reached
    DateWait-->>-Onboarding: reached (AwaitWeekEnd joins)
  end
  Onboarding->>Person: Survey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: FollowUp: asks followUp
  Person-->>Onboarding: answers followUp
  Note over Onboarding: again: CheckRequest —returned→ FillRequest
  Note over Onboarding: again: PrepareTeams —timedOut→ Escalate
  Note over Onboarding: again: Escalate —moved→ CheckRequest
  Note over Onboarding: again: MeetNewHire —unavailable→ AssignBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ MeetNewHire
  Note over Onboarding: again: AssignBuddy —noBuddy→ AwaitWeekEnd
```

## Shell (hybrid B)

Rounds: 1 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## validate --strict
valid: DateWait, Onboarding, TeamSetup

## layers (check.sh --routes --cases --paths-needed)
routes: ok (DateWait 3 pairs, 1 covering routes; Onboarding 49 pairs, 20 covering routes; TeamSetup 23 pairs, 10 covering routes; 5 ms)
cases: ok (29 table leaves, 6803 cases, 32 from cases.json; 243 ms)
  paths-needed: 33 crossings, 0 covered, 33 no path checks; keep 1 of 1 paths: smoke
  NEEDED      Onboarding: var newHire (FillRequest → CheckRequest, PrepareTeams, Escalate, WriteEmail, ReviewEmail, AwaitSendDay, SendEmail, AwaitDayOne, AssignBuddy, MeetNewHire, Survey, FollowUp): no path checks it where it is used
  NEEDED      Onboarding: var role (FillRequest → CheckRequest, PrepareTeams): no path checks it where it is used
  NEEDED      Onboarding: var team (FillRequest → CheckRequest, PrepareTeams, AssignBuddy): no path checks it where it is used
  NEEDED      Onboarding: var startDate (FillRequest, Escalate → FillRequest, CheckRequest, PrepareTeams, Escalate, WriteEmail, ComposeEmail): no path checks it where it is used
  NEEDED      Onboarding: var laptop (FillRequest → CheckRequest, PrepareTeams): no path checks it where it is used
  NEEDED      Onboarding: var buddy (FillRequest, AssignBuddy → CheckBuddy, AssignBuddy, MeetNewHire): no path checks it where it is used
  NEEDED      Onboarding: var contractFile (FillRequest → PrepareTeams): no path checks it where it is used
  NEEDED      Onboarding: var startDay (CheckRequest → PlanDates): no path checks it where it is used
  NEEDED      Onboarding: var escalateAt (PlanDates → PrepareTeams): no path checks it where it is used
  NEEDED      Onboarding: var emailAt (PlanDates → AwaitSendDay): no path checks it where it is used
  NEEDED      Onboarding: var dayOneAt (PlanDates → AwaitDayOne): no path checks it where it is used
  NEEDED      Onboarding: var weekEndAt (PlanDates → AwaitWeekEnd): no path checks it where it is used
  NEEDED      Onboarding: var intro (WriteEmail → ComposeEmail): no path checks it where it is used
  NEEDED      Onboarding: var startTime (WriteEmail → ComposeEmail): no path checks it where it is used
  NEEDED      Onboarding: var receptionContact (WriteEmail → ComposeEmail): no path checks it where it is used
  NEEDED      Onboarding: var schedule (WriteEmail → ComposeEmail): no path checks it where it is used
  NEEDED      Onboarding: var reviewRounds (WriteEmail, ReviewEmail → WriteEmail, ReviewEmail): no path checks it where it is used
  NEEDED      Onboarding: var reviewOutcome (ReviewEmail → SendEmail): no path checks it where it is used
  NEEDED      Onboarding: var reviewNotes (ReviewEmail → WriteEmail, SendEmail): no path checks it where it is used
  NEEDED      Onboarding: var buddyMeeting (AssignBuddy, MeetNewHire → FollowUp): no path checks it where it is used
  NEEDED      Onboarding: var rating (Survey → CheckRating, FollowUp): no path checks it where it is used
  NEEDED      Onboarding: var comment (Survey → FollowUp): no path checks it where it is used
  NEEDED      Onboarding: file welcome-email.md (ComposeEmail → ReviewEmail, SendEmail): no path checks it where it is used
  NEEDED      Onboarding: parameter owner of TeamSetup (PrepareTeams → TeamSetup/PickTeam, TeamSetup/OrderLaptop, TeamSetup/RegisterContract, TeamSetup/Confirm): no path checks it where it is used
  NEEDED      Onboarding: parameter newHire of TeamSetup (PrepareTeams → TeamSetup/OrderLaptop, TeamSetup/ChooseLaptop, TeamSetup/PrepareDesk, TeamSetup/RequestContract, TeamSetup/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter role of TeamSetup (PrepareTeams → TeamSetup/OrderLaptop, TeamSetup/PrepareDesk): no path checks it where it is used
  NEEDED      Onboarding: parameter team of TeamSetup (PrepareTeams → TeamSetup/OrderLaptop, TeamSetup/PrepareDesk): no path checks it where it is used
  NEEDED      Onboarding: parameter startDate of TeamSetup (PrepareTeams → TeamSetup/OrderLaptop, TeamSetup/PrepareDesk, TeamSetup/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of TeamSetup (PrepareTeams → TeamSetup/PickTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamSetup (PrepareTeams → TeamSetup/PickTeam): no path checks it where it is used
  NEEDED      TeamSetup: var chosenLaptop (PickTeam, ChooseLaptop → OrderLaptop, ChooseLaptop): no path checks it where it is used
  NEEDED      TeamSetup: var signedContract (PickTeam, RequestContract → CheckContract, RegisterContract): no path checks it where it is used
  NEEDED      TeamSetup: var confirmation (OrderLaptop, PrepareDesk, RegisterContract → Confirm): no path checks it where it is used

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## data flow on every route (flow.mjs)
flow: ok (63 routes walked; advice)

## smoke run (smoke.mjs, then check.sh <work> smoke)
smoke: Onboarding, 16 steps to onboarded, 12 answers (fixtures/smoke-params.json)
  Onboarding: no form answers found that keep to the route (the forms on it are left unanswered)
  TeamSetup/AwaitWorkingDay spawns DateWait per item of [(state.enteredAt / 86400000 + ((state.enteredAt / 86400000 + 3) % 7 >= 4 ? 7 - (state.enteredAt / 86400000 + 3) % 7 : 1)) * 86400000 + 9 * 3600000]: answered for 2 items
  TeamSetup/AwaitWorkingDay spawns DateWait per item of [(state.enteredAt / 86400000 + ((state.enteredAt / 86400000 + 3) % 7 >= 4 ? 7 - (state.enteredAt / 86400000 + 3) % 7 : 1)) * 86400000 + 9 * 3600000]: answered for 2 items
  TeamSetup/AwaitWorkingDay spawns DateWait per item of [(state.enteredAt / 86400000 + ((state.enteredAt / 86400000 + 3) % 7 >= 4 ? 7 - (state.enteredAt / 86400000 + 3) % 7 : 1)) * 86400000 + 9 * 3600000]: answered for 2 items
  TeamSetup/AwaitWorkingDay spawns DateWait per item of [(state.enteredAt / 86400000 + ((state.enteredAt / 86400000 + 3) % 7 >= 4 ? 7 - (state.enteredAt / 86400000 + 3) % 7 : 1)) * 86400000 + 9 * 3600000]: answered for 2 items
  Onboarding/PrepareTeams spawns TeamSetup per item of constants.teams: answered for 2 items
  TeamSetup/AwaitWorkingDay spawns DateWait per item of [(state.enteredAt / 86400000 + ((state.enteredAt / 86400000 + 3) % 7 >= 4 ? 7 - (state.enteredAt / 86400000 + 3) % 7 : 1)) * 86400000 + 9 * 3600000]: answered for 2 items
  TeamSetup/AwaitWorkingDay spawns DateWait per item of [(state.enteredAt / 86400000 + ((state.enteredAt / 86400000 + 3) % 7 >= 4 ? 7 - (state.enteredAt / 86400000 + 3) % 7 : 1)) * 86400000 + 9 * 3600000]: answered for 2 items
  TeamSetup/AwaitWorkingDay spawns DateWait per item of [(state.enteredAt / 86400000 + ((state.enteredAt / 86400000 + 3) % 7 >= 4 ? 7 - (state.enteredAt / 86400000 + 3) % 7 : 1)) * 86400000 + 9 * 3600000]: answered for 2 items
  TeamSetup/AwaitWorkingDay spawns DateWait per item of [(state.enteredAt / 86400000 + ((state.enteredAt / 86400000 + 3) % 7 >= 4 ? 7 - (state.enteredAt / 86400000 + 3) % 7 : 1)) * 86400000 + 9 * 3600000]: answered for 2 items
  Onboarding/PrepareTeams spawns TeamSetup per item of constants.teams: answered for 2 items
  Onboarding/AwaitWeekEnd spawns DateWait per item of [vars.weekEndAt]: answered for 2 items
  Onboarding/AwaitWeekEnd spawns DateWait per item of [vars.weekEndAt]: answered for 2 items
NOT ENDED  smoke (expected onboarded; waits on nothing: Onboarding/FillRequest)
    status: running
    root: Onboarding/FillRequest (running, Onboarding)
      open: root/FillRequest/request  Fill in the onboarding request for your new hire.
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
