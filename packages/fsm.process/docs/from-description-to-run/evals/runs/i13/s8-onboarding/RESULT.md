# RESULT: New hire onboarding → `Onboarding`

Library: `processes/` — `Onboarding` (root), `ItSetup`, `FacilitiesSetup`, `PayrollSetup` (the three teams, spawned at once). Mapping: `MAPPING.md`. The chart and path files were written by the two generators in `tools/` (kept for reference; the JSON files are the source of truth).

## check.sh (scripted, `logs/check/summary.txt`)

```
PASS       escalate-cancel (cancelled)
PASS       escalate-move (completed)
PASS       first-week-declines (notCompleted)
PASS       happy (completed)
PASS       incomplete-request (completed)
PASS       it-stock-other (completed)
PASS       it-stock-wait (completed)
PASS       request-declined (cancelled)
PASS       review-changes (completed)
PASS       review-limit (completed)
PASS       team-declined (cancelled)
PASS       welcome-check-fails (checkFailed)
PASS       welcome-check-once (completed)
PASS       withdraw-children (cancelled)
PASS       withdraw-wait (cancelled)
```

No `AMBIGUOUS` line.

| Path | Shows |
| --- | --- |
| happy | the main chain: request complete with buddy and contract, three teams confirm, email approved, sent, buddy met, rating 4 |
| incomplete-request | request loop (the same incomplete answer twice, then complete); contract missing → People Ops gives it; no buddy → assigned; rating 2 → follow-up held |
| it-stock-other | laptop out of stock → manager picks the other model; IT confirms without an asset tag twice (asked until given) |
| it-stock-wait | out of stock → stock choice declined (= wait) → one working day → IT confirms |
| escalate-move | IT late → Head of People moves without a date twice, then to 2027-01-25; only IT restarts; email carries the new date |
| escalate-cancel | IT late → Head of People cancels |
| request-declined | the manager declines the request |
| team-declined | Facilities declines → cancelled, `declinedTeam: facilities` |
| withdraw-children | offer withdrawn while the teams work |
| withdraw-wait | review declined (→ sent as it stands), then offer withdrawn during the wait for the send date |
| review-changes | changes without text twice (asked until given), then a change the stand-in ignores once (check: unchanged → fix), then approve |
| review-limit | two rounds of changes: the second goes unapplied, the email goes as it stands, `manager-notice.md` tells the manager |
| welcome-check-once | the welcome check fails once (desk number missing), then passes |
| welcome-check-fails | the welcome check fails three times → `checkFailed` |
| first-week-declines | no buddy, People Ops declines assigning one (on without), the new hire declines the survey → `notCompleted` |

## Real agent (`logs/check/summary-claude-real-review-changes.txt`)

```
PASS       real-review-changes (completed)
  agent    agent.WriteWelcome.1.json: claude
  agent    agent.WriteWelcome.2.json: claude
```

Path `paths/real-review-changes.json`: the manager asks for a change the inputs do not suggest ("Tell her to use the parking garage entrance on Elm Street"), then approves. The only agent state is `WriteWelcome`; it changes no outside system.

- Route: `WriteWelcome -drafted-> ReviewWelcome -changes-> WriteWelcome -drafted-> ReviewWelcome -approve-> … Done`. The real agent passed the check on both visits: it took no `fix` loop (the stand-in's paths `welcome-check-once`, `welcome-check-fails`, `review-changes` test it).
- `outbox/welcome.md` (read in full): start date `2027-01-18` and time `09:00`, desk `D-12`, "At reception, ask for: People Operations", a `## First week` section with Monday–Friday each marked as a proposal the manager will confirm, and the Elm Street parking entrance added (twice: the first-day list and Monday). It also names the buddy and the Mac laptop, both from its inputs. Nothing from the fake's mechanics leaks in.
- It went the stand-in's way except that it applied the change at once (the stand-in ignores "parking" once on purpose).

## Runs it took

- `validate`: 2 run by hand (`logs/01-validate-chart.txt`: P1 only; `logs/02-validate.txt`: valid, no warnings), plus the one inside each `check.sh`.
- `check.sh`: 4 (happy alone; all 15 paths; the real path with stand-ins; the real path with `claude`). Every run passed at the first attempt.

## Outside resources and their fakes

| Resource | In the run |
| --- | --- |
| mail system (the welcome email) | an output file `outbox/welcome.md` (`To:` the new hire); nothing is sent |
| laptop ordering, accounts, badge, desk, payroll system | done by the teams outside the run, reported through their forms (`itOrder`, `badgeDesk`, `register`) |
| the signed contract file | a reference (name or link) in the request, or given by People Ops (`askContract`); not read |
| a working-day calendar | none: Mon–Fri counting, no holidays |
| who to ask for at reception, start time | start parameters `receptionContact` (default "People Operations"), `startTime` (default "09:00") |

No `fixtures/`: no step reads or changes an outside system.

## Ambiguities and decisions

- **Dates.** The start date comes from the manager's form, so it cannot be a `$NOW+<ms>` start parameter. Dates are mapped onto run time: `t0` (when the request was completed) + working days from `today` (parameter; default the date of `t0`) to the date × `workingDayMs` (default one day). Tests use `today: 2027-01-04` (Monday), start `2027-01-18` (10 working days) and `workingDayMs` 1000–3000. With the defaults, deadlines count from the moment the request was completed, not from midnight.
- **"Five working days before"** is a deadline on the join only; teams confirming after it but before the Head answers still go through `Escalate`. After a move, only the teams with no confirmation in the shared data start again (their running child was cancelled when `Prepare` was left).
- **"At most two rounds"**: two review rounds. The first "changes" is applied; the second is not: the email goes as it stands, the changes in `pendingChanges` and `manager-notice.md`. (Another reading allows two applied revisions and a third review.)
- **Review declined** → sent as it stands, manager told ("because the review was declined").
- **"tells the manager"**: an output file `manager-notice.md`, not a form.
- **Approved after the send date**: the email goes at once.
- **Missing fields**: name, role, team, start date, laptop (the source's list); a start date that is not `YYYY-MM-DD` counts as missing. Buddy and contract may be empty (they have their own fallbacks).
- **People Ops' check of the request** is code (the `Request` trigger), not a People Ops form: it is mechanical.
- **Stock choice declined** = wait (`stockDecision: "declined"`): the choice that changes nothing. The explicit `wait` choice takes the same route and is not run on its own path.
- **A team declining** (IT, Facilities, Payroll, or People Ops not providing the contract) → cancelled, `status: teamDeclined`. Only the Facilities decline has a path; the others share the route and the variables.
- **"Offer withdrawn at any point before day one"**: withdraw forms on `Prepare`, `WriteWelcome` (an agent leaf with a handler that only opens the form), `ReviewWelcome`, `AwaitSend`, `AwaitDayOne`; the request is withdrawn by declining it, the Head's form by `cancel`. Paths: `withdraw-children` (children running), `withdraw-wait` (timer). `withdrawWelcome`, `withdrawReview`, `withdrawDayOne` are untested (same route).
- **Declines after day one** get a new end `notCompleted` (the source's only cancel is limited to before day one): survey and follow-up declined (the follow-up decline and a follow-up answered "reject" are untested, same end, `missing: followUp`). Buddy assignment declined or meeting not confirmed → go on (`buddyMet: false`): the completion rule does not need the meeting. `MeetBuddy` not confirmed is untested (same route as `AssignBuddy:noBuddy`).
- **Head of People declining** = cancel (`headCancelled`), untested on its own.
- **"the end of the week"** = start date + 4 working days.

## Untested

- `WriteWelcome` `failed` and `timedOut` (root ends on them): no honest input makes the agent fail; the timeout is a guard.
- `childFailed`: the children have forms and code only and cannot fail honestly; the route is not drawn (a child failure fails the root).
- The real agent took no check loop; the stand-in's paths test it.
