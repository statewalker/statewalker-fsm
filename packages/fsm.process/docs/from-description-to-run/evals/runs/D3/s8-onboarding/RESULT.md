# RESULT

**Unverified**: 2 process(es) compiled by the D compiler from `model.json` (2180 lines) into 29 files (8912 lines). 19 generated path(s) pass; 3 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, Preparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 48 pairs, 18 covering routes; Preparation 30 pairs, 16 covering routes; 6 ms)
cases: ok (30 table leaves, 12679 cases, 40 from cases.json; 458 ms)
  paths-needed: 29 crossings, 18 covered, 11 no path checks; keep 3 of 21 paths: change-rounds-bound, check-rating-low-rating, escalate-cancelled
  NEEDED      Onboarding: parameter owner of Preparation (Prepare → Preparation/Route, Preparation/ConfirmLaptop, Preparation/ConfirmDesk, Preparation/ConfirmContract, Preparation/RecordWithdrawal): no path checks it where it is used
  NEEDED      Onboarding: parameter newHire of Preparation (Prepare → Preparation/Equip, Preparation/PickLaptop, Preparation/PrepareDesk, Preparation/Register, Preparation/AttachContract, Preparation/RecordWithdrawal): no path checks it where it is used
  NEEDED      Onboarding: parameter jobRole of Preparation (Prepare → Preparation/Equip, Preparation/PrepareDesk, Preparation/Register, Preparation/AttachContract): no path checks it where it is used
  NEEDED      Onboarding: parameter team of Preparation (Prepare → Preparation/Equip, Preparation/PrepareDesk, Preparation/Register, Preparation/AttachContract): no path checks it where it is used
  NEEDED      Onboarding: parameter startDate of Preparation (Prepare → Preparation/Equip, Preparation/PrepareDesk, Preparation/Register, Preparation/AttachContract): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of Preparation (Prepare → Preparation/Route): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of Preparation (Prepare → Preparation/Route): no path checks it where it is used
  NEEDED      Preparation: var model (Route, PickLaptop → Equip, PickLaptop, ConfirmLaptop): no path checks it where it is used
  NEEDED      Preparation: var contract (Route, AttachContract → Register, ConfirmContract): no path checks it where it is used
  NEEDED      Preparation: var assetTag (Equip → ConfirmLaptop): no path checks it where it is used
  NEEDED      Preparation: var deskNumber (PrepareDesk → ConfirmDesk): no path checks it where it is used
PASS       assign-buddy-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       change-rounds-bound (complete)
PASS       check-buddy-no-buddy (complete)
PASS       check-rating-low-rating (complete)
PASS       complete-request-cancelled (cancelled)
PASS       complete (complete)
PASS       follow-up-incomplete (incomplete)
PASS       incomplete (incomplete)
PASS       preparation-confirmed-2 (complete)
PASS       preparation-confirmed-3 (complete)
PASS       preparation-confirmed-4 (complete)
PASS       preparation-confirmed-5 (complete)
PASS       preparation-confirmed (complete)
PASS       remind-survey-incomplete (incomplete)
PASS       remind-survey-reminded (complete)
PASS       review-welcome-cancelled (cancelled)
PASS       send-welcome-cancelled (cancelled)
PASS       write-welcome-cancelled (cancelled)
AMBIGUOUS  complete: its checks also pass on preparation-confirmed-5 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  preparation-confirmed-2: its checks also pass on preparation-confirmed-3, preparation-confirmed-4 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  preparation-confirmed: its checks also pass on preparation-confirmed-3, preparation-confirmed-4, preparation-confirmed-5 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Onboarding: 13 of 48 pair(s) no path's trace takes, each on a covering route: CompleteRequest:completed, Prepare:childFailed, WelcomeStage/WriteWelcome:reask, CheckWithdrawal:cancelled, WelcomeStage/ReviewWelcome:reask, Escalate:cancelled, Escalate:reask, SendWelcome:reask, AssignBuddy:reask, Meet:reask, SurveyStage/Survey:reask, SurveyStage/RemindSurvey:reask …
  unproved  Preparation: 15 of 30 pair(s) no path's trace takes, each on a covering route: Equip:withdrawn, Equip:reask, PrepareDesk:withdrawn, PrepareDesk:notConfirmed, PrepareDesk:reask, Register:withdrawn, Register:notConfirmed, Register:reask, PickLaptop:withdrawn, PickLaptop:notConfirmed, PickLaptop:reask, RecordWithdrawal:offerWithdrawn …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Onboarding/RequestStage: dissolved into its parent: it shares 1 cell(s) inside while 9 cross it (a composite groups states that share cells)
EVENT   Onboarding/Request: withdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/CompleteRequest: withdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/CheckWithdrawal: withdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Escalate: withdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Escalate: dropped → the end cancelled: sent as cancelled
EVENT   Onboarding/WriteWelcome: withdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/ReviewWelcome: withdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/SendWelcome: withdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/AssignBuddy: withdrawn → the end cancelled: sent as cancelled
EVENT   Onboarding/Meet: notMet → the end incomplete: sent as incomplete
EVENT   Onboarding/RemindSurvey: closed → the end incomplete: sent as incomplete
EVENT   Onboarding/CheckRating: goodRating → the end complete: sent as complete
EVENT   Onboarding/FollowUp: followUpHeld → the end complete: sent as complete
EVENT   Onboarding/FollowUp: followUpNotHeld → the end incomplete: sent as incomplete
EVENT   Preparation/Equip: late → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/PickLaptop: late → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/PrepareDesk: late → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/Register: late → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/AttachContract: late → the end notConfirmed: sent as notConfirmed
EVENT   Preparation/RecordWithdrawal: withdrawalRecorded → the end offerWithdrawn: sent as offerWithdrawn
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `incomplete` | `incomplete` | the shortest route to the end `incomplete` |
| `change-rounds-bound` | `complete` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `tell-teams-teams-told` | `complete` | `TellTeams` sends `teamsTold` back to `Prepare` twice, the second round with the same answers (speculative) |
| `remind-survey-reminded` | `complete` | `RemindSurvey` sends `reminded` back to `Survey` twice, the second round with the same answers |
| `complete-request-cancelled` | `cancelled` | `CompleteRequest` sends `cancelled` |
| `escalate-cancelled` | `cancelled` | `Escalate` sends `cancelled` (speculative) |
| `write-welcome-cancelled` | `cancelled` | `WriteWelcome` sends `cancelled` |
| `review-welcome-cancelled` | `cancelled` | `ReviewWelcome` sends `cancelled` |
| `send-welcome-cancelled` | `cancelled` | `SendWelcome` sends `cancelled` |
| `check-buddy-no-buddy` | `complete` | `CheckBuddy` sends `noBuddy` |
| `assign-buddy-cancelled` | `cancelled` | `AssignBuddy` sends `cancelled` |
| `remind-survey-incomplete` | `incomplete` | `RemindSurvey` sends `incomplete` |
| `check-rating-low-rating` | `complete` | `CheckRating` sends `lowRating` |
| `follow-up-incomplete` | `incomplete` | `FollowUp` sends `incomplete` |
| `preparation-confirmed` | `complete` | in each Preparation, `Route` sends `facilitiesWork`, on the route of `complete` (speculative) |
| `preparation-confirmed-2` | `complete` | in each Preparation, `Route` sends `payrollWork`, on the route of `complete` (speculative) |
| `preparation-confirmed-3` | `complete` | in each Preparation, `Equip` sends `outOfStock`, on the route of `complete` (speculative) |
| `preparation-confirmed-4` | `complete` | in each Preparation, `PickLaptop` sends `waitPicked`, on the route of `complete` (speculative) |
| `preparation-confirmed-5` | `complete` | in each Preparation, `Register` sends `fileMissing`, on the route of `complete` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
tell-teams-teams-told: FAIL       tell-teams-teams-told (route Prepare:unconfirmed: not found after TellTeams;route GatherWithdrawals:gathered: not found after TellTeams;route CheckWithdrawal:stillOffered: not found after TellTeams)
escalate-cancelled: NOT ENDED  escalate-cancelled (expected cancelled; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form register (root.3/Register/register) is open and the path has no answer left for it)
```

Notes:
- no writer of withdrawn before it is read
- path complete-request-completed dropped: not realizable by the generated data (CheckRequest sends incomplete, not complete)
- path check-withdrawal-cancelled dropped: not realizable by the generated data (CheckWithdrawal sends stillOffered, not cancelled)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `offerWithdrawn` | The onboarding is cancelled if the offer is withdrawn before day one. Who records the withdrawal in the run? | People Ops records the withdrawal, and can do so at any moment before day one, not only at the welcome email steps (the hiring manager or anyone else who hears of it tells People Ops). The text says 'cancelled if the offer is withdrawn at any point before day one', so the first option is too narrow: it would miss a withdrawal while IT, Facilities or Payroll are still working. If only the two listed options are possible, take 'Any participant, at any step'. Who records it is practice, not text. | assume | Every form before day one can record the withdrawal; a team's goes through Preparation.RecordWithdrawal and Onboarding.CheckWithdrawal to cancelled. People Ops at any instant: see departures. |
| `movedDate` | When the Head of People moves the start date, do the teams that already confirmed confirm again? | No, only the teams that have not confirmed are asked again. The laptop, accounts, desk, badge and contract registration already confirmed still stand, and the text says 'the process continues with the new date', not that it restarts. Those teams should be told the new date, and the five- and three-working-day deadlines and the welcome email use it. This is practice, not text. | fact | Prepare's skipIf spares confirmed teams; TellTeams writes the new date; both deadlines are computed from startDate. |
| `surveyRefused` | What happens when the new hire refuses the survey, or a first-week step is dropped? | The onboarding is not complete, because the text says 'complete when the survey is in and, if needed, the follow-up is held'. People Ops would normally remind the new hire first and, if there is still no answer, close the record as incomplete. So of the two options I accept 'ends as cancelled (not complete)', preferably labelled 'closed incomplete', since the person is employed and only a withdrawn offer or the Head of People cancels an onboarding. A follow-up that is needed but not held also leaves it incomplete. | assume | RemindSurvey reminds or closes; the end incomplete also takes a follow-up not held and a day-one meeting not held. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- A withdrawn offer is recorded by whoever has an open form before day one, not by People Ops at any instant; when a team records it, the run is cancelled once the other teams answered or ran out of time: The model has no interrupt across steps running at the same time; the owner accepts 'Any participant, at any step' as the nearest option. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- The sending date, day one, the end of the week and IT's next working day are said in the form's text; the run does not wait for them: The model has no pure wait; the person acts on the date and then confirms. (source: "IT tries again the next working day")
- The buddy, the new hire and the manager are addressed as roles, their names shown in the message: A form addresses a role, not one particular person. (source: "the buddy (named by the manager in the request)")

## Assumptions and ambiguities

- The check for missing items is done by code on People Ops' behalf: It only looks for empty fields; the note goes back to the manager in the form. (source: "If any of these is missing, People Ops returns the request")
- Working days are Monday to Friday, without public holidays; the deadline is 00:00 UTC of the day, and a start date is a working day: The source gives no calendar. (source: "five working days before the start date")
- A team that declines counts as not confirmed, and is escalated once the other teams have confirmed or run out of time: The source escalates whatever is not confirmed. (source: "If any of the three teams has not confirmed")
- The request may carry the signed contract file: The source says it may be attached, not by whom. (source: "Payroll needs the signed contract file; if it is not attached")
- The buddy is checked once the welcome email is out: The source places it in the first week's step. (source: "If no buddy was named, People Ops assigns one from the team")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2180 lines of JSON; 2 process(es), 30 leaves (0 agent), 34 states with composites;
- library: 29 generated files, 8912 lines; 21 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor Person
  participant Shared as Run's shared data
  participant Preparation as Preparation
  Onboarding->>Person: Request: asks request
  Person-->>Onboarding: answers request
  Onboarding->>Person: CompleteRequest: asks completeRequest
  Person-->>Onboarding: answers completeRequest
  Shared-->>Onboarding: Prepare reads confirmations/*.md
  loop each item of ["it", "facilities", "payroll"]
    Onboarding->>+Preparation: Prepare spawns Preparation (owner, newHire, jobRole, team, startDate, laptop, contractFile, confirmBy)
      Preparation->>Person: Equip: asks equip
      Person-->>Preparation: answers equip
      Preparation->>Person: PrepareDesk: asks prepareDesk
      Person-->>Preparation: answers prepareDesk
      Preparation->>Person: Register: asks register
      Person-->>Preparation: answers register
      Preparation->>Shared: ConfirmLaptop writes confirmations/*.md
      Preparation->>Person: PickLaptop: asks pickLaptop
      Person-->>Preparation: answers pickLaptop
      Preparation->>Shared: RecordWithdrawal writes withdrawals/*.md
      Preparation->>Shared: ConfirmDesk writes confirmations/*.md
      Preparation->>Shared: ConfirmContract writes confirmations/*.md
      Preparation->>Person: AttachContract: asks attachContract
      Person-->>Preparation: answers attachContract
      Note over Preparation: again: PrepareDesk —withdrawn→ RecordWithdrawal
      Note over Preparation: again: Register —withdrawn→ RecordWithdrawal
      Note over Preparation: again: PickLaptop —otherPicked→ Equip
      Note over Preparation: again: PickLaptop —waitPicked→ Equip
      Note over Preparation: again: PickLaptop —withdrawn→ RecordWithdrawal
      Note over Preparation: again: AttachContract —attached→ Register
      Note over Preparation: again: AttachContract —withdrawn→ RecordWithdrawal
    Preparation-->>-Onboarding: notConfirmed | confirmed | offerWithdrawn (Prepare joins)
  end
  Note over Onboarding: WelcomeStage
  Onboarding->>Person: WriteWelcome: asks writeWelcome
  Person-->>Onboarding: answers writeWelcome
  Shared-->>Onboarding: ComposeWelcome reads confirmations/facilities.md
  Onboarding->>Person: ReviewWelcome: asks reviewWelcome
  Person-->>Onboarding: answers reviewWelcome
  Note over Onboarding: again: ReviewWelcome —changesAsked→ WriteWelcome
  Shared-->>Onboarding: GatherWithdrawals reads withdrawals/*.md
  Shared-->>Onboarding: GatherWithdrawals reads withdrawals/facilities.md
  Shared-->>Onboarding: GatherWithdrawals reads withdrawals/it.md
  Shared-->>Onboarding: GatherWithdrawals reads withdrawals/payroll.md
  Onboarding->>Person: SendWelcome: asks sendWelcome
  Person-->>Onboarding: answers sendWelcome
  Onboarding->>Person: Escalate: asks escalate
  Person-->>Onboarding: answers escalate
  Onboarding->>Person: AssignBuddy: asks assignBuddy
  Person-->>Onboarding: answers assignBuddy
  Onboarding->>Person: Meet: asks meet
  Person-->>Onboarding: answers meet
  Note over Onboarding: SurveyStage
  Onboarding->>Person: Survey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: RemindSurvey: asks remindSurvey
  Person-->>Onboarding: answers remindSurvey
  Onboarding->>Person: FollowUp: asks followUp
  Person-->>Onboarding: answers followUp
  Note over Onboarding: again: RemindSurvey —reminded→ Survey
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: again: WelcomeStage —managerTold→ SendWelcome
  Note over Onboarding: again: AssignBuddy —assigned→ Meet
  Note over Onboarding: again: TellTeams —teamsTold→ Prepare
```

