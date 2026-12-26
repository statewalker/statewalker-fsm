# RESULT

**Unverified**: 2 process(es) compiled by the D compiler from `model.json` (2437 lines) into 22 files (8003 lines). 1 generated path(s) pass; 13 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Onboarding, TeamPreparation
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Onboarding 67 pairs, 27 covering routes; TeamPreparation 23 pairs, 11 covering routes; 9 ms)
cases: ok (34 table leaves, 8164 cases, 45 from cases.json; 282 ms)
  paths-needed: 29 crossings, 16 covered, 13 no path checks; keep 3 of 14 paths: change-rounds-bound, closed, complete-request-completed
  NEEDED      Onboarding: file escalation.md (Escalate → HeadDecision): no path checks it where it is used
  NEEDED      Onboarding: parameter owner of TeamPreparation (Prepare → TeamPreparation/TakeBrief, TeamPreparation/Publish): no path checks it where it is used
  NEEDED      Onboarding: parameter newHire of TeamPreparation (Prepare → TeamPreparation/TakeBrief, TeamPreparation/Equip, TeamPreparation/ChooseLaptop, TeamPreparation/PrepareDesk, TeamPreparation/AskContract, TeamPreparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter role of TeamPreparation (Prepare → TeamPreparation/Equip, TeamPreparation/PrepareDesk, TeamPreparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter team of TeamPreparation (Prepare → TeamPreparation/Equip, TeamPreparation/PrepareDesk, TeamPreparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter startDate of TeamPreparation (Prepare → TeamPreparation/TakeBrief, TeamPreparation/Equip, TeamPreparation/PrepareDesk, TeamPreparation/RegisterContract): no path checks it where it is used
  NEEDED      Onboarding: parameter laptop of TeamPreparation (Prepare → TeamPreparation/TakeBrief): no path checks it where it is used
  NEEDED      Onboarding: parameter contractFile of TeamPreparation (Prepare → TeamPreparation/TakeBrief): no path checks it where it is used
  NEEDED      TeamPreparation: var workOwner (TakeBrief → ByTeam): no path checks it where it is used
  NEEDED      TeamPreparation: var laptopToOrder (TakeBrief, ChooseLaptop → Equip, ChooseLaptop): no path checks it where it is used
  NEEDED      TeamPreparation: var orderNote (TakeBrief, ChooseLaptop → Equip): no path checks it where it is used
  NEEDED      TeamPreparation: var contract (TakeBrief, AskContract → ByTeam, RegisterContract): no path checks it where it is used
  NEEDED      TeamPreparation: var confirmation (Equip, PrepareDesk, RegisterContract → Publish): no path checks it where it is used
NOT ENDED  cancelled (expected cancelled; it waits on a form: form equip (root.1/Equip/equip) is open and the path has no answer left for it;form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: TeamPreparation/Equip (running, TeamPreparation)
      open: root.1/Equip/equip  Order a Mac laptop and create the accounts (email, chat, code hosting) for Ada Moreau (Data engineer, Platform), starting 2031-03-03. 
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  change-rounds-bound (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  chase-survey-survey-chased (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  closed (expected closed; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  complete-request-completed (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  complete-request-request-declined (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  complete (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
PASS       offer-at-request-cancelled (cancelled)
NOT ENDED  offer-at-request-offer-stands (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  offer-at-review-cancelled (expected cancelled; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  offer-at-review-offer-stands (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  take-over-meeting-meeting-skipped (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  take-over-meeting-met-by-people-ops (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
NOT ENDED  take-over-meeting-reassigned (expected complete; it waits on a form: form prepareDesk (root.2/PrepareDesk/prepareDesk) is open and the path has no answer left for it;form askContract (root.3/AskContract/askContract) is open and the path has no answer left for it)
    status: running
    root: Onboarding/Prepare (running, Onboarding)
    root.1: - (completed, TeamPreparation)
    root.2: TeamPreparation/PrepareDesk (running, TeamPreparation)
      open: root.2/PrepareDesk/prepareDesk  Prepare the badge and the desk for Ada Moreau (Data engineer, Platform), starting 2031-03-03.
    root.3: TeamPreparation/AskContract (running, TeamPreparation)
      open: root.3/AskContract/askContract  Payroll needs the signed contract file of Ada Moreau: it is not attached.
  unproved  Onboarding: 65 of 67 pair(s) no path's trace takes, each on a covering route: Request:requested, CheckRequest:incomplete, CheckRequest:complete, OfferAtRequest:offerStands, OfferAtRequest:reask, ReturnRequest:returned, ReturnRequest:cancelled, ReturnRequest:reask, Prepare:allConfirmed, Prepare:teamMissing, Prepare:childFailed, CompleteRequest:completed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `complete` | `complete` | the shortest route to the end `complete` |
| `closed` | `closed` | the shortest route to the end `closed` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `change-rounds-bound` | `complete` | loop `changeRounds` taken 2 time(s), then `roundsSpent` |
| `offer-at-request-offer-stands` | `complete` | `OfferAtRequest` sends `offerStands` back to `Request` twice, the second round with the same answers |
| `complete-request-completed` | `complete` | `CompleteRequest` sends `completed` back to `CheckRequest` twice, the second round with the same answers |
| `complete-request-request-declined` | `complete` | `CompleteRequest` sends `requestDeclined` back to `OfferAtRequest` once |
| `offer-at-review-offer-stands` | `complete` | `OfferAtReview` sends `offerStands` back to `ReviewEmail` twice, the second round with the same answers |
| `take-over-meeting-reassigned` | `complete` | `TakeOverMeeting` sends `reassigned` back to `MeetHire` twice, the second round with the same answers |
| `take-over-meeting-met-by-people-ops` | `complete` | `TakeOverMeeting` sends `metByPeopleOps` back to `Survey` once |
| `take-over-meeting-meeting-skipped` | `complete` | `TakeOverMeeting` sends `meetingSkipped` back to `Survey` once |
| `chase-survey-survey-chased` | `complete` | `ChaseSurvey` sends `surveyChased` back to `Survey` twice, the second round with the same answers |
| `offer-at-request-cancelled` | `cancelled` | `OfferAtRequest` sends `cancelled` |
| `offer-at-review-cancelled` | `cancelled` | `OfferAtReview` sends `cancelled` |

Notes:
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read
- no writer of buddy before it is read
- no writer of newHire before it is read
- no writer of role before it is read
- no writer of team before it is read
- no writer of startDate before it is read
- no writer of laptop before it is read

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `teamRefuses` | What happens when a team (IT, Facilities, Payroll) says it cannot do its part, before the five-day limit? | Escalate to the Head of People, as for a missing confirmation, and do it as soon as the team says it cannot do its part rather than waiting for the five-day mark. The Head of People moves the start date or cancels, as in step 4. The text only covers a missing confirmation, so this extends it: early escalation leaves the most time to protect the start date. An out-of-stock laptop or a missing contract file is not a refusal; follow step 2 for those. | assume | TeamPreparation: a refusal ends notConfirmed at once; Onboarding: Prepare teamMissing, OfferAtEscalation, Escalate, HeadDecision |
| `afterMove` | When the Head of People moves the start date, which teams work again? | Only the teams that had not confirmed. Confirmations already given stand, since the text says "the process continues with the new date", not that it restarts. In practice all teams are told the new date, and the welcome email and the three-day and five-day deadlines are worked out from it. | assume | Prepare spawn.skipIf and confirmBy (from the new startDate); TellTeams |
| `afterDayOne` | From day one on, what happens when the buddy does not meet the new hire, or the survey or follow-up is refused? The source names no end for it. | People Ops takes over the step. The onboarding is not cancelled, because the text cancels only for an offer withdrawn "before day one". If the buddy does not meet the new hire, People Ops assigns another or meets them itself. If the survey or follow-up is refused, People Ops chases it, and if it is still refused, records that and closes the onboarding so it does not stay open forever. | assume | TakeOverMeeting, ChaseSurvey, FollowUp, RecordRefusal and the end closed |
| `offerWithdrawn` | Who records that the offer is withdrawn before day one? | People Ops only, and they must be able to record it at any point before day one, not just when sending the welcome email. In practice People Ops owns the offer; the manager or anyone else who hears of a withdrawal tells People Ops. A team declining its task must not count as a withdrawal, because it may only mean the team cannot do its part. The text says when the onboarding is cancelled but not who records it. | assume | OfferAtRequest, OfferAtEscalation, OfferAtReview, SendEmail, TakeOverMeeting and the declines of People Ops forms before day one; the rest in departures |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The three teams are three routes of one child process. The generated paths answer every child along one route, so a path through Prepare lacks the other teams' answers: a finding there is about the generated path.: A spawn starts one process per item, and the teams' work differs; giving them one common form would lose the asset tag, desk number and contract steps. (source: "each owned by a different team")
- Waiting for a date is an instruction in a form: IT trying again the next working day, sending the email on its day, meeting on day one, the survey at the end of the week. The form opens at once.: The model has no pure wait with no one to answer. (source: "waiting means IT tries again the next working day")
- People Ops records a withdrawn offer at the steps they hold before day one, and at a check when the manager, a team or the buddy declines; not while another role's form is simply open.: The model has no event that stops the run from any step. (source: "The onboarding is cancelled if the offer is withdrawn at any point before day one")
- The buddy, the manager and the new hire are addressed as roles; the buddy form names the person.: A form addresses a role, not one particular person. (source: "the buddy (named by the manager in the request) meets the new hire")

## Assumptions and ambiguities

- The signed contract file is a start parameter, empty when not attached.: The request does not list it, and the source does not say where it is attached. (source: "Payroll needs the signed contract file")
- Working days are Monday to Friday, public holidays not counted out; the limit falls at 00:00 UTC of its day, and the start date is a working day.: The source gives no calendar. (source: "five working days before the start date")
- An unconfirmed team starts its part again after the start date moves, from the original laptop choice and contract parameter.: A new date starts a new visit of the teams that had not confirmed. (source: "the process continues with the new date")
- If People Ops declines to take over the day-one meeting, the onboarding goes on to the survey.: The owner says it is not cancelled from day one on, and names no other route. (source: "the buddy (named by the manager in the request) meets the new hire")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 2437 lines of JSON; 2 process(es), 34 leaves (0 agent), 37 states with composites;
- library: 22 generated files, 8003 lines; 14 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Onboarding
sequenceDiagram
  participant Onboarding as Onboarding
  actor Person
  participant Shared as Run's shared data
  participant TeamPreparation as TeamPreparation
  Onboarding->>Person: Request: asks request
  Person-->>Onboarding: answers request
  Onboarding->>Person: OfferAtRequest: asks offerAtRequest
  Person-->>Onboarding: answers offerAtRequest
  Onboarding->>Person: ReturnRequest: asks returnRequest
  Person-->>Onboarding: answers returnRequest
  Shared-->>Onboarding: Prepare reads teams/*.md
  loop each item of ["it", "facilities", "payroll"]
    Onboarding->>+TeamPreparation: Prepare spawns TeamPreparation (owner, newHire, role, team, startDate, laptop, contractFile, confirmBy)
      TeamPreparation->>Person: Equip: asks equip
      Person-->>TeamPreparation: answers equip
      TeamPreparation->>Person: PrepareDesk: asks prepareDesk
      Person-->>TeamPreparation: answers prepareDesk
      TeamPreparation->>Person: AskContract: asks askContract
      Person-->>TeamPreparation: answers askContract
      TeamPreparation->>Person: RegisterContract: asks registerContract
      Person-->>TeamPreparation: answers registerContract
      TeamPreparation->>Shared: Publish writes teams/*.md
      TeamPreparation->>Person: ChooseLaptop: asks chooseLaptop
      Person-->>TeamPreparation: answers chooseLaptop
      Note over TeamPreparation: again: PrepareDesk —deskReady→ Publish
      Note over TeamPreparation: again: AskContract —contractGiven→ RegisterContract
      Note over TeamPreparation: again: RegisterContract —registered→ Publish
      Note over TeamPreparation: again: ChooseLaptop —otherPicked→ Equip
      Note over TeamPreparation: again: ChooseLaptop —waitChosen→ Equip
    TeamPreparation-->>-Onboarding: notConfirmed | confirmed (Prepare joins)
  end
  Onboarding->>Person: CompleteRequest: asks completeRequest
  Person-->>Onboarding: answers completeRequest
  Note over Onboarding: WelcomeEmail
  Onboarding->>Person: WriteEmail: asks writeEmail
  Person-->>Onboarding: answers writeEmail
  Shared-->>Onboarding: ComposeEmail reads teams/facilities.md
  Onboarding->>Person: ReviewEmail: asks reviewEmail
  Person-->>Onboarding: answers reviewEmail
  Onboarding->>Person: ReviseEmail: asks reviseEmail
  Person-->>Onboarding: answers reviseEmail
  Onboarding->>Person: OfferAtReview: asks offerAtReview
  Person-->>Onboarding: answers offerAtReview
  Note over Onboarding: again: ReviseEmail —revised→ ComposeEmail
  Note over Onboarding: again: OfferAtReview —offerStands→ ReviewEmail
  Onboarding->>Person: OfferAtEscalation: asks offerAtEscalation
  Person-->>Onboarding: answers offerAtEscalation
  Onboarding->>Person: SendEmail: asks sendEmail
  Person-->>Onboarding: answers sendEmail
  Shared-->>Onboarding: Escalate reads teams/*.md
  Onboarding->>Person: HeadDecision: asks headDecision
  Person-->>Onboarding: answers headDecision
  Onboarding->>Person: AssignBuddy: asks assignBuddy
  Person-->>Onboarding: answers assignBuddy
  Onboarding->>Person: MeetHire: asks meetHire
  Person-->>Onboarding: answers meetHire
  Onboarding->>Person: Survey: asks survey
  Person-->>Onboarding: answers survey
  Onboarding->>Person: TakeOverMeeting: asks takeOverMeeting
  Person-->>Onboarding: answers takeOverMeeting
  Onboarding->>Person: ChaseSurvey: asks chaseSurvey
  Person-->>Onboarding: answers chaseSurvey
  Onboarding->>Person: FollowUp: asks followUp
  Person-->>Onboarding: answers followUp
  Note over Onboarding: again: OfferAtRequest —offerStands→ Request
  Note over Onboarding: again: CompleteRequest —completed→ CheckRequest
  Note over Onboarding: again: CompleteRequest —requestDeclined→ OfferAtRequest
  Note over Onboarding: again: TellManager —managerTold→ SendEmail
  Note over Onboarding: again: AssignBuddy —assigned→ MeetHire
  Note over Onboarding: again: TellTeams —teamsTold→ Prepare
  Note over Onboarding: again: TakeOverMeeting —reassigned→ MeetHire
  Note over Onboarding: again: TakeOverMeeting —metByPeopleOps→ Survey
  Note over Onboarding: again: TakeOverMeeting —meetingSkipped→ Survey
  Note over Onboarding: again: ChaseSurvey —surveyChased→ Survey
  Note over Onboarding: again: FollowUp —followUpRefused→ RecordRefusal
```

