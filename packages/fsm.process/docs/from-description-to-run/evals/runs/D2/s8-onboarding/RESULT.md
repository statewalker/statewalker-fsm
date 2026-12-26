# RESULT

**Unverified**: 3 process(es) compiled by the D compiler from `model.json` (2533 lines) into 21 files (8021 lines). 1 generated path(s) pass; 10 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: BeforeDayOne, Onboarding, TeamPreparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (BeforeDayOne 37 pairs, 18 covering routes; Onboarding 31 pairs, 12 covering routes; TeamPreparation 24 pairs, 11 covering routes; 8 ms)
cases: ok (36 table leaves, 8889 cases, 40 from cases.json; 346 ms)
  paths-needed: 39 crossings, 9 covered, 30 no path checks; keep 1 of 11 paths: before-day-one-review-rounds
  NEEDED      BeforeDayOne: var currentStart (Track, Escalate → RecordDates, Teams, Escalate, TellTeams, WriteWelcome, ComposeWelcome, SendWelcome, SendAsItStands): no path checks it where it is used
  NEEDED      BeforeDayOne: var watchUntil (Track, CheckMoved → WatchOffer, CheckMoved): no path checks it where it is used
  NEEDED      BeforeDayOne: var confirmBy (RecordDates → Teams): no path checks it where it is used
  NEEDED      BeforeDayOne: var sendBy (RecordDates → ReviewWelcome): no path checks it where it is used
  NEEDED      BeforeDayOne: var startTime (WriteWelcome → ComposeWelcome): no path checks it where it is used
  NEEDED      BeforeDayOne: var receptionContact (WriteWelcome → ComposeWelcome): no path checks it where it is used
  NEEDED      BeforeDayOne: var firstWeek (WriteWelcome → ComposeWelcome): no path checks it where it is used
  NEEDED      BeforeDayOne: var reviewNotes (ReviewWelcome → WriteWelcome, SendAsItStands): no path checks it where it is used
  NEEDED      BeforeDayOne: file confirmations.md (ListConfirmed, CollectConfirmations → Escalate, TellTeams, WriteWelcome): no path checks it where it is used
  NEEDED      BeforeDayOne: file welcome.md (ComposeWelcome → ReviewWelcome, SendWelcome, SendAsItStands): no path checks it where it is used
  NEEDED      BeforeDayOne: parameter owner of TeamPreparation (Teams → TeamPreparation/Assign, TeamPreparation/KeepLaptop, TeamPreparation/KeepContract, TeamPreparation/Publish): no path checks it where it is used
  NEEDED      BeforeDayOne: parameter newHire of TeamPreparation (Teams → TeamPreparation/Equip, TeamPreparation/PickLaptop, TeamPreparation/PrepareDesk, TeamPreparation/RegisterContract, TeamPreparation/AttachContract): no path checks it where it is used
  NEEDED      BeforeDayOne: parameter jobRole of TeamPreparation (Teams → TeamPreparation/Equip, TeamPreparation/PrepareDesk, TeamPreparation/RegisterContract): no path checks it where it is used
  NEEDED      BeforeDayOne: parameter team of TeamPreparation (Teams → TeamPreparation/Equip, TeamPreparation/PrepareDesk, TeamPreparation/RegisterContract): no path checks it where it is used
  NEEDED      BeforeDayOne: parameter startDate of TeamPreparation (Teams → TeamPreparation/Equip, TeamPreparation/PrepareDesk, TeamPreparation/RegisterContract): no path checks it where it is used
  NEEDED      BeforeDayOne: parameter laptop of TeamPreparation (Teams → TeamPreparation/Equip, TeamPreparation/PickLaptop): no path checks it where it is used
  NEEDED      BeforeDayOne: parameter contractFile of TeamPreparation (Teams → TeamPreparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter track of BeforeDayOne (Prepare → BeforeDayOne/Track, BeforeDayOne/RecordDates): no path checks it where it is used
  NEEDED      Onboarding: parameter newHire of BeforeDayOne (Prepare → BeforeDayOne/Teams, BeforeDayOne/Escalate, BeforeDayOne/TellTeams, BeforeDayOne/WriteWelcome, BeforeDayOne/ComposeWelcome, BeforeDayOne/ReviewWelcome, BeforeDayOne/SendWelcome, BeforeDayOne/SendAsItStands, BeforeDayOne/WatchOffer): no path checks it where it is used
  NEEDED      Onboarding: parameter jobRole of BeforeDayOne (Prepare → BeforeDayOne/Teams): no path checks it where it is used
  NEEDED      Onboarding: parameter team of BeforeDayOne (Prepare → BeforeDayOne/Teams): no path checks it where it is used
  NEEDED      Onboarding: parameter startDate of BeforeDayOne (Prepare → BeforeDayOne/Track, BeforeDayOne/CheckMoved): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of BeforeDayOne (Prepare → BeforeDayOne/Teams): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of BeforeDayOne (Prepare → BeforeDayOne/Teams): no path checks it where it is used
  NEEDED      Onboarding: parameter confirmWorkingDays of BeforeDayOne (Prepare → BeforeDayOne/RecordDates, BeforeDayOne/Escalate): no path checks it where it is used
  NEEDED      Onboarding: parameter sendWorkingDays of BeforeDayOne (Prepare → BeforeDayOne/RecordDates, BeforeDayOne/SendWelcome, BeforeDayOne/SendAsItStands): no path checks it where it is used
  NEEDED      TeamPreparation: var confirmation (Equip, PrepareDesk, RegisterContract → Publish): no path checks it where it is used
  NEEDED      TeamPreparation: var laptopChoice (PickLaptop → Equip, KeepLaptop): no path checks it where it is used
  NEEDED      TeamPreparation: var itNote (PickLaptop → Equip): no path checks it where it is used
  NEEDED      TeamPreparation: var contract (AttachContract → RegisterContract, KeepContract): no path checks it where it is used
NOT ENDED  assign-buddy-asked-again (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
NOT ENDED  before-day-one-prepared (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
NOT ENDED  before-day-one-review-rounds (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
PASS       cancelled (cancelled)
NOT ENDED  complete-request-not-completed (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
NOT ENDED  completed (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
NOT ENDED  follow-up-asked-again (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
NOT ENDED  meet-buddy-unavailable (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
NOT ENDED  remind-survey-asked-again (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
NOT ENDED  remind-survey-reminded (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
NOT ENDED  request-not-filled (expected completed; it waits on a form: form equip (root.1.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.1.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: BeforeDayOne/Teams (running, BeforeDayOne)
    root.1.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1.1/Equip/equip  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Order a Mac laptop and create the accounts: email, chat, code hosting.
    root.1.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.1.2/PrepareDesk/prepareDesk  Ana Ruiz (Backend engineer, Platform) starts on 2030-03-18. Prepare the badge and the desk, then confirm with the desk number.
    root.1.3: TeamPreparation/RegisterContract (running, TeamPreparation)
  unproved  Onboarding: 28 of 31 pair(s) no path's trace takes, each on a covering route: Request:notFilled, CheckRequest:complete, ReturnRequest:returned, ReturnRequest:reask, Prepare:dayOne, Prepare:childFailed, CompleteRequest:completed, CompleteRequest:notCompleted, CheckBuddy:noBuddy, CheckBuddy:buddyNamed, RecordCancellation:cancelled, AssignBuddy:assigned …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   BeforeDayOne/Escalate: cancelled → the end failed: sent as failed
EVENT   BeforeDayOne/SendWelcome: sent → the end prepared: sent as prepared
EVENT   BeforeDayOne/SendAsItStands: sent → the end prepared: sent as prepared
EVENT   BeforeDayOne/WatchOffer: withdrawn → the end failed: sent as failed
EVENT   BeforeDayOne/WatchOffer: dayOne → the end prepared: sent as prepared
EVENT   TeamPreparation/Equip: overdue → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/PickLaptop: overdue → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/PrepareDesk: overdue → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/RegisterContract: overdue → the end unconfirmed: sent as unconfirmed
EVENT   TeamPreparation/AttachContract: overdue → the end unconfirmed: sent as unconfirmed
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `completed` | `completed` | the shortest route to the end `completed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `complete-request-completed` | `completed` | `CompleteRequest` sends `completed` back to `CheckRequest` twice, the second round with the same answers |
| `complete-request-not-completed` | `completed` | `CompleteRequest` sends `notCompleted` back to `ReturnRequest` twice, the second round with the same answers |
| `assign-buddy-asked-again` | `completed` | `AssignBuddy` sends `askedAgain` back to `AssignBuddy` twice, the second round with the same answers |
| `meet-buddy-unavailable` | `completed` | `MeetBuddy` sends `unavailable` back to `AssignBuddy` once |
| `remind-survey-reminded` | `completed` | `RemindSurvey` sends `reminded` back to `Survey` twice, the second round with the same answers |
| `remind-survey-asked-again` | `completed` | `RemindSurvey` sends `askedAgain` back to `RemindSurvey` twice, the second round with the same answers |
| `follow-up-asked-again` | `completed` | `FollowUp` sends `askedAgain` back to `FollowUp` twice, the second round with the same answers |
| `request-not-filled` | `completed` | `Request` sends `notFilled` |
| `before-day-one-review-rounds` | `completed` | in each BeforeDayOne, loop `reviewRounds` taken 2 time(s), then `roundsSpent`, on the route of `completed` |
| `before-day-one-prepared` | `completed` | in each BeforeDayOne, `ReviewWelcome` sends `approved`, on the route of `completed` |

Notes:
- path complete-request-completed dropped: not realizable by the generated data (CheckRequest sends complete, not incomplete)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `offer-withdrawn` | Who reports that the offer is withdrawn, and where, before day one? | Only People Ops, through a separate cancellation that can be raised at any time before day one (a hiring manager who learns of the withdrawal tells People Ops). The text says "cancelled if the offer is withdrawn at any point before day one" but not who reports it; a separate route honours "at any point", including while nobody has a step open, and a team being unable to do its task is not an offer withdrawal. | assume | BeforeDayOne/WatchOffer, open beside the preparation until day one: withdrawn fails the child, and Onboarding/Prepare childFailed goes to RecordCancellation, which ends cancelled; also ReturnRequest, before the request is complete |
| `teams-after-move` | When the Head of People moves the start date, which teams confirm again? | Only the teams that had not confirmed. Confirmations already given (asset tag, desk number, contract registration) stand, and those teams are just told the new date. The text says only that "the process continues with the new date"; not redoing finished work is common practice, not text. | fact | BeforeDayOne/Teams skipIf spares the confirmed teams; TellTeams has them told the new date |
| `review-late` | What if the manager has not answered the email review three working days before the start date? | People Ops sends it as it stands and tells the manager. The text fixes the send date ("goes out three working days before the start date") and already uses this fallback when review runs past two rounds, so the date should not be held up by a silent manager. | assume | BeforeDayOne/ReviewWelcome deadline at sendBy, sendDue to SendAsItStands |
| `buddy-unavailable` | What happens when the buddy cannot meet the new hire on day one? | People Ops assigns another buddy from the team. The text does this when none was named ("People Ops assigns one from the team"), and it cancels only "if the offer is withdrawn", so an unavailable buddy must not cancel the onboarding. Applying the reassignment to this case is practice, not text. | fact | Onboarding/MeetBuddy unavailable to AssignBuddy |
| `no-survey` | What happens when the new hire declines the survey, or the needed follow-up is not held? | People Ops asks again, and the onboarding stays open, not cancelled, until the survey is in and any needed follow-up is held. The text says "the onboarding is complete when the survey is in and, if needed, the follow-up is held", and cancellation is only for a withdrawn offer before day one. Sending reminders is practice, not text. | fact | Onboarding/Survey noSurvey to RemindSurvey and back; FollowUp reopens until held |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The withdrawal is watched from the complete request to day one; before that only People Ops, holding a returned request, can cancel: The watch ends on the start date, which only a complete request gives. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- The email going out three working days before the start date (when approved earlier) and the survey at the end of the week are said in the forms, not timed: A pure wait with no one to answer cannot be expressed. (source: "The welcome email goes out three working days before the start date")
- IT trying again the next working day is an instruction in the reopened form: A pure wait with no one to answer cannot be expressed. (source: "waiting means IT tries again the next working day")
- The escalation opens once every unconfirmed team has reached the deadline or stopped, and by the engine, not by a People Ops step: The deadline is on each team's open form; the join sees the children's ends. (source: "People Ops escalates to the Head of People")
- The buddy, the manager and the new hire are addressed as roles: A form cannot be addressed to the one person named in the request; the message names them. (source: "the buddy (named by the manager in the request)")
- A withdrawal, and the Head of People cancelling, end the child BeforeDayOne as failed, which the parent routes to cancelled; an engine failure in that child would end cancelled too: Only a failed child stops its sibling at once; a join on another end waits for every child. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- The generated paths through BeforeDayOne stop at the forms of IT, Facilities and Payroll (NOT ENDED): The path generator answers a child's forms but not those of a child's own children. The nesting is kept: the owner asks for a cancellation open during all of the preparation, which itself spawns the three teams. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- If the Head of People moves the start date only after the old one has passed, the watch for a withdrawal has already ended: The watch checks for a moved date when the old date comes; it cannot wait on its sibling. (source: "the process continues with the new date")

## Assumptions and ambiguities

- Working days are Monday to Friday, counted in UTC, holidays ignored: The source gives no calendar. (source: "five working days before the start date")
- The signed contract may be given when the run starts: The source says it may be attached but not by whom. (source: "if it is not attached")
- The deadline is passed at the start (UTC) of the fifth working day before the start date: The source gives no hour. (source: "has not confirmed five working days before the start date")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2533 lines of JSON; 3 process(es), 36 leaves (0 agent), 40 states with composites;
- library: 21 generated files, 8021 lines; 11 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor Person
  participant BeforeDayOne as BeforeDayOne
  participant Shared as Run's shared data
  participant TeamPreparation as TeamPreparation
  Onboarding->>Person: Request: asks request
  Person-->>Onboarding: answers request
  Onboarding->>Person: ReturnRequest: asks returnRequest
  Person-->>Onboarding: answers returnRequest
  loop each item of ["preparation", "cancellation"]
    Onboarding->>+BeforeDayOne: Prepare spawns BeforeDayOne (track, newHire, jobRole, team, startDate, laptop, contractFile, confirmWorkingDays, sendWorkingDays)
      BeforeDayOne->>Shared: RecordDates writes arrival/*.md
      BeforeDayOne->>Person: WatchOffer: asks watchOffer
      Person-->>BeforeDayOne: answers watchOffer
      Shared-->>BeforeDayOne: Teams reads choices/contract-payroll.md
      Shared-->>BeforeDayOne: Teams reads choices/laptop-it.md
      Shared-->>BeforeDayOne: Teams reads teams/*.md
      loop each item of ["it", "facilities", "payroll"]
        BeforeDayOne->>+TeamPreparation: Teams spawns TeamPreparation (owner, newHire, jobRole, team, startDate, confirmBy, laptop, contractFile)
          TeamPreparation->>Person: Equip: asks equip
          Person-->>TeamPreparation: answers equip
          TeamPreparation->>Person: PrepareDesk: asks prepareDesk
          Person-->>TeamPreparation: answers prepareDesk
          TeamPreparation->>Person: RegisterContract: asks registerContract
          Person-->>TeamPreparation: answers registerContract
          TeamPreparation->>Shared: Publish writes teams/*.md
          TeamPreparation->>Person: PickLaptop: asks pickLaptop
          Person-->>TeamPreparation: answers pickLaptop
          TeamPreparation->>Person: AttachContract: asks attachContract
          Person-->>TeamPreparation: answers attachContract
          TeamPreparation->>Shared: KeepLaptop writes choices/laptop-*.md
          TeamPreparation->>Shared: KeepContract writes choices/contract-*.md
          Note over TeamPreparation: again: PrepareDesk —done→ Publish
          Note over TeamPreparation: again: RegisterContract —done→ Publish
          Note over TeamPreparation: again: PickLaptop —waitChosen→ Equip
          Note over TeamPreparation: again: KeepLaptop —kept→ Equip
          Note over TeamPreparation: again: KeepContract —contractKept→ RegisterContract
        TeamPreparation-->>-BeforeDayOne: unconfirmed | confirmed (Teams joins)
      end
      Shared-->>BeforeDayOne: CheckMoved reads arrival/preparation.md
      Shared-->>BeforeDayOne: CollectConfirmations reads teams/facilities.md
      Shared-->>BeforeDayOne: CollectConfirmations reads teams/it.md
      Shared-->>BeforeDayOne: CollectConfirmations reads teams/payroll.md
      Shared-->>BeforeDayOne: ListConfirmed reads teams/facilities.md
      Shared-->>BeforeDayOne: ListConfirmed reads teams/it.md
      Shared-->>BeforeDayOne: ListConfirmed reads teams/payroll.md
      Note over BeforeDayOne: Welcome
      BeforeDayOne->>Person: WriteWelcome: asks writeWelcome
      Person-->>BeforeDayOne: answers writeWelcome
      Shared-->>BeforeDayOne: ComposeWelcome reads teams/facilities.md
      BeforeDayOne->>Person: ReviewWelcome: asks reviewWelcome
      Person-->>BeforeDayOne: answers reviewWelcome
      Note over BeforeDayOne: again: ReviewWelcome —changesAsked→ WriteWelcome
      BeforeDayOne->>Person: Escalate: asks escalate
      Person-->>BeforeDayOne: answers escalate
      BeforeDayOne->>Person: SendWelcome: asks sendWelcome
      Person-->>BeforeDayOne: answers sendWelcome
      BeforeDayOne->>Person: SendAsItStands: asks sendAsItStands
      Person-->>BeforeDayOne: answers sendAsItStands
      BeforeDayOne->>Person: TellTeams: asks tellTeams
      Person-->>BeforeDayOne: answers tellTeams
      Note over BeforeDayOne: again: CheckMoved —later→ WatchOffer
      Note over BeforeDayOne: again: Welcome —notReviewed→ SendAsItStands
      Note over BeforeDayOne: again: Welcome —sendDue→ SendAsItStands
      Note over BeforeDayOne: again: TellTeams —told→ RecordDates
    BeforeDayOne-->>-Onboarding: childFailed | failed | prepared (Prepare joins)
  end
  Onboarding->>Person: CompleteRequest: asks completeRequest
  Person-->>Onboarding: answers completeRequest
  Onboarding->>Person: AssignBuddy: asks assignBuddy
  Person-->>Onboarding: answers assignBuddy
  Onboarding->>Person: MeetBuddy: asks meetBuddy
  Person-->>Onboarding: answers meetBuddy
  Onboarding->>Person: Survey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: RemindSurvey: asks remindSurvey
  Person-->>Onboarding: answers remindSurvey
  Onboarding->>Person: FollowUp: asks followUp
  Person-->>Onboarding: answers followUp
  Note over Onboarding: again: CheckRequest —incomplete→ ReturnRequest
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: again: CompleteRequest —notCompleted→ ReturnRequest
  Note over Onboarding: again: AssignBuddy —assigned→ MeetBuddy
  Note over Onboarding: again: MeetBuddy —unavailable→ AssignBuddy
  Note over Onboarding: again: RemindSurvey —reminded→ Survey
```

