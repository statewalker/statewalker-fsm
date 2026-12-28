# RESULT

**Unverified**: 2 process(es) compiled by the Formalize3 compiler from `model.json` (2921 lines) into 53 files (17854 lines). 41 generated path(s) pass; 2 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, TeamPart
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 73 pairs, 35 covering routes; TeamPart 33 pairs, 16 covering routes; 28 ms)
RULE  NO CASE     Onboarding/ConfirmedSoFar: someConfirmed: no case makes its rule hold (when "confirmations/it.txt" in shared || "confirmations/facilities.txt" in shared || "confirmations/payroll.txt" in shared); nor with the data its witness route leaves (Onboarding/ConfirmedSoFar: the simulated data takes cancelled, not someConfirmed (the route's earlier inputs decide it))
cases: 1 finding(s) (37 table leaves, 18659 cases, 33 from cases.json; 1 events produced only with route data; 2728 ms)
  unreached Onboarding/ConfirmedSoFar: rule 1 (someConfirmed) never holds in 3 cases
  paths-needed: 36 crossings, 33 covered, 3 no path checks; keep 2 of 38 paths: cancelled, team-part-attach-contract-team-declined-elsewhere
  NEEDED      Onboarding: parameter laptop of TeamPart (Prepare → TeamPart/Owner): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamPart (Prepare → TeamPart/Owner): no path checks it where it is used
  NEEDED      TeamPart: var retryAt (OrderLaptop → WaitForStock): no path checks it where it is used
  branches: 13 decision branches, 13 taken by a path
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
(the paths, run all the same with CHECK_LAYERS=0:)
PASS       answer-survey-not-done (complete)
PASS       assign-buddy-not-done (complete)
PASS       cancelled (cancelled)
PASS       check-request-incomplete-arm-1 (complete)
PASS       check-request-incomplete-arm-2 (complete)
PASS       check-request-incomplete-arm-3 (complete)
PASS       check-request-incomplete-arm-5 (complete)
PASS       complete-request-not-done (complete)
REFUSED    complete-request-submitted-sets-2-incomplete (refused: gone: surface deleted: an answer breaks the form's schema)
PASS       complete-request-submitted-sets (complete)
PASS       complete (complete)
PASS       email-rounds-bound (complete)
REFUSED    email-rounds-twice-some-confirmed (refused: gone: surface deleted: an answer breaks the form's schema)
PASS       escalate-head-cancelled-none (cancelled)
PASS       escalate-head-cancelled-some-confirmed (cancelled)
PASS       escalate-moved-once (complete)
PASS       escalate-not-done (complete)
PASS       fill-request-not-done (complete)
PASS       fill-request-submitted-sets-2-incomplete (cancelled)
PASS       follow-up-not-done (complete)
PASS       meet-buddy-not-done (complete)
PASS       prepare-cancel-asked (cancelled)
PASS       return-request-cancel-asked (cancelled)
PASS       return-request-not-done (complete)
PASS       send-email-not-done (complete)
PASS       team-part-attach-contract-attached-twice (complete)
PASS       team-part-attach-contract-team-declined-elsewhere (complete)
PASS       team-part-pick-laptop-other-picked-twice (complete)
PASS       team-part-pick-laptop-team-declined-elsewhere (complete)
PASS       team-part-pick-laptop-wait-picked (complete)
PASS       team-part-prepare-desk-team-declined-elsewhere (complete)
PASS       team-part-register-contract-team-declined-elsewhere (complete)
PASS       tell-manager-not-done (complete)
PASS       wait-email-day-cancel-asked-some-confirmed (cancelled)
PASS       write-email-not-done (complete)
PASS       write-email-written-sets-2 (complete)
(the paths a deadline ends, the timers shortened:)
PASS       review-email-late-review-time-up-pick-laptop-sent-as-it-stood-some-confirmed (cancelled)
PASS       review-email-late-review-time-up-sent-as-it-stood-some-confirmed (cancelled)
PASS       team-part-attach-contract-time-up-late-elsewhere (complete)
PASS       team-part-order-laptop-deadline-passed-late-elsewhere (complete)
PASS       team-part-pick-laptop-deadline-passed-late-elsewhere (complete)
PASS       team-part-prepare-desk-deadline-passed-late-elsewhere (complete)
PASS       team-part-register-contract-deadline-passed-late-elsewhere (complete)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `team-part-order-laptop-deadline-passed-late-elsewhere`, `team-part-pick-laptop-deadline-passed-late-elsewhere`, `team-part-prepare-desk-deadline-passed-late-elsewhere`, `team-part-register-contract-deadline-passed-late-elsewhere`, `team-part-attach-contract-time-up-late-elsewhere`, `review-email-late-review-time-up-sent-as-it-stood-some-confirmed`, `review-email-late-review-time-up-pick-laptop-sent-as-it-stood-some-confirmed`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Onboarding/ReadRating: wellRated → the end complete: sent as complete
EVENT   Onboarding/FollowUp: held → the end complete: sent as complete
EVENT   Onboarding/ConfirmedSoFar: noneConfirmed → the end cancelled: sent as cancelled
EVENT   Onboarding/TellTeams: teamsTold → the end cancelled: sent as cancelled
EVENT   TeamPart/ShareConfirmation: confirmationShared → the end confirmed: sent as confirmed
EVENT   TeamPart/ShareOpen: openShared → the end notConfirmed: sent as notConfirmed
```

## Findings

- untested `rule-no-case:Onboarding/ConfirmedSoFar`: someConfirmed: no case makes its rule hold (when "confirmations/it.txt" in shared || "confirmations/facilities.txt" in shared || "confirmations/payroll.txt" in shared); nor with the data its witness route leaves (Onboarding/ConfirmedSoFar: the simulated data takes cancelled, not someConfirmed (the route's earlier inputs decide it))
- unchecked `needed:Onboarding`: parameter laptop of TeamPart (Prepare → TeamPart/Owner): no path checks it where it is used
- unchecked `needed:Onboarding`: parameter contractFile of TeamPart (Prepare → TeamPart/Owner): no path checks it where it is used
- unchecked `needed:TeamPart`: var retryAt (OrderLaptop → WaitForStock): no path checks it where it is used
- contested `path:complete-request-submitted-sets-2-incomplete`: refused: gone: surface deleted: an answer breaks the form's schema (this path: `CompleteRequest` sets `startDate` where not `has(answer.startDate)`, `laptop` where not `has(answer.laptop)`; there `CheckRequest` sends `incomplete`) The writer's reason: Every form answer of this path fits its form: startDate and laptop are optional in CompleteRequest and simply left out, which keeps what the request says. What the refused paths share is that the cancel is given on a step entered again, after its earlier visit's cancel form was closed, so the refusal looks like the answer reaching that closed form (inferred from the path, not reproduced by a run). The source allows the cancel at any point before day one, so it must stay offered on a step entered again.
- contested `path:email-rounds-twice-some-confirmed`: refused: gone: surface deleted: an answer breaks the form's schema (this path: loop `emailRounds` taken twice, then left before its bound; there `ConfirmedSoFar` sends `someConfirmed`) The writer's reason: Every form answer of this path fits its form: both rounds of WriteEmail and ReviewEmail give every required field, and the cancel form takes an empty answer. What the refused paths share is that the cancel is given on a step entered again, after its earlier visit's cancel form was closed, so the refusal looks like the answer reaching that closed form (inferred from the path, not reproduced by a run). The source allows the cancel at any point before day one, so it must stay offered on a step entered again.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `email-rounds-bound` | `complete` | loop `emailRounds` taken 2 time(s), then `roundsSpent` |
| `fill-request-not-done` | `complete` | `FillRequest` sends `notDone` back to `FillRequest` twice, the second round with the same answers |
| `return-request-not-done` | `complete` | `ReturnRequest` sends `notDone` back to `ReturnRequest` twice, the second round with the same answers |
| `complete-request-not-done` | `complete` | `CompleteRequest` sends `notDone` back to `CompleteRequest` twice, the second round with the same answers |
| `escalate-moved-once` | `complete` | `Escalate` sends `moved` back to `Prepare` once |
| `escalate-not-done` | `complete` | `Escalate` sends `notDone` back to `Escalate` twice, the second round with the same answers |
| `write-email-not-done` | `complete` | `WriteEmail` sends `notDone` back to `WriteEmail` twice, the second round with the same answers |
| `send-email-not-done` | `complete` | `SendEmail` sends `notDone` back to `SendEmail` twice, the second round with the same answers |
| `tell-manager-not-done` | `complete` | `TellManager` sends `notDone` back to `TellManager` twice, the second round with the same answers |
| `assign-buddy-not-done` | `complete` | `AssignBuddy` sends `notDone` back to `AssignBuddy` twice, the second round with the same answers |
| `meet-buddy-not-done` | `complete` | `MeetBuddy` sends `notDone` back to `MeetBuddy` twice, the second round with the same answers |
| `answer-survey-not-done` | `complete` | `AnswerSurvey` sends `notDone` back to `AnswerSurvey` twice, the second round with the same answers |
| `follow-up-not-done` | `complete` | `FollowUp` sends `notDone` back to `FollowUp` twice, the second round with the same answers |
| `return-request-cancel-asked` | `cancelled` | `ReturnRequest` is cancelled: `cancelAsked` |
| `prepare-cancel-asked` | `cancelled` | `Prepare` is cancelled: `cancelAsked` (speculative) |
| `check-request-incomplete-arm-1` | `complete` | `CheckRequest` sends `incomplete` by the arm 1 of its condition: `vars.newHire == ""` |
| `check-request-incomplete-arm-2` | `complete` | `CheckRequest` sends `incomplete` by the arm 2 of its condition: `vars.jobRole == ""` |
| `check-request-incomplete-arm-3` | `complete` | `CheckRequest` sends `incomplete` by the arm 3 of its condition: `vars.team == ""` |
| `check-request-incomplete-arm-5` | `complete` | `CheckRequest` sends `incomplete` by the arm 5 of its condition: `vars.laptop == ""` |
| `complete-request-submitted-sets` | `complete` | `CompleteRequest` sets `newHire` where not `has(answer.newHire) && trim(answer.newHire) != ""`, `jobRole` where not `has(answer.jobRole) && trim(answer.jobRole) != ""`, `team` where not `has(answer.team) && trim(answer.team) != ""`, `startDate` where `has(answer.startDate)` and 3 more |
| `write-email-written-sets-2` | `complete` | `WriteEmail` sets `emailNote` where not `has(answer.emailNote)` |
| `team-part-pick-laptop-other-picked-twice` | `complete` | one TeamPart: `PickLaptop` sends `otherPicked` back to `OrderLaptop` twice, on the route of `complete` |
| `team-part-attach-contract-attached-twice` | `complete` | one TeamPart: `AttachContract` sends `attached` back to `RegisterContract` twice, on the route of `complete` |
| `team-part-order-laptop-deadline-passed-late-elsewhere` | `complete` | one TeamPart: `OrderLaptop`'s deadline passes, on the route of `escalate-moved` |
| `team-part-pick-laptop-wait-picked` | `complete` | one TeamPart: `PickLaptop` sends `waitPicked`, on the route of `complete` |
| `team-part-pick-laptop-team-declined-elsewhere` | `complete` | one TeamPart: `PickLaptop` sends `teamDeclined`, on the route of `escalate-moved` |
| `team-part-pick-laptop-deadline-passed-late-elsewhere` | `complete` | one TeamPart: `PickLaptop`'s deadline passes, on the route of `escalate-moved` |
| `team-part-prepare-desk-team-declined-elsewhere` | `complete` | one TeamPart: `PrepareDesk` sends `teamDeclined`, on the route of `escalate-moved` |
| `team-part-prepare-desk-deadline-passed-late-elsewhere` | `complete` | one TeamPart: `PrepareDesk`'s deadline passes, on the route of `escalate-moved` |
| `team-part-register-contract-team-declined-elsewhere` | `complete` | one TeamPart: `RegisterContract` sends `teamDeclined`, on the route of `escalate-moved` |
| `team-part-register-contract-deadline-passed-late-elsewhere` | `complete` | one TeamPart: `RegisterContract`'s deadline passes, on the route of `escalate-moved` |
| `team-part-attach-contract-team-declined-elsewhere` | `complete` | one TeamPart: `AttachContract` sends `teamDeclined`, on the route of `escalate-moved` |
| `team-part-attach-contract-time-up-late-elsewhere` | `complete` | one TeamPart: `AttachContract`'s deadline passes, on the route of `escalate-moved` |
| `escalate-head-cancelled-none` | `cancelled` | `Escalate` sends `headCancelled` back to `ConfirmedSoFar` once, with no child reaching the join |
| `escalate-head-cancelled-some-confirmed` | `cancelled` | `Escalate` sends `headCancelled` back to `ConfirmedSoFar` once; there `ConfirmedSoFar` sends `someConfirmed` |
| `wait-email-day-cancel-asked-some-confirmed` | `cancelled` | `WaitEmailDay` is cancelled: `cancelAsked`; there `ConfirmedSoFar` sends `someConfirmed` |
| `fill-request-submitted-sets-2-incomplete` | `cancelled` | `FillRequest` sets `newHire` where not `has(answer.newHire)`, `jobRole` where not `has(answer.jobRole)`, `team` where not `has(answer.team)`, `startDate` where not `has(answer.startDate)` and 3 more; there `CheckRequest` sends `incomplete` |
| `complete-request-submitted-sets-2-incomplete` | `cancelled` | `CompleteRequest` sets `startDate` where not `has(answer.startDate)`, `laptop` where not `has(answer.laptop)`; there `CheckRequest` sends `incomplete` |
| `email-rounds-twice-some-confirmed` | `cancelled` | loop `emailRounds` taken twice, then left before its bound; there `ConfirmedSoFar` sends `someConfirmed` |
| `review-email-late-review-time-up-sent-as-it-stood-some-confirmed` | `cancelled` | `ReviewEmailLate` sends `reviewTimeUp` back to `WaitEmailDay` once; there `EmailApproved` sends `sentAsItStood`; there `ConfirmedSoFar` sends `someConfirmed` |
| `review-email-late-review-time-up-pick-laptop-sent-as-it-stood-some-confirmed` | `cancelled` | `ReviewEmailLate` sends `reviewTimeUp` back to `WaitEmailDay` once; a child sends `otherPicked` at `PickLaptop`; there `EmailApproved` sends `sentAsItStood`; there `ConfirmedSoFar` sends `someConfirmed` |
| `email-rounds-twice-some-confirmed-asked-again` | `cancelled` | loop `emailRounds` taken twice, then left before its bound; there `ConfirmedSoFar` sends `someConfirmed`; asked again first (a needed answer left blank): `WriteEmail`, `ReviewEmail` (speculative) |
| `complete-request-submitted-sets-2-incomplete-asked-again` | `cancelled` | `CompleteRequest` sets `startDate` where not `has(answer.startDate)`, `laptop` where not `has(answer.laptop)`; there `CheckRequest` sends `incomplete`; asked again first (a needed answer left blank): `ReturnRequest` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
email-rounds-twice-some-confirmed-asked-again: REFUSED    email-rounds-twice-some-confirmed-asked-again (refused: gone: surface deleted: an answer breaks the form's schema)
complete-request-submitted-sets-2-incomplete-asked-again: REFUSED    complete-request-submitted-sets-2-incomplete-asked-again (refused: gone: surface deleted: an answer breaks the form's schema)
```

Notes:
- no writer of newHire before it is read
- no writer of jobRole before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of emailVerdict before it is read
- path tell-teams-not-done dropped: not realizable by the generated data (ConfirmedSoFar sends cancelled, not someConfirmed)
- path tell-teams-not-done-once dropped: not realizable by the generated data (ConfirmedSoFar sends cancelled, not someConfirmed)
- path review-email-late-review-time-up dropped: not realizable by the generated data (EmailApproved sends sentAsItStood, not sentApproved)
- path escalate-moved-none dropped: not realizable by the generated data (Escalate sends reask, not moved)
- path review-email-late-review-time-up-pick-laptop dropped: not realizable by the generated data (EmailApproved sends sentAsItStood, not sentApproved)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `withdrawn-by` | Who tells the process that the offer is withdrawn? | People Ops. The text does not say; in practice People Ops owns the offer paperwork and this process, so they record a withdrawal, whoever decided it. | fact | Onboarding.cancel, role people ops |
| `cancel-undo` | When the onboarding is cancelled after a team has confirmed or the email went out, must anyone be told or anything undone (laptop, accounts, badge, contract)? | People Ops tells the teams that confirmed, then it ends cancelled. The text is silent, but this is standard practice: accounts must be disabled and the laptop, badge, desk and contract registration released. A notice is enough; no tracked undo steps are needed. | fact | Onboarding.cancel and Escalate lead to ConfirmedSoFar, then TellTeams where a team has confirmed, then the end cancelled |
| `moved-date` | When the Head of People moves the start date, must the teams that have already confirmed confirm again? | No, only the teams still open go on. The text says "the process continues with the new date", not that it restarts; what is already confirmed carries over, and the new date applies to the deadlines and the welcome email. | assume | Prepare.spawn.skipIf spares the teams that confirmed; escalateAt, emailAt, dayOneAt and weekEndAt follow from the new startDay |
| `team-declines` | What happens when a team, or someone it asks (the manager on the laptop, People Ops on the contract), says before the deadline that they will not do it? | It is escalated to the Head of People like a missing confirmation, without waiting for the deadline. A refusal means the confirmation will not come, and escalating early leaves more time to move the date or cancel. | assume | TeamPart: teamDeclined leads to ShareOpen and the end notConfirmed, which Prepare sends to Escalate |
| `step-not-done` | What happens when someone does not do a step the source gives no other way for (the request, the email, the buddy's meeting, the survey, the follow-up)? | They are asked again until it is done. The process is meant to carry every new hire through ("the onboarding is complete when the survey is in and, if needed, the follow-up is held"), and People Ops would normally chase an open step rather than close the onboarding as not completed. The text's own deadlines and fallbacks, such as escalation or assigning a buddy, still apply. | assume | Every declined form of Onboarding but ReviewEmail opens again (notDone leads back to its own step); the end notCompleted is gone |
| `email-not-reviewed` | What happens when the manager does not review the welcome email? | It goes out as it stands and the manager is told. The email has a fixed send date ("three working days before the start date"), and the text already sends it as it stands when review rounds run out ("after that People Ops sends it as it stands and tells the manager"). | assume | ReviewEmail: notReviewed (a decline) and reviewTimeUp (no answer by emailAt) lead by WaitEmailDay to SendEmail, and EmailApproved then leads to TellManager |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The forms of the buddy, the new hire and the manager go to a role, not to the one person named: The model can only address roles; the message names the person. (source: "the buddy (named by the manager in the request)")
- Working days are Monday to Friday; public holidays are not left out: The source gives no holiday calendar the dates could be computed from. (source: "three working days before the start date")
- IT gives the next working day itself when it reports the laptop out of stock: The rules cannot read today's date, so the day cannot be computed from it. (source: "IT tries again the next working day")
- The path answers the cancel offered beside ReturnRequest on its second visit and is refused with "surface deleted"; the model is kept as it is: Every form answer of this path fits its form: startDate and laptop are optional in CompleteRequest and simply left out, which keeps what the request says. What the refused paths share is that the cancel is given on a step entered again, after its earlier visit's cancel form was closed, so the refusal looks like the answer reaching that closed form (inferred from the path, not reproduced by a run). The source allows the cancel at any point before day one, so it must stay offered on a step entered again. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- The path answers the cancel offered beside WriteEmail on its third visit and is refused with "surface deleted"; the model is kept as it is: Every form answer of this path fits its form: both rounds of WriteEmail and ReviewEmail give every required field, and the cancel form takes an empty answer. What the refused paths share is that the cancel is given on a step entered again, after its earlier visit's cancel form was closed, so the refusal looks like the answer reaching that closed form (inferred from the path, not reproduced by a run). The source allows the cancel at any point before day one, so it must stay offered on a step entered again. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")

## Assumptions and ambiguities

- The escalation reaches the Head of People by itself when a team is late, on behalf of People Ops: The source leaves People Ops no choice in it, so no one has to press a button. (source: "People Ops escalates to the Head of People")
- A moved start date is later than the one it replaces: The date is moved because a team is late. (source: "moves the start date")
- Times of day: 09:00 UTC for the deadline, the email, day one and IT's next try; 15:00 UTC on the Friday of the first week for the survey: The source gives days only. (source: "At the end of the week")
- The manager may attach the signed contract file to the request: The source says it may not be attached, but not to what. (source: "if it is not attached")
- A missing buddy is assigned before day one: The buddy meets the new hire on day one, so must be known by then. (source: "If no buddy was named, People Ops assigns one from the team")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2921 lines of JSON; 2 process(es), 37 leaves (0 agent), 46 states with composites;
- library: 53 generated files, 17854 lines; 45 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor role_hiring_manager as hiring manager
  actor role_people_ops as people ops
  participant Shared as Run's shared data
  participant TeamPart as TeamPart
  actor role_it as it
  actor role_facilities as facilities
  actor role_payroll as payroll
  actor role_head_of_people as head of people
  actor role_buddy as buddy
  actor role_new_hire as new hire
  Note over Onboarding: Request
  Onboarding->>role_hiring_manager: FillRequest: asks fillRequest
  role_hiring_manager-->>Onboarding: answers fillRequest
  Onboarding->>role_people_ops: FillRequest: asks withdrawFillRequest
  role_people_ops-->>Onboarding: answers withdrawFillRequest
  Onboarding->>role_people_ops: ReturnRequest: asks returnRequest
  role_people_ops-->>Onboarding: answers returnRequest
  Onboarding->>role_people_ops: ReturnRequest: asks withdrawReturnRequest
  role_people_ops-->>Onboarding: answers withdrawReturnRequest
  Onboarding->>role_hiring_manager: CompleteRequest: asks completeRequest
  role_hiring_manager-->>Onboarding: answers completeRequest
  Onboarding->>role_people_ops: CompleteRequest: asks withdrawCompleteRequest
  role_people_ops-->>Onboarding: answers withdrawCompleteRequest
  Note over Onboarding: again: CompleteRequest —submitted→ CheckRequest
  Shared-->>Onboarding: ConfirmedSoFar reads confirmations/facilities.txt
  Shared-->>Onboarding: ConfirmedSoFar reads confirmations/it.txt
  Shared-->>Onboarding: ConfirmedSoFar reads confirmations/payroll.txt
  Note over Onboarding: Preparation
  Onboarding->>role_people_ops: Prepare: asks withdrawPrepare
  role_people_ops-->>Onboarding: answers withdrawPrepare
  Shared-->>Onboarding: Prepare reads confirmations/*.txt
  Shared-->>Onboarding: Prepare reads confirmations/facilities.txt
  Shared-->>Onboarding: Prepare reads confirmations/it.txt
  Shared-->>Onboarding: Prepare reads confirmations/payroll.txt
  Shared-->>Onboarding: Prepare reads contract/payroll.txt
  Shared-->>Onboarding: Prepare reads laptop/it.txt
  loop each item of constants.teams
    Onboarding->>+TeamPart: Prepare spawns TeamPart (owner, newHire, jobRole, team, startDate, laptop, contractFile, escalateAt)
      Note over TeamPart: Laptop
      TeamPart->>role_it: OrderLaptop: asks orderLaptop
      role_it-->>TeamPart: answers orderLaptop
      TeamPart->>role_hiring_manager: PickLaptop: asks pickLaptop
      role_hiring_manager-->>TeamPart: answers pickLaptop
      Note over TeamPart: again: PickLaptop —otherPicked→ OrderLaptop
      Note over TeamPart: again: WaitForStock —retryDue→ OrderLaptop
      TeamPart->>role_facilities: PrepareDesk: asks prepareDesk
      role_facilities-->>TeamPart: answers prepareDesk
      Note over TeamPart: Contract
      TeamPart->>role_payroll: RegisterContract: asks registerContract
      role_payroll-->>TeamPart: answers registerContract
      TeamPart->>role_people_ops: AttachContract: asks attachContract
      role_people_ops-->>TeamPart: answers attachContract
      Note over TeamPart: again: AttachContract —attached→ RegisterContract
      TeamPart->>Shared: ShareConfirmation writes confirmations/*.txt
      TeamPart->>Shared: ShareConfirmation writes laptop/*.txt
      TeamPart->>Shared: ShareConfirmation writes contract/*.txt
      TeamPart->>Shared: ShareOpen writes laptop/*.txt
      TeamPart->>Shared: ShareOpen writes contract/*.txt
      Note over TeamPart: again: Laptop —timeUp→ ShareOpen
      Note over TeamPart: again: PrepareDesk —teamConfirmed→ ShareConfirmation
      Note over TeamPart: again: PrepareDesk —teamDeclined→ ShareOpen
      Note over TeamPart: again: Contract —teamConfirmed→ ShareConfirmation
      Note over TeamPart: again: Contract —teamDeclined→ ShareOpen
      Note over TeamPart: again: Contract —timeUp→ ShareOpen
      Note over TeamPart: again: PrepareDeskLate —timeUp→ ShareOpen
    TeamPart-->>-Onboarding: confirmed | notConfirmed (Prepare joins)
  end
  Onboarding->>role_head_of_people: Escalate: asks escalate
  role_head_of_people-->>Onboarding: answers escalate
  Onboarding->>role_people_ops: Escalate: asks withdrawEscalate
  role_people_ops-->>Onboarding: answers withdrawEscalate
  Note over Onboarding: again: Escalate —moved→ Prepare
  Onboarding->>role_people_ops: TellTeams: asks tellTeams
  role_people_ops-->>Onboarding: answers tellTeams
  Note over Onboarding: Email
  Onboarding->>role_people_ops: WriteEmail: asks writeEmail
  role_people_ops-->>Onboarding: answers writeEmail
  Onboarding->>role_people_ops: WriteEmail: asks withdrawWriteEmail
  role_people_ops-->>Onboarding: answers withdrawWriteEmail
  Onboarding->>role_hiring_manager: ReviewEmail: asks reviewEmail
  role_hiring_manager-->>Onboarding: answers reviewEmail
  Onboarding->>role_people_ops: ReviewEmail: asks withdrawReviewEmail
  role_people_ops-->>Onboarding: answers withdrawReviewEmail
  Note over Onboarding: again: ReviewEmail —changesAsked→ WriteEmail
  Onboarding->>role_people_ops: WaitEmailDay: asks withdrawWaitEmailDay
  role_people_ops-->>Onboarding: answers withdrawWaitEmailDay
  Onboarding->>role_people_ops: SendEmail: asks sendEmail
  role_people_ops-->>Onboarding: answers sendEmail
  Onboarding->>role_people_ops: SendEmail: asks withdrawSendEmail
  role_people_ops-->>Onboarding: answers withdrawSendEmail
  Onboarding->>role_people_ops: TellManager: asks tellManager
  role_people_ops-->>Onboarding: answers tellManager
  Onboarding->>role_people_ops: TellManager: asks withdrawTellManager
  role_people_ops-->>Onboarding: answers withdrawTellManager
  Note over Onboarding: Buddy
  Onboarding->>role_people_ops: AssignBuddy: asks assignBuddy
  role_people_ops-->>Onboarding: answers assignBuddy
  Onboarding->>role_people_ops: AssignBuddy: asks withdrawAssignBuddy
  role_people_ops-->>Onboarding: answers withdrawAssignBuddy
  Onboarding->>role_people_ops: WaitDayOne: asks withdrawWaitDayOne
  role_people_ops-->>Onboarding: answers withdrawWaitDayOne
  Onboarding->>role_buddy: MeetBuddy: asks meetBuddy
  role_buddy-->>Onboarding: answers meetBuddy
  Note over Onboarding: again: AssignBuddy —assigned→ WaitDayOne
  Note over Onboarding: Survey
  Onboarding->>role_new_hire: AnswerSurvey: asks answerSurvey
  role_new_hire-->>Onboarding: answers answerSurvey
  Onboarding->>role_people_ops: FollowUp: asks followUp
  role_people_ops-->>Onboarding: answers followUp
  Note over Onboarding: again: Preparation —cancelAsked→ ConfirmedSoFar
  Note over Onboarding: again: Preparation —headCancelled→ ConfirmedSoFar
  Note over Onboarding: again: Email —cancelAsked→ ConfirmedSoFar
  Note over Onboarding: again: Email —roundsSpent→ WaitEmailDay
  Note over Onboarding: again: Email —notReviewed→ WaitEmailDay
  Note over Onboarding: again: Email —reviewTimeUp→ WaitEmailDay
  Note over Onboarding: again: WaitEmailDay —cancelAsked→ ConfirmedSoFar
  Note over Onboarding: again: SendEmail —cancelAsked→ ConfirmedSoFar
  Note over Onboarding: again: TellManager —told→ Buddy
  Note over Onboarding: again: TellManager —cancelAsked→ ConfirmedSoFar
  Note over Onboarding: again: Buddy —cancelAsked→ ConfirmedSoFar
```

