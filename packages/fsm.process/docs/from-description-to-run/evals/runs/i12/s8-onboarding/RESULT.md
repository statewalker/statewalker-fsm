# RESULT: New hire onboarding → `Onboarding`

Library: `processes/Onboarding` (root: `Preparation` and `FirstWeek` composites), `processes/It`, `processes/Facilities`, `processes/Payroll` (spawned together by `Preparation/Prepare`). Mapping: `MAPPING.md`.

## check.sh (scripted, `logs/check/summary.txt`)

```
validate: ok; build: ok
PASS       decline-review (cancelled)
PASS       draft-check-failed (checkFailed)
PASS       draft-wrong-once (completed)
PASS       escalation-cancel (cancelled)
PASS       escalation-move (completed)
PASS       happy (completed)
PASS       it-other-model (completed)
PASS       request-incomplete (completed)
PASS       review-changes (completed)
PASS       review-limit (completed)
PASS       revise-wrong-once (completed)
PASS       survey-declined (abandoned)
PASS       team-declined (cancelled)
PASS       withdraw-before-send (cancelled)
PASS       withdraw-during-teams (cancelled)
```

15/15 PASS, no AMBIGUOUS.

| Path | What it covers |
| --- | --- |
| happy | buddy named, contract attached, all teams confirm, approve, rating 4; outbox email has the 4 required parts |
| request-incomplete | request returned twice with the same missing fields (note shown), then complete; contract missing → People Ops attaches it; no buddy → People Ops assigns; rating 2 → follow-up held |
| it-other-model | IT says ordered without an asset tag (asked again), then out of stock → manager takes the other model (linux); survey rating 7 twice (asked again), then 3 |
| escalation-move | IT out of stock → manager waits → `Wait:retry`; deadline passes → Head of People: a move to a date already too close (asked again), then a later date; `Prepare` re-entered, only IT re-spawned (`It: 2`, `Facilities: 1`, `Payroll: 1`) |
| escalation-cancel | no team confirms by the deadline → Head of People cancels (`status: cancelledByHead`) |
| withdraw-during-teams | offer withdrawn while the teams work (`withdrawPrep`) |
| withdraw-before-send | offer withdrawn while waiting to send the email (`withdrawSend`); no outbox file |
| review-changes | changes with empty text (asked again), then one round of changes (parking garage in the sent email), approve |
| review-limit | the same changes twice, then a third request → sent as it stands, `manager-notice.md` names the change not applied |
| draft-wrong-once | stand-in leaves out the desk line once (team "Night Shift"); check sends it back |
| revise-wrong-once | the same, and again on the revision after the manager's changes (`tries` reset by the changes) |
| draft-check-failed | stand-in never writes the desk line (team "Ghost"); third failed check → `checkFailed`, `draftProblems` |
| decline-review | the manager declines the review form → `cancelled`, `status: declined:review` (stands for every declined form of `Preparation`) |
| team-declined | Facilities declines its form → child ends `declined` → `Prepare:teamDeclined` → `cancelled` |
| survey-declined | new hire declines the survey → `abandoned` (stands for every declined form of `FirstWeek`) |

## Real agent (`logs/check/summary-claude-real-review-changes.txt`)

```
PASS       real-review-changes (completed)
  agent    agent.Draft.1.json: claude
  agent    agent.Draft.2.json: claude
```

Path `real-review-changes`: the manager asks for a change the inputs do not suggest ("Mention the parking garage on level -2: the new hire drives in."), then approves. The real agent (Claude Code CLI) wrote two drafts; both passed the check the first time (it took no check loop: the stand-in paths test that loop). The sent email (`outbox/welcome.md`) has `Start time: 09:00`, `Desk: 4.17`, `At reception, ask for: Grace Hopper`, a `## First week` heading with Monday–Friday lines fitting the role, team, laptop and buddy, and a new paragraph: "Since you'll be driving in, please use the parking garage on level -2 of the building." It matches the outcome of `Draft`. Nothing of the test mechanics leaked into it. The only agent state is `Draft`, so the real path covers every agent state.

## Runs it took

- validate: 2 explicit (`logs/01-validate.txt`: P1 only; `logs/02-validate.txt`: valid) + 1 inside each of 6 `check.sh` runs; no validate failure after the code was written.
- check.sh: 6 runs (`logs/03`…`08`): #1 13/14 (a path-file error); #2 14/14; #3 hung on a path-file error (answers in the wrong order), stopped; #4 1/1; #5 real agent 1/1; #6 15/15.

## Outside resources and fakes

None needs a fake (`fixtures/` is absent): laptop ordering, accounts, badge and desk, payroll and email are people acting in their own systems, recorded by forms; the email "sent" is `outbox/welcome.md`, the manager's notice `manager-notice.md`. The signed contract is a file reference (`contractFile`) in the request, read by nobody in the run. Working days are computed in code (Mon–Fri when `dayMs` is one day; tests pass `dayMs: 2000` and count plain multiples).

## Ambiguities and decisions

- **Start date**: a form field of type integer (epoch ms, local midnight): the form schema has no date type, and paths can give a relative date only as a number (`"$NOW+…"`).
- **"Start time"**: not in the request; a parameter `startTime` (default `"09:00"`).
- **"Who to ask for at reception"**: the hiring manager (`managerName`, added to the request).
- **The contract "attached"**: an optional `contractFile` field of the request, passed to `Payroll`.
- **"at most two rounds"**: two rounds of changes are applied; a third request for changes is not applied, the email goes as it stands (the version the manager just saw), and `manager-notice.md` tells the manager.
- **"tries again the next working day"**: `It/Wait` for one `dayMs`, then IT's order form again (unbounded; the escalation deadline bounds it in time).
- **IT "confirms with the asset tag"**: an `ordered` answer without an asset tag is asked again.
- **Escalation**: checked only while a team has not confirmed; a move to a date whose five-working-day deadline already passed is asked again (it would escalate at once). Moving re-enters `Prepare`; teams already done are not re-spawned (same keys, same parameters); the IT child that was cancelled by leaving `Prepare` starts again.
- **"At the end of the week"**: when the new hire answers; no timer. The rating's top (5) is checked by the trigger (schema has no maximum).
- **Declines** (patterns.md "Declines"): every declined form of `Preparation` (request, escalation, review) and every withdraw form go to `cancelled` with `status` saying why; a team's declined form ends the child `declined`, read by `Prepare` as `teamDeclined:<team>` → `cancelled`. Declines after day one (buddy assignment, buddy meeting, survey, follow-up) go to a new end `abandoned`, since the source allows cancelling only before day one. One path per place: decline-review, team-declined, survey-declined; the other forms' declines are not run.
- **Roles**: `peopleOps`, `hiringManager`, `it`, `facilities`, `payroll`, `headOfPeople`, `buddy`, `newHire`.
- The People Ops check of the request is the `Request` trigger (no person's step).

## Not tested

- `Draft` `failed` and `timedOut` (routed to the root's end): no honest input makes the agent fail.
- `childFailed` (routed `Prepare` → out → root end): the children have only forms and code, no stand-in to fail.
- The withdraw form of `AwaitStart` (same route as `withdrawSend`, covered by withdraw-before-send).
- Declines of `It/AskManager`, `It/Accounts`, `Payroll/AskContract`, `Payroll/Register` (same route as Facilities' decline), and of `Request`, `Escalate`, `AssignBuddy`, `MeetBuddy` (reject included), `HoldFollowup` (same routes as the decline paths above).
- The real agent's own check loop: it passed the check on both drafts.
