# RESULT: New hire onboarding

The source is written as three processes. `validate --strict` is clean and the check has no hard finding. The Reviewer accepted the library with four minor findings: two are fixed, one is partly open by design of the tables, and one is a gap in testing. **No delivered path runs to an end**: see Untested.

## Processes

| process | purpose | states | spawns |
| --- | --- | --- | --- |
| `Onboarding` (the one to start; no parameters) | One new employee, from the signed offer to the end of the first week. Ends `completed` or `cancelled` | `BeforeDayOne`, `TellTeamsCancelled`, `MeetNewHire`, `ReplaceBuddy`, `WaitForWeekEnd`, `AnswerSurvey`, `CheckRating`, `HoldFollowUp` | `Preparation` twice, from `BeforeDayOne` |
| `Preparation` | One of two tracks until day one, by its parameter `track`: the preparation, or the watch for a withdrawn offer | `ChooseTrack`; offer: `WatchOffer`; preparation: `FillRequest`, `CheckRequest`, `PrepareStart`, `CloseEscalation`, `WriteWelcomeEmail`, `ReviewWelcomeEmail`, `WaitForSendDate`, `SendWelcomeEmail`, `CheckBuddy`, `AssignBuddy`, `WaitForDayOne` | `PreparationLine` four times, from `PrepareStart` |
| `PreparationLine` | One of four lines side by side, by its parameter `line` | `ChooseLine`; IT: `EquipNewHire`, `ChooseLaptop`, `PlanRetry`, `WaitForStock`; Facilities: `PrepareBadgeAndDesk`; Payroll: `CheckContract`, `ProvideContract`, `RegisterContract`; all three: `RecordConfirmation`; the deadline: `WaitForConfirmationDeadline`, `DecideEscalation` | none |

## Owner answers

| question | answer that held | honoured by |
| --- | --- | --- |
| q1 | The second set of changes is made, then the email is sent without a third review and the manager is told | `WriteWelcomeEmail` `revisedLastRound` to `WaitForSendDate`; `SendWelcomeEmail` tells the manager when `approved` is false |
| q2 | On the send date an unfinished review ends and the email goes out as it stands. If People Ops is still writing, it goes out as soon as they finish, without review | `ReviewWelcomeEmail` `sendDateReached`: its timer during a review, its first rule when the date is already past |
| q3 | The onboarding stays open until the survey is answered; no deadline, no reminder | `AnswerSurvey` has no timer; a decline asks again |
| q4 | People Ops records the withdrawal, at any point before day one | `WatchOffer`, open beside the whole preparation |
| q5 | Once all three teams have confirmed, an undecided escalation is closed, the Head of People is told, and the original start date stays. A decision made before that stands | `PrepareStart` `confirmedWhileUndecided` to `CloseEscalation`; `headCancelled` comes first among the rules, and a moved date is kept in `lines/startDate.json` |
| q6 | Nothing is undone; the reason is recorded, open requests are closed and the teams are told | `BeforeDayOne` sets `cancelReason` and closes its children; `TellTeamsCancelled` |
| q7 | The week ends on the fifth working day, counting the start date as the first | `MeetNewHire` sets `weekEndAt`; `WaitForWeekEnd` |

## Ambiguities and decisions

| the source | reading taken |
| --- | --- |
| "If any of these is missing" | Only the five listed fields. A missing buddy or contract file has its own route. A date that does not exist counts as missing |
| "People Ops returns the request" | A rule in People Ops' name: the five fields need no judgement |
| "working days" | Monday to Friday, no holiday calendar (assumed) |
| "five", "three working days before", "On day one" | From 08:00 UTC on that day (assumed); a date already past acts at once |
| "At the end of the week" | 16:00 UTC on the fifth working day (the hour is assumed) |
| "goes out three working days before" against "When all three have confirmed" | The confirmations come first: confirmed late, the email goes out as soon as it is written |
| "moves the start date (and the process continues with the new date)" | The teams go on working; the deadline is recomputed and can escalate again |
| "People Ops escalates" | The clock opens the Head of People's form in People Ops' name |
| "cancelled if the offer is withdrawn at any point before day one" | Possible until the run enters day one, even if the preparation runs past the start date. The teams are told only if the request had reached them |
| "If no buddy was named, People Ops assigns one" | Assigned after the email is sent, before day one |
| Declined forms (the source is silent) | The request: the onboarding is cancelled. The laptop choice: read as waiting. The buddy: another is assigned. All others are asked again |
| The new hire's email address (the source is silent) | People Ops gives it with the email |

## Outside resources

There is no `fixtures/` folder and no fake: no state calls an outside system.

| resource | how it is handled |
| --- | --- |
| Email | Addressed messages are written to `outbox/` in the run's shared data: `cancellation.md`, and under `preparation/` `welcome-email.md`, `sent-without-approval.md`, `escalation-closed.md`. **A mail system must deliver them; the process sends nothing itself** |
| Signed contract file | A link typed in a form and shown to Payroll; only its presence is checked |
| Laptop supplier, email, chat and code hosting accounts, badge and desk, payroll system | The teams work in them and report back in their forms |

## Departures

- One table state can start only one kind of process. The two tracks and the four lines are therefore branches of one child process each, chosen by a parameter. No route changes.
- A table reads the time only when a state is entered, not when an answer arrives. So the Head of People's new date is checked against **the day the escalation opened**: answered days later, a date already past can be accepted. The new deadline is then past too, so the escalation opens again at once if a team is still unconfirmed.
- An open form keeps the text it opened with (see the moved start date below).

## Findings left

The Reviewer's findings:

| finding | state |
| --- | --- |
| A returned request lost the laptop choice | Fixed after the review: a laptop left out keeps the earlier choice |
| After a move, the teams' requests show the old start date | Partly fixed after the review: `PrepareBadgeAndDesk` and `RegisterContract` now show the date that holds when they open, as `EquipNewHire` did. **Open:** a request already open keeps the old date, and no message tells the teams of the move. The source asks for none; worth asking the owner |
| The new date is compared with the day the escalation opened | Left: see Departures |
| No delivered path ends | Left: see Untested |

The check's advisory findings (29 in my last run, after the two fixes), left with these reasons:

| finding | reason |
| --- | --- |
| `IMPURE` on `MeetNewHire`, `CheckRequest`, `PrepareStart`, `ChooseLine`, and on the deadline `DecideEscalation` sets | These do not read the clock: `timestamp()` converts a date a person gave |
| `IMPURE` on `PlanRetry`, `ReviewWelcomeEmail`, the five waiting states, and on `DecideEscalation`'s test of the new date | They read the time the state was entered, fixed for the visit. The next working day, a date already past, a future new date and q2 need it |
| `GAP` on `WaitForStock`, `WaitForConfirmationDeadline`, `WaitForSendDate`, `WaitForDayOne`, `WaitForWeekEnd` | The date is still to come: the state's timer sends the event |
| `GAP` on `BeforeDayOne`, `PrepareStart` | A join waits while a child is still working |
| `GAP` and `SET FAILS` on `ChooseLine`, `SET FAILS` on `MeetNewHire` | The cases use an empty date or no line, which cannot reach these states; the hand cases with real values pass |
| `NOT ENDED` on both smoke paths | The generated answers give an empty start date, which `CheckRequest` rightly returns, and give nothing for Facilities, Payroll or the offer watch |
| 32 crossings `NEEDED` | They ask for hand-written paths, which this way of working does not write |

## Untested

- **No delivered path proves a run past `CheckRequest`.** Beyond it, the delivered evidence is the static checks and the 56 hand cases in `processes/cases.json`.
- The Reviewer reports trying a scratch copy with hand-written answers, before the two fixes above. It behaved as expected for: completion with a past start date, a cancel by the Head of People, a withdrawn offer, a returned request, a moved date, out of stock, and two review rounds. Runs with a future date stopped at the send-date wait. Those paths are not in this folder.
- The two fixes made after the review passed the static check only; the new form texts have not been seen in a run past the request.
- A real wait ending on its date has not been shown: the five waits, and the send date arriving during an open review.
- Delivery of the `outbox/` messages, and the teams' real systems.
- Agent content: none, there are no agent states. Step 5b (real agent): none.

Check runs by the Designer: five, each with one `validate --strict`; the first had four errors, the others none.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok

>    1 | (timestamp(vars.startDate + constants.weekEnds) + duration(co

>    1 | (timestamp(vars.startDate + constants.dayStarts) - duration(c
routes: ok (Onboarding 20 pairs, 10 covering routes; Preparation 30 pairs, 13 covering routes; PreparationLine 31 pairs, 14 covering routes)
cases: 27 finding(s) (33 table leaves, 6696 cases, 56 from cases.json)
paths-needed: 32 crossings, 32 no path checks
dataflow: ok (78 required reads checked on every route)
smoke: 2 path(s) generated: smoke-Onboarding-completed, smoke-Onboarding-cancelled
  NEEDED      Onboarding: var newHireName (BeforeDayOne → TellTeamsCancelled, MeetNewHire, ReplaceBuddy, AnswerSurvey, HoldFollowUp): no path checks it where it is used
  NEEDED      Onboarding: var team (BeforeDayOne → MeetNewHire, ReplaceBuddy): no path checks it where it is used
  NEEDED      Onboarding: var startDate (BeforeDayOne → MeetNewHire): no path checks it where it is used
  NEEDED      Onboarding: var buddy (BeforeDayOne, ReplaceBuddy → MeetNewHire, ReplaceBuddy): no path checks it where it is used
  NEEDED      Onboarding: var cancelReason (BeforeDayOne → TellTeamsCancelled): no path checks it where it is used
  NEEDED      Onboarding: var weekEndAt (MeetNewHire → WaitForWeekEnd): no path checks it where it is used
  NEEDED      Onboarding: var rating (AnswerSurvey → CheckRating, HoldFollowUp): no path checks it where it is used
  NEEDED      Onboarding: var surveyComment (AnswerSurvey → HoldFollowUp): no path checks it where it is used
  NEEDED      Onboarding: parameter track of Preparation (BeforeDayOne → Preparation/ChooseTrack, Preparation/PrepareStart, Preparation/CloseEscalation, Preparation/SendWelcomeEmail, Preparation/WaitForDayOne): no path checks it where it is used
  NEEDED      Preparation: var newHireName (FillRequest → CheckRequest, PrepareStart, CloseEscalation, WriteWelcomeEmail, ReviewWelcomeEmail, SendWelcomeEmail, AssignBuddy): no path checks it where it is used
  NEEDED      Preparation: var role (FillRequest → CheckRequest, PrepareStart): no path checks it where it is used
  NEEDED      Preparation: var team (FillRequest → CheckRequest, PrepareStart, AssignBuddy): no path checks it where it is used
NOT ENDED  smoke-Onboarding-cancelled (expected cancelled; it waits on a form: form request (root.1/FillRequest/request) is open and the path has no answer left for it;form withdraw (root.2/WatchOffer/withdraw) is open and the path has no answer left for it)
NOT ENDED  smoke-Onboarding-completed (expected completed; it waits on a form: form request (root.1/FillRequest/request) is open and the path has no answer left for it;form withdraw (root.2/WatchOffer/withdraw) is open and the path has no answer left for it)
mapping: ok
hard: 0
advisory: 29
  RULE/GAP: RULE  GAP         Onboarding/BeforeDayOne: 36 of 220 cases match no rule with every form answered and no re-ask, e.g. children done:dayOne
  RULE/IMPURE: RULE  IMPURE      Onboarding/MeetNewHire: a rule reads the clock: (timestamp(vars.startDate + constants.weekEnds) + duration(constants.toFifthWorkingDay[timestamp(var
  RULE/SET: RULE  SET FAILS   Onboarding/MeetNewHire: met: its when holds but its set or reason fails in 6 cases, e.g. meet answered {"decision":"approve"}; startDate="": timestamp() requires a string in ISO 8601 format
  RULE/IMPURE: RULE  IMPURE      Onboarding/WaitForWeekEnd: a rule reads the clock: int(state.enteredAt) >= int(vars.weekEndAt)
  RULE/GAP: RULE  GAP         Onboarding/WaitForWeekEnd: 10 of 15 cases match no rule with every form answered and no re-ask, e.g. weekEndAt=1
  RULE/IMPURE: RULE  IMPURE      Preparation/CheckRequest: a rule reads the clock: vars.newHireName != "" && vars.role != "" && vars.team != "" && vars.laptop in constants.laptops && 
  RULE/IMPURE: RULE  IMPURE      Preparation/CheckRequest: a rule reads the clock: "Missing: " + join([vars.newHireName == "" ? "the new hire's name" : "", vars.role == "" ? "the role
  RULE/IMPURE: RULE  IMPURE      Preparation/PrepareStart: a rule reads the clock: (timestamp(string(parse(shared["lines/startDate.json"]).startDate) + constants.dayStarts) - duration
  RULE/IMPURE: RULE  IMPURE      Preparation/PrepareStart: a rule reads the clock: (timestamp(string(parse(shared["lines/startDate.json"]).startDate) + constants.dayStarts) - timestam
  RULE/IMPURE: RULE  IMPURE      Preparation/PrepareStart: a rule reads the clock: (timestamp(string(parse(shared["lines/startDate.json"]).startDate) + constants.dayStarts) - duration
  RULE/IMPURE: RULE  IMPURE      Preparation/PrepareStart: a rule reads the clock: (timestamp(string(parse(shared["lines/startDate.json"]).startDate) + constants.dayStarts) - timestam
  RULE/GAP: RULE  GAP         Preparation/PrepareStart: 30 of 92 cases match no rule with every form answered and no re-ask, e.g. children done:confirmed
  RULE/IMPURE: RULE  IMPURE      Preparation/ReviewWelcomeEmail: a rule reads the clock: int(state.enteredAt) >= int(vars.sendAt)
  RULE/IMPURE: RULE  IMPURE      Preparation/WaitForSendDate: a rule reads the clock: int(state.enteredAt) >= int(vars.sendAt)
  RULE/GAP: RULE  GAP         Preparation/WaitForSendDate: 10 of 15 cases match no rule with every form answered and no re-ask, e.g. sendAt=1
  RULE/IMPURE: RULE  IMPURE      Preparation/WaitForDayOne: a rule reads the clock: int(state.enteredAt) >= int(vars.dayOneAt)
  RULE/GAP: RULE  GAP         Preparation/WaitForDayOne: 10 of 15 cases match no rule with every form answered and no re-ask, e.g. dayOneAt=1
  RULE/IMPURE: RULE  IMPURE      PreparationLine/ChooseLine: a rule reads the clock: (timestamp(vars.startDate + constants.dayStarts) - duration(constants.fiveWorkingDays[timestamp(vars
  RULE/GAP: RULE  GAP         PreparationLine/ChooseLine: 15 of 19 cases match no rule with every form answered and no re-ask, e.g. startDate=""; line=absent
  RULE/SET: RULE  SET FAILS   PreparationLine/ChooseLine: deadline: its when holds but its set or reason fails in 15 cases, e.g. startDate=""; line=absent: timestamp() requires a string in ISO 8601 format
  RULE/IMPURE: RULE  IMPURE      PreparationLine/PlanRetry: a rule reads the clock: (int(state.enteredAt) / int(constants.dayMs) + int(constants.daysToNextWorkingDay[timestamp(int(stat
  RULE/IMPURE: RULE  IMPURE      PreparationLine/WaitForStock: a rule reads the clock: int(state.enteredAt) >= int(vars.retryAt)
  RULE/GAP: RULE  GAP         PreparationLine/WaitForStock: 10 of 15 cases match no rule with every form answered and no re-ask, e.g. retryAt=1
  RULE/IMPURE: RULE  IMPURE      PreparationLine/WaitForConfirmationDeadline: a rule reads the clock: int(state.enteredAt) >= int(vars.deadlineAt)
  RULE/GAP: RULE  GAP         PreparationLine/WaitForConfirmationDeadline: 10 of 15 cases match no rule with every form answered and no re-ask, e.g. deadlineAt=1
  RULE/IMPURE: RULE  IMPURE      PreparationLine/DecideEscalation: a rule reads the clock: forms.escalation.status == "answered" && forms.escalation.value.decision == "move" && has(forms.esca
  RULE/IMPURE: RULE  IMPURE      PreparationLine/DecideEscalation: a rule reads the clock: (timestamp(string(forms.escalation.value.newStartDate) + constants.dayStarts) - duration(constants.f
  smoke: NOT ENDED  smoke-Onboarding-cancelled (expected cancelled; it waits on a form: form request (root.1/FillRequest/request) is open and the path has no answer left for it;form withdraw (root.2/WatchOffer/withdraw) is open and the path has no answer left for it) (logs/check/smoke-Onboarding-cancelled.txt)
  smoke: NOT ENDED  smoke-Onboarding-completed (expected completed; it waits on a form: form request (root.1/FillRequest/request) is open and the path has no answer left for it;form withdraw (root.2/WatchOffer/withdraw) is open and the path has no answer left for it) (logs/check/smoke-Onboarding-completed.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  participant Shared as Run's shared data
  participant Preparation as Preparation
  actor Person
  participant PreparationLine as PreparationLine
  Shared-->>Onboarding: BeforeDayOne reads tracks/preparation/day-one.json
  Shared-->>Onboarding: BeforeDayOne reads tracks/preparation/request.json
  loop each item of ["preparation", "offer"]
    Onboarding->>+Preparation: BeforeDayOne spawns Preparation (track)
      Preparation->>Person: WatchOffer: asks withdraw
      Person-->>Preparation: answers withdraw
      Preparation->>Person: FillRequest: asks request
      Person-->>Preparation: answers request
      Shared-->>Preparation: PrepareStart reads lines/facilities.json
      Shared-->>Preparation: PrepareStart reads lines/startDate.json
      Preparation->>Shared: PrepareStart writes tracks/*/request.json
      loop each item of ["it", "facilities", "payroll", "startDate"]
        Preparation->>+PreparationLine: PrepareStart spawns PreparationLine (line, newHireName, role, team, startDate, laptop, contractFile)
          PreparationLine->>Person: EquipNewHire: asks equip
          Person-->>PreparationLine: answers equip
          Shared-->>PreparationLine: EquipNewHire reads lines/startDate.json
          PreparationLine->>Person: PrepareBadgeAndDesk: asks desk
          Person-->>PreparationLine: answers desk
          Shared-->>PreparationLine: PrepareBadgeAndDesk reads lines/startDate.json
          PreparationLine->>Shared: WaitForConfirmationDeadline writes lines/*.json
          PreparationLine->>Shared: RecordConfirmation writes lines/*.json
          PreparationLine->>Person: ChooseLaptop: asks stock
          Person-->>PreparationLine: answers stock
          PreparationLine->>Person: RegisterContract: asks register
          Person-->>PreparationLine: answers register
          Shared-->>PreparationLine: RegisterContract reads lines/startDate.json
          PreparationLine->>Person: ProvideContract: asks contract
          Person-->>PreparationLine: answers contract
          PreparationLine->>Person: DecideEscalation: asks escalation
          Person-->>PreparationLine: answers escalation
          Shared-->>PreparationLine: DecideEscalation reads lines/*.json
          PreparationLine->>Shared: DecideEscalation writes lines/*.json
          Note over PreparationLine: again: PrepareBadgeAndDesk —deskReady→ RecordConfirmation
          Note over PreparationLine: again: ChooseLaptop —otherPicked→ EquipNewHire
          Note over PreparationLine: again: ChooseLaptop —declined→ PlanRetry
          Note over PreparationLine: again: RegisterContract —registered→ RecordConfirmation
          Note over PreparationLine: again: ProvideContract —provided→ RegisterContract
          Note over PreparationLine: again: DecideEscalation —dateMoved→ WaitForConfirmationDeadline
          Note over PreparationLine: again: WaitForStock —nextWorkingDay→ EquipNewHire
        PreparationLine-->>-Preparation: confirmed | headCancelled (PrepareStart joins)
      end
      Preparation->>Shared: CloseEscalation writes outbox/*/escalation-closed.md
      Preparation->>Person: WriteWelcomeEmail: asks welcome
      Person-->>Preparation: answers welcome
      Preparation->>Person: ReviewWelcomeEmail: asks review
      Person-->>Preparation: answers review
      Preparation->>Shared: SendWelcomeEmail writes outbox/*/welcome-email.md
      Preparation->>Shared: SendWelcomeEmail writes outbox/*/sent-without-approval.md
      Preparation->>Shared: WaitForDayOne writes tracks/*/day-one.json
      Preparation->>Person: AssignBuddy: asks assignBuddy
      Person-->>Preparation: answers assignBuddy
      Note over Preparation: again: CheckRequest —returned→ FillRequest
      Note over Preparation: again: CloseEscalation —closed→ WriteWelcomeEmail
      Note over Preparation: again: ReviewWelcomeEmail —approved→ WaitForSendDate
      Note over Preparation: again: ReviewWelcomeEmail —changesRequested→ WriteWelcomeEmail
      Note over Preparation: again: ReviewWelcomeEmail —sendDateReached→ SendWelcomeEmail
      Note over Preparation: again: AssignBuddy —assigned→ WaitForDayOne
    Preparation-->>-Onboarding: offerWithdrawn | abandoned | headCancelled | dayOne (BeforeDayOne joins)
  end
  Onboarding->>Person: MeetNewHire: asks meet
  Person-->>Onboarding: answers meet
  Onboarding->>Shared: TellTeamsCancelled writes outbox/cancellation.md
  Onboarding->>Person: ReplaceBuddy: asks replaceBuddy
  Person-->>Onboarding: answers replaceBuddy
  Onboarding->>Person: AnswerSurvey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: HoldFollowUp: asks followUp
  Person-->>Onboarding: answers followUp
  Note over Onboarding: again: BeforeDayOne —offerWithdrawn→ TellTeamsCancelled
  Note over Onboarding: again: ReplaceBuddy —replaced→ MeetNewHire
```

## Review

Verdict: `accepted`.

- **design** Preparation/FillRequest: on a returned request the laptop choice is not kept. `defaults` has no `laptop`, and `submitted` sets "" when it is left out. A manager who adds only the field the note names (the role, say) gets the request returned again, now with 'Missing: the laptop choice'. Reproduced on a scratch copy. The note does show 'Laptop chosen so far'. Fix: In FillRequest `submitted`, set laptop to the form's value if given, else `has(vars.laptop) ? string(vars.laptop) : ""`. (minor)
- **design** PreparationLine: after the Head of People moves the start date, the teams' open requests still show the old date and no message tells them of the new one. PrepareBadgeAndDesk and RegisterContract also show the old date when entered after the move, because they read the spawn parameter startDate. Only EquipNewHire reads lines/startDate.json, and only when it is entered. Fix: Read the date from lines/startDate.json in the PrepareBadgeAndDesk and RegisterContract messages, as EquipNewHire does. Optionally write an outbox message to the three teams on `dateMoved`. (minor)
- **design** PreparationLine/DecideEscalation: the new start date is compared with the day the escalation opened, not the day of the answer. If the Head of People answers days later, a date already past is accepted. MAPPING.md names this under Departures. Fix: Say in the report that the new date is checked against the day the escalation opened. (minor)
- **design** The work folder has no path that ends: both smoke paths stop at CheckRequest, the 32 NEEDED crossings have no path checks, and check.sh stops at the rule findings before running paths. The contested reasons are fair (the findings on clock reads, waits, joins and failing sets are not faults). On a scratch copy with hand-written answers and the layers off, these behaved as expected: completed with a past date, cancelled by the Head of People, withdrawn offer, returned request, moved date, out of stock, and two review rounds (the future-date runs stopped at the send-date wait, as they should). The DATAFLOW fix on FillRequest and WriteWelcomeEmail held on their second visits. Fix: List in the report that the delivered paths do not prove any run past CheckRequest. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 29 advisory finding(s).
