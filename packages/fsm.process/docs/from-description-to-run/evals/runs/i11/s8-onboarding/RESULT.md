# RESULT — s8-onboarding

Library: `processes/` — root `Onboarding`, children `It`, `Facilities`, `Payroll` (spawned together by `Prepare`).
Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins, all paths) — `logs/check/summary.txt`, also `logs/08-check.txt`

```
validate: ok; build: ok
PASS       escalate-cancel (cancelled)
PASS       escalate-move (completed)
PASS       happy (completed)
PASS       it-out-of-stock-wait (completed)
PASS       it-switch-model (completed)
PASS       offer-withdrawn (cancelled)
PASS       request-incomplete-buddy-followup (completed)
PASS       review-limit (completed)
PASS       team-declined (cancelled)
PASS       welcome-check-bound (checkFailed)
PASS       welcome-check-once (completed)
```

No `AMBIGUOUS` line. 11/11 PASS.

| Path | What it covers |
| --- | --- |
| happy | every step once; buddy named; rating 4; contract attached; the email's contents and send date |
| request-incomplete-buddy-followup | request returned twice with the same gaps (loop 1, same answer twice), Facilities blank desk number twice (loop 10), contract missing → People Ops (`AskContract`), one review change round then approve, no buddy → `AssignBuddy`, rating 2 → `FollowUp` |
| it-out-of-stock-wait | out of stock → wait → next working day, twice with the same answer (loop 2), then "ready" without asset tag twice (loop 4) |
| it-switch-model | out of stock → other model (loop 3): `shared/teams/it.json` holds `linux` |
| escalate-move | IT silent five working days before start → Head of People; "move" without a date twice (loop 9), then a new date (loop 8); only IT is spawned again (`root.4`); the email carries the new date and send day |
| escalate-cancel | Head of People cancels → `cancelled`, `status: cancelledByHead` |
| offer-withdrawn | the manager declines the request form → `cancelled`, `status: withdrawn` |
| team-declined | Facilities declines in its child → `Prepare:cancelled`, `status: declinedBy:facilities` |
| review-limit | "changes" without text twice (loop 7), the same change twice (loop 6, same answer), a third request → `asItStands` → `manager-notice.md` |
| welcome-check-once | the agent's first draft misses the desk number (stand-in keyed by name "Wrong Once"), sent back once, then passes (loop 5) |
| welcome-check-bound | the draft never names the desk number ("Never Right") → `checkFailed` after three checks |

## Real agent (step 5b) — `logs/check/summary-claude.txt`, `logs/05..07-check-real.txt`

| Path | End | Agent states run by claude |
| --- | --- | --- |
| real-happy | PASS (completed) | WriteWelcome ×1 |
| real-revise | PASS (completed) | WriteWelcome ×2 (the manager asked to add the Elm Street parking entrance) |

What the files showed: `welcome.md` names the start date `2027-03-15`, `09:00`, desk `3.14`, "ask for Dana Reyes" at reception, a `## First-week schedule` with one line per day, Monday to Friday. On the first real run the buddy meeting was placed on Wednesday, while the source says day one: the prompt now says so, and the rerun puts "meet your buddy, Sam Ortiz" on Monday (the trigger does not check the weekday; it is a prompt rule only). The revision kept every item and added "**Parking:** the parking garage entrance is on Elm Street." The real agent never took the check loop (its drafts passed the first check): the check loop is tested by the stand-in only (`welcome-check-once`, `welcome-check-bound`).

## Runs it took

- `validate`: 3 standalone runs (1 with errors: `enum` on non-string properties), plus one inside each check.sh run.
- `check.sh`: 5 runs — 2 scripted full runs (both 11/11 PASS), 3 real-agent runs (real-happy twice, real-revise once).

## Outside resources and their fakes

| Resource | How the run treats it | Fake |
| --- | --- | --- |
| signed contract file | start parameter `contractFile` (path/link), or People Ops gives it in `AskContract`; Payroll is a person, nothing reads the file | none needed |
| mail system | `outbox/welcome-email.md` (to, send date, body) | none: output file |
| procurement / IT accounts | IT acts by hand and reports on the `setup` form | none (patterns.md: a person reporting back) |
| calendar | working days Mon–Fri, UTC; no holidays | test knobs `testToday` + `testDayMs` |
| no repository, tracker or fixture folder | — | `fixtures/` not used |

## Decisions where the source was ambiguous or silent

1. **Who checks the request** ("People Ops returns the request"): the `Request` trigger is People Ops' check; required items: name, role, team, start date (YYYY-MM-DD), laptop (mac/linux); the buddy is optional (step 5 allows none).
2. **Start time** is not in the request: a start parameter `startTime`, default `09:00`.
3. **"Who to ask for at reception"**: the hiring manager (start parameter `manager`). The buddy is not used because People Ops may only assign one on day one.
4. **"At most two rounds"**: the manager may ask for changes twice (each revised by the agent and reviewed again); a third request for changes is not applied: the email goes "as it stands" and `manager-notice.md` tells the manager (and quotes the request not applied).
5. **"Moves the start date"**: the new date must be later than the current one; teams that already confirmed are not asked again (their confirmations are kept in `shared/teams/*.json`); IT restarts its form (the earlier IT child is cancelled with the `Prepare` visit).
6. **Escalation timing**: only while a team is unconfirmed; checked in `Prepare` against start − 5 working days (08:00 UTC). If the date is already past on entry, escalation is immediate.
7. **"Waiting means IT tries again the next working day"**: `WaitNextDay` until the next Mon–Fri 08:00 UTC (test: `dayMs`), then the IT form opens again. Unbounded (a loop people drive).
8. **"Offer withdrawn at any point before day one"**: any decline of a form before day one → `cancelled` with `status`. While no form is open (waiting for the send date or day one), withdrawal is the run's Cancel (engine `cancel`, run control): not drawn, not tested.
9. **Declines with no end of their own** (patterns.md): a team's decline (`declinedBy:<team>`), the Head of People's decline (`escalationDeclined`), People Ops' decline of `AskContract`, a Payroll reject, and after day one the buddy (`buddyDidNotMeet`), People Ops (`buddyNotAssigned`, `followUpDeclined`) and the new hire's survey decline (`surveyDeclined`) all go to `cancelled`, the source's only non-success end. Tested: `offer-withdrawn` (root form), `team-declined` (child form). Untested declines, all to the same end: `Review` (status `withdrawn`), `Escalate`, `StockChoice`, `Setup`, `AskContract`, `Register`, `AssignBuddy`, `MeetNewHire`, `Survey`, `FollowUp`.
10. **"The buddy meets the new hire"**: an acknowledgement form addressed to `buddy`; a reject reads as a decline.
11. **End of the week**: the fifth working day from the start, 16:00 UTC.
12. **Badge**: the Facilities form confirms with the desk number once badge and desk are ready (no separate badge field: `validate` refuses `enum: [true]` on a boolean).
13. **Roles** named after the act: `manager`, `peopleOps`, `it`, `facilities`, `payroll`, `headOfPeople`, `buddy`, `newHire`.

## Untested

- The real-calendar branch of the date arithmetic (all paths use `testToday` + `testDayMs`).
- `WriteWelcome` `failed` / `timedOut` (routed to the root's end): no honest input makes the agent fail; it reads only variables.
- `childFailed` of `Prepare`: not drawn; the children have no agents, so only a code error could fail them (unrouted, it fails the root).
- The real agent taking the check loop: its drafts passed the first check.
- The weekday of the buddy meeting in `welcome.md` (a prompt rule; checked by hand on the real run).
