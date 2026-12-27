# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2663 lines) into 51 files (14745 lines). 43 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, TeamPreparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 61 pairs, 24 covering routes; TeamPreparation 32 pairs, 19 covering routes; 7 ms)
cases: ok (32 table leaves, 11856 cases, 34 from cases.json; 1881 ms)
  warning   NO CASE Onboarding/Preparation/HeadDecides: moved: no case makes its rule hold (when forms.headDecides.status == "answered" && (forms.headDecides.value.decision == "move" && has(forms.headDecides.value.new); it reads forms.headDecides.value.decision, forms.headDecides.value.newStartDate, vars.startDate together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Onboarding/PrepareTeams: no child end makes its join take teamMissing (a child: TeamPreparation/WaitForStock: the simulated data takes no event, not retryDue (the route's earlier inputs decide it)))
  unreached Onboarding/Preparation/HeadDecides: rule 1 (moved) never holds in 1011 cases
  paths-needed: 29 crossings, 27 covered, 2 no path checks; keep 1 of 38 paths: team-preparation-attach-contract-contract-given-twice
  NEEDED      Onboarding: parameter laptopChoice of TeamPreparation (PrepareTeams → TeamPreparation/RouteTeam): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamPreparation (PrepareTeams → TeamPreparation/RouteTeam): no path checks it where it is used
  branches: 9 decision branches, 9 taken by a path
PASS       assign-buddy-assigned (completed)
PASS       assign-buddy-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (completed)
PASS       change-rounds-twice (cancelled)
PASS       check-request-incomplete-arm-4 (completed)
PASS       complete-request-cancelled-asked-again (cancelled)
PASS       complete-request-cancelled (cancelled)
PASS       complete-request-resubmitted-sets-incomplete (cancelled)
PASS       complete-request-resubmitted (completed)
PASS       completed (completed)
PASS       fill-request-cancelled-asked-again (cancelled)
PASS       fill-request-cancelled (cancelled)
PASS       fill-request-requested-sets-2-incomplete (cancelled)
PASS       follow-up-not-held (completed)
PASS       head-decides-cancelled-2 (cancelled)
PASS       head-decides-cancelled (cancelled)
PASS       meet-new-hire-not-met (completed)
PASS       prepare-teams-cancelled (cancelled)
PASS       return-request-cancelled (cancelled)
PASS       review-email-cancelled (cancelled)
PASS       send-email-cancelled (cancelled)
PASS       survey-not-answered (completed)
PASS       team-preparation-attach-contract-contract-given-twice (completed)
PASS       team-preparation-attach-contract-contract-not-given-twice (completed)
PASS       team-preparation-choose-laptop-not-chosen-twice (completed)
PASS       team-preparation-choose-laptop-switched-twice (completed)
PASS       team-preparation-choose-laptop-waiting (completed)
PASS       team-preparation-order-laptop-it-not-ready-twice (completed)
PASS       team-preparation-prepare-desk-desk-not-ready-twice (completed)
PASS       team-preparation-prepare-desk-facilities-cannot-elsewhere (completed)
PASS       team-preparation-register-contract-not-registered-twice (completed)
PASS       tell-manager-cancelled (cancelled)
PASS       tell-new-date-cancelled (cancelled)
PASS       tell-new-date-date-told-once (completed)
PASS       wait-to-send-cancelled-asked-again (cancelled)
PASS       wait-to-send-cancelled (cancelled)
PASS       write-email-cancelled (cancelled)
AMBIGUOUS  cancelled: its checks also pass on fill-request-cancelled-asked-again (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  completed: its checks also pass on team-preparation-attach-contract-contract-given-twice, team-preparation-attach-contract-contract-not-given-twice, team-preparation-prepare-desk-desk-not-ready-twice, team-preparation-register-contract-not-registered-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 13 of 61 pair(s) no path's trace takes, each on a covering route: Request/CompleteRequest:reask, Preparation/PrepareTeams:childFailed, Preparation/HeadDecides:reask, WelcomeEmail/ReviewEmail:reask, Preparation/TellNewDate:reask, TellManager:reask, SendEmail:reask, WaitForDayOne:cancelled, WaitForDayOne:reask, AssignBuddy:reask, MeetNewHire:reask, Feedback/Survey:reask …
  unproved  TeamPreparation: 11 of 32 pair(s) no path's trace takes, each on a covering route: Laptop/OrderLaptop:unconfirmed, Laptop/OrderLaptop:reask, PrepareDesk:unconfirmed, PrepareDesk:reask, Contract/RegisterContract:payrollCannot, Contract/RegisterContract:unconfirmed, Contract/RegisterContract:reask, Laptop/ChooseLaptop:unconfirmed, Laptop/ChooseLaptop:reask, Contract/AttachContract:unconfirmed, Contract/AttachContract:reask
(the paths a deadline ends, the timers shortened:)
PASS       team-preparation-attach-contract-unconfirmed-late-elsewhere (completed)
PASS       team-preparation-choose-laptop-unconfirmed-late-elsewhere (completed)
PASS       team-preparation-order-laptop-unconfirmed-late-elsewhere (completed)
PASS       team-preparation-prepare-desk-unconfirmed-late-elsewhere (completed)
PASS       team-preparation-register-contract-unconfirmed-late-elsewhere (completed)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `team-preparation-order-laptop-unconfirmed-late-elsewhere`, `team-preparation-choose-laptop-unconfirmed-late-elsewhere`, `team-preparation-prepare-desk-unconfirmed-late-elsewhere`, `team-preparation-attach-contract-unconfirmed-late-elsewhere`, `team-preparation-register-contract-unconfirmed-late-elsewhere`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/FollowUp: held → the end completed: sent as completed
EVENT   TeamPreparation/OrderLaptop: late → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/ChooseLaptop: late → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/PrepareDesk: late → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/AttachContract: late → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/RegisterContract: late → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/WaitForDeadline: deadlineCame → the end unconfirmed: sent as unconfirmed
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `completed` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `complete-request-resubmitted` | `completed` | `CompleteRequest` sends `resubmitted` back to `CheckRequest` twice, the second round with the same answers |
| `tell-new-date-date-told-once` | `completed` | `TellNewDate` sends `dateTold` back to `PlanDates` once |
| `assign-buddy-assigned` | `completed` | `AssignBuddy` sends `assigned` back to `WaitForDayOne` once |
| `meet-new-hire-not-met` | `completed` | `MeetNewHire` sends `notMet` back to `MeetNewHire` twice, the second round with the same answers |
| `survey-not-answered` | `completed` | `Survey` sends `notAnswered` back to `Survey` twice, the second round with the same answers |
| `follow-up-not-held` | `completed` | `FollowUp` sends `notHeld` back to `FollowUp` twice, the second round with the same answers |
| `fill-request-cancelled` | `cancelled` | `FillRequest` is cancelled: `cancelled` |
| `prepare-teams-cancelled` | `cancelled` | `PrepareTeams` is cancelled: `cancelled` (speculative) |
| `wait-to-send-cancelled` | `cancelled` | `WaitToSend` is cancelled: `cancelled` |
| `return-request-cancelled` | `cancelled` | `ReturnRequest` sends `cancelled`, declined |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled`, declined |
| `head-decides-cancelled` | `cancelled` | `HeadDecides` sends `cancelled` |
| `head-decides-cancelled-2` | `cancelled` | `HeadDecides` sends `cancelled`, declined |
| `tell-new-date-cancelled` | `cancelled` | `TellNewDate` sends `cancelled`, declined |
| `write-email-cancelled` | `cancelled` | `WriteEmail` sends `cancelled`, declined |
| `review-email-cancelled` | `cancelled` | `ReviewEmail` sends `cancelled`, declined |
| `tell-manager-cancelled` | `cancelled` | `TellManager` sends `cancelled`, declined |
| `send-email-cancelled` | `cancelled` | `SendEmail` sends `cancelled`, declined |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled`, declined |
| `check-request-incomplete-arm-4` | `completed` | `CheckRequest` sends `incomplete` by the arm 4 of its condition: `vars.startDate == ""` |
| `change-rounds-twice` | `cancelled` | loop `changeRounds` taken twice, then left before its bound |
| `team-preparation-order-laptop-it-not-ready-twice` | `completed` | one TeamPreparation: `OrderLaptop` sends `itNotReady` back to `OrderLaptop` twice, on the route of `completed` |
| `team-preparation-choose-laptop-switched-twice` | `completed` | one TeamPreparation: `ChooseLaptop` sends `switched` back to `OrderLaptop` twice, on the route of `completed` |
| `team-preparation-choose-laptop-not-chosen-twice` | `completed` | one TeamPreparation: `ChooseLaptop` sends `notChosen` back to `ChooseLaptop` twice, on the route of `completed` |
| `team-preparation-prepare-desk-desk-not-ready-twice` | `completed` | one TeamPreparation: `PrepareDesk` sends `deskNotReady` back to `PrepareDesk` twice, on the route of `completed` |
| `team-preparation-attach-contract-contract-given-twice` | `completed` | one TeamPreparation: `AttachContract` sends `contractGiven` back to `RegisterContract` twice, on the route of `completed` |
| `team-preparation-attach-contract-contract-not-given-twice` | `completed` | one TeamPreparation: `AttachContract` sends `contractNotGiven` back to `AttachContract` twice, on the route of `completed` |
| `team-preparation-register-contract-not-registered-twice` | `completed` | one TeamPreparation: `RegisterContract` sends `notRegistered` back to `RegisterContract` twice, on the route of `completed` |
| `team-preparation-order-laptop-unconfirmed-late-elsewhere` | `completed` | one TeamPreparation: `OrderLaptop`'s deadline passes, on the route of `tell-new-date-date-told` |
| `team-preparation-choose-laptop-waiting` | `completed` | one TeamPreparation: `ChooseLaptop` sends `waiting`, on the route of `completed` |
| `team-preparation-choose-laptop-unconfirmed-late-elsewhere` | `completed` | one TeamPreparation: `ChooseLaptop`'s deadline passes, on the route of `tell-new-date-date-told` |
| `team-preparation-prepare-desk-facilities-cannot-elsewhere` | `completed` | one TeamPreparation: `PrepareDesk` sends `facilitiesCannot`, on the route of `tell-new-date-date-told` |
| `team-preparation-prepare-desk-unconfirmed-late-elsewhere` | `completed` | one TeamPreparation: `PrepareDesk`'s deadline passes, on the route of `tell-new-date-date-told` |
| `team-preparation-attach-contract-unconfirmed-late-elsewhere` | `completed` | one TeamPreparation: `AttachContract`'s deadline passes, on the route of `tell-new-date-date-told` |
| `team-preparation-register-contract-unconfirmed-late-elsewhere` | `completed` | one TeamPreparation: `RegisterContract`'s deadline passes, on the route of `tell-new-date-date-told` |
| `fill-request-requested-sets-2-incomplete` | `cancelled` | `FillRequest` sets `hireName` where not `has(answer.hireName)`, `hireRole` where not `has(answer.hireRole)`, `hireTeam` where not `has(answer.hireTeam)`, `startDate` where not `has(answer.startDate)` and 2 more; there `CheckRequest` sends `incomplete` |
| `complete-request-resubmitted-sets-incomplete` | `cancelled` | `CompleteRequest` sets `hireName` where not `has(answer.hireName) && trim(answer.hireName) != ""`, `hireRole` where not `has(answer.hireRole) && trim(answer.hireRole) != ""`, `hireTeam` where not `has(answer.hireTeam) && trim(answer.hireTeam) != ""`, `startDate` where not `has(answer.startDate) && trim(answer.startDate) != ""` and 2 more; there `CheckRequest` sends `incomplete` |
| `wait-to-send-cancelled-asked-again` | `cancelled` | `WaitToSend` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `WriteEmail`, `WaitToSend` (speculative) |
| `fill-request-cancelled-asked-again` | `cancelled` | `FillRequest` is cancelled: `cancelled`; asked again first (a needed answer left blank, a cancel declined): `FillRequest` (speculative) |
| `complete-request-cancelled-asked-again` | `cancelled` | `CompleteRequest` sends `cancelled`, declined; asked again first (a needed answer left blank, a cancel declined): `ReturnRequest` (speculative) |

Notes:
- no writer of hireName before it is read
- no writer of hireRole before it is read
- no writer of hireTeam before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- path check-request-incomplete-arm-1 dropped: not realizable by the generated data (FillRequest sends reask, not requested)
- path check-request-incomplete-arm-2 dropped: not realizable by the generated data (FillRequest sends reask, not requested)
- path check-request-incomplete-arm-3 dropped: not realizable by the generated data (FillRequest sends reask, not requested)
- path tell-new-date-date-told-none dropped: not realizable by the generated data (HeadDecides sends reask, not moved)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `withdrawn-by` | Who records that the offer is withdrawn, which cancels the onboarding? | People Ops. This is practice, not text: People Operations owns the process, so a withdrawal is recorded with them, whoever made the decision. | fact | Onboarding.cancel: role people-ops, until MeetNewHire |
| `first-week-refusal` | What happens when, from day one on, the buddy does not meet the new hire, the new hire does not answer the survey, or the follow-up is not held? | The step is asked again until it is done. The text allows cancellation only when the offer is withdrawn "before day one", and says "the onboarding is complete when the survey is in and, if needed, the follow-up is held". Chasing a buddy meeting that has not happened is common practice. | fact | MeetNewHire, Survey and FollowUp: turned down, each is asked again (notMet, notAnswered, notHeld) |
| `moved-date-teams` | When the Head of People moves the start date, do the teams that had already confirmed confirm again? | No, only the teams that had not confirmed. The text says "the process continues with the new date", not that it restarts, and a laptop, accounts, desk, badge and registered contract already confirmed normally stay valid. The teams and the manager should still be told the new date. | assume | PrepareTeams.spawn.skipIf spares the confirmed teams; TellNewDate has People Ops tell the manager and the teams |
| `team-refuses` | When a team says before the deadline that it cannot confirm, is the Head of People asked at once? | No, only at five working days before the start date. That is the one escalation trigger the text gives, and until then there is still time to fix the problem. | assume | TeamPreparation: a form turned down is asked again until its deadline at confirmBy; a team that says it cannot confirm goes to WaitForDeadline, so the escalation comes only at confirmBy |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- IT tries again after one day, not on the next working day: A wait takes a duration or a time computed earlier, and no expression reads the current day; on a Friday the retry comes on Saturday and waits for IT. (source: "IT tries again the next working day")
- Working days are Monday to Friday; public holidays count as working days: The source names no holiday calendar. (source: "five working days before the start date")
- The buddy, the manager and the new hire are addressed as roles, not as the persons the request names: The model can only address roles; the form's message names the person. (source: "named by the manager in the request")

## Assumptions and ambiguities

- The signed contract is the parameter contractFile, empty when not attached: The source lists it apart from the request's fields. (source: "Payroll needs the signed contract file; if it is not attached")
- The escalation is put together and handed to the Head of People by the run on People Ops' behalf: The source leaves People Ops nothing to decide there. (source: "People Ops escalates to the Head of People")
- A moved start date must be later than the current one: The date is moved because a team is late. (source: "moves the start date")
- The email goes out at once when it is ready later than three working days before the start date: It is still needed before day one. (source: "The welcome email goes out three working days before the start date")
- The manager is told that the email goes out as it stands when the rounds are spent, before it is sent: The sending may be days later. (source: "sends it as it stands and tells the manager")
- A buddy is assigned as soon as the email is out, before day one: The buddy has to be known on day one. (source: "People Ops assigns one from the team")
- Days start at midnight UTC, and the week ends on the Friday on or after the start date: The source gives no time zone and no hour. (source: "At the end of the week")
- People Ops tells the manager and the teams the moved date: The owner wants them told and names nobody; People Ops owns the process. (source: "the process continues with the new date")
- A team that says nothing can make it ready by the deadline is not asked again before the escalation; one that only turns the form down is: The owner wants no escalation before the deadline, with time left to fix the problem; a team with a chance to fix it leaves the form open or turns it down. (source: "If any of the three teams has not confirmed five working days before the start date")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2663 lines of JSON; 2 process(es), 32 leaves (0 agent), 40 states with composites;
- library: 51 generated files, 14745 lines; 43 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring-manager
  actor role_people_ops as people-ops
  participant Shared as Run's shared data
  participant TeamPreparation as TeamPreparation
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head-of-people
  actor role_buddy as buddy
  actor role_new_hire as new-hire
  Note over Onboarding: Request
  Onboarding->>role_hiring_manager: FillRequest: asks fillRequest
  role_hiring_manager-->>Onboarding: answers fillRequest
  Onboarding->>role_people_ops: FillRequest: asks withdrawFillRequest
  role_people_ops-->>Onboarding: answers withdrawFillRequest
  Onboarding->>role_people_ops: ReturnRequest: asks returnRequest
  role_people_ops-->>Onboarding: answers returnRequest
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: CompleteRequest —resubmitted→ CheckRequest
  Note over Onboarding: Preparation
  Onboarding->>role_people_ops: PrepareTeams: asks withdrawPrepareTeams
  role_people_ops-->>Onboarding: answers withdrawPrepareTeams
  Shared-->>Onboarding: PrepareTeams reads teams/*.md
  loop each item of ["it", "facilities", "payroll"]
    Onboarding->>+TeamPreparation: PrepareTeams spawns TeamPreparation (team, hireName, hireRole, hireTeam, startDate, laptopChoice, contractFile, confirmBy)
      Note over TeamPreparation: Laptop
      TeamPreparation->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamPreparation: answers orderLaptop
      TeamPreparation->>role_hiring_manager: ChooseLaptop: asks chooseLaptop
      role_hiring_manager-->>TeamPreparation: answers chooseLaptop
      Note over TeamPreparation: again: ChooseLaptop —switched→ OrderLaptop
      Note over TeamPreparation: again: WaitForStock —retryDue→ OrderLaptop
      TeamPreparation->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamPreparation: answers prepareDesk
      Note over TeamPreparation: Contract
      TeamPreparation->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamPreparation: answers registerContract
      TeamPreparation->>role_people_ops: AttachContract: asks attachContract
      role_people_ops-->>TeamPreparation: answers attachContract
      Note over TeamPreparation: again: AttachContract —contractGiven→ RegisterContract
      TeamPreparation->>Shared: Confirm writes teams/*.md
      Note over TeamPreparation: again: PrepareDesk —deskReady→ Confirm
      Note over TeamPreparation: again: PrepareDesk —facilitiesCannot→ WaitForDeadline
      Note over TeamPreparation: again: Contract —registered→ Confirm
      Note over TeamPreparation: again: Contract —payrollCannot→ WaitForDeadline
    TeamPreparation-->>-Onboarding: unconfirmed | confirmed (PrepareTeams joins)
  end
  Shared-->>Onboarding: Escalate reads teams/facilities.md
  Shared-->>Onboarding: Escalate reads teams/it.md
  Shared-->>Onboarding: Escalate reads teams/payroll.md
  Onboarding->>role_head_of_people: HeadDecides: asks headDecides
  role_head_of_people-->>Onboarding: answers headDecides
  Onboarding->>role_people_ops: HeadDecides: asks withdrawHeadDecides
  role_people_ops-->>Onboarding: answers withdrawHeadDecides
  Onboarding->>role_people_ops: TellNewDate: asks tellNewDate
  role_people_ops-->>Onboarding: answers tellNewDate
  Note over Onboarding: again: TellNewDate —dateTold→ PlanDates
  Note over Onboarding: WelcomeEmail
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Shared-->>Onboarding: ComposeEmail reads teams/facilities.md
  Onboarding->>role_hiring_manager: ReviewEmail: asks reviewEmail
  role_hiring_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Note over Onboarding: again: ReviewEmail —changesAsked→ WriteEmail
  Onboarding->>role_people_ops: WaitToSend: asks withdrawWaitToSend
  role_people_ops-->>Onboarding: answers withdrawWaitToSend
  Onboarding->>role_people_ops: TellManager: asks tellManager
  role_people_ops-->>Onboarding: answers tellManager
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: WaitForDayOne: asks withdrawWaitForDayOne
  role_people_ops-->>Onboarding: answers withdrawWaitForDayOne
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_buddy: MeetNewHire: asks meetNewHire
  role_buddy-->>Onboarding: answers meetNewHire
  Note over Onboarding: Feedback
  Onboarding->>role_new_hire: Survey: asks survey
  role_new_hire-->>Onboarding: answers survey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: TellManager —told→ WaitToSend
  Note over Onboarding: again: AssignBuddy —assigned→ WaitForDayOne
```

