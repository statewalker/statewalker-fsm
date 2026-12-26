# RESULT: New hire onboarding

`Onboarding` (root) spawns `Preparation` four times at once: IT, Facilities, Payroll, and the watch on the confirmation deadline. No code: every leaf is an events table; one agent state (`WriteEmail`).

## Checks

- validate: 3 runs by hand (the third `valid:`, no warnings), and once more in each static or full check.
- `check.sh --mapping`: 2 (`MAPPING.md: ok`). `check.sh --static`: 2.
- `check.sh` with runs: 4. Two full scripted checks (the first 10 of 10 paths `PASS`, the last 11 of 11), one dry run (2 of 2), one with the real agent (1 of 1). 8 `check.sh` runs in all.
- Last full scripted check: `logs/check/summary.txt`; sequence diagram: `logs/check/sequence.md`; real run: `logs/check/summary-claude-real-onboarding.txt`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `complete` | `smoke` (rating 2, follow-up held), `own-moved-as-is` (rating 3, no follow-up), `real-onboarding` |
| `cancelled` by the Head of People | `own-head-cancels`, `own-wait-for-stock` |
| `cancelled`, offer withdrawn | `own-withdrawn-prepare`, `own-withdrawn-hold`, `gen-cancelled-1` (the manager declines the request). From `ArrivalDetails`, `ReviewEmail`, `SendEmail` and `WaitDayOne`: layer 2's cases only; each is the same rule on a form of its own, routed to the same end |
| `incomplete` | `own-incomplete` (survey declined). Follow-up declined: layer 2's cases only |
| `checkFailed`, `failed` (engine) | `own-check-failed`, `own-failed` |
| request returned and completed | `smoke`, `gen-cancelled-2` |
| laptop out of stock, other model | `smoke` |
| laptop out of stock, wait | `own-wait-for-stock` up to the armed timer; the timer firing (`nextWorkingDay`) is shown by the routes layer only, since it takes a real day |
| contract missing, People Ops asked | `smoke` |
| deadline passed, date moved | `own-moved-as-is` (the email carries the new date) |
| two rounds of changes, then as it stands | `own-moved-as-is` (`manager-notice.md`), a `cases.json` case per side of the bound |
| a team, or the Head of People, not deciding yet | `own-moved-as-is`, `own-wait-for-stock` |

`smoke.json` was taken over: the generated one answered the "offer withdrawn" forms (which are to stay open), left the start date out and rated 0. The `own-*` paths were written by hand, against the skill's "write no path files from scratch", because the generators reach only `cancelled` here (see Contested, proof). They use a start date in the past (2026-01-12), so that every timer fires at once, or a far one (2099-03-16), so that none does.

## Real agent

`paths/real-onboarding.json` (the smoke path): the dry run passed, then the real run with claude ended on `complete`, as expected, on its first try. `WriteEmail` was called twice, each accepted by its check without a `revise`: the first version, then the one with the manager's change ("Say that lunch on Monday is with the whole team.").

The email gives the start time, the desk number, the reception contact and, under "Your first week", the five schedule lines as given. The second version added one line, "Lunch on Monday is with the whole team.". Unlike the stand-in, it has a subject line and a friendlier text; it states no fact the variables lack.

This run covers one route. The real agent was not tried on a second round of changes or on a note that contradicts a fact of the record.

## Owner answers (`logs/owner-1.json`)

| question | answer | followed in |
| --- | --- | --- |
| rounds | the manager sees the email a third time; a third request goes as it stands (the owner marks it an assumption) | `ReviewEmail` `acceptedAsIs` |
| survey | no survey, or no follow-up when needed: `incomplete` | `Survey`, `FollowUp` |
| teams | a team that cannot confirm keeps its request open; only the deadline escalates | `notYet` |

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "three/five working days before" | Monday to Friday, no public holidays, from 00:00 UTC | the source names no calendar and no time zone |
| "At the end of the week" | the Friday of the start week, 15:00 UTC | the last working day |
| "the next working day" | from 00:00 UTC of it | as above |
| "People Ops writes the welcome email: start time, …" | People Ops gives the start time, the reception contact and the schedule in a form (`ArrivalDetails`), an agent writes for them | nobody else in the source gives these facts |
| "The welcome email goes out" | People Ops sends it and confirms (`SendEmail`) | the source names no email system |
| "tells the manager" | `manager-notice.md`, which People Ops sends with the email | a notice, not a step |
| a missing start date | one that is not written YYYY-MM-DD counts as missing | the dates are computed from it |
| "if it is not attached" | the signed contract is an optional link or path in the request | the request form names no place for it |
| the manager declines the review | the email goes without approval and they are told | the source lets it go unapproved after two rounds |
| the manager declines the laptop choice | counts as waiting | the other model was not picked |
| the Head of People declines to decide | asked again | the source gives them two answers only |
| no buddy assigned, or no meeting | on to the survey, `buddyMet` false | completion depends on the survey and follow-up only |
| who reports a withdrawn offer | People Ops (the manager on their own request form) | the checklist's owner |
| "moves the start date" | the teams' open requests are kept; the forms already open still show the old date | restarting would lose their work |

Roles are the source's. No role was invented.

## Outside resources

The laptop order, the accounts, the badge, payroll and email are systems people act in and report on through forms: no fakes. The contract file is a link the request carries.

## Departures

- "At any point before day one": the withdrawal has no form while the agent writes the email (minutes); `ReviewEmail`, just after, takes it.
- In `Prepare` and `ReviewEmail`, declining the withdrawal form closes it for that visit (see Contested, DECLINE).

## Contested

| finding | reason |
| --- | --- |
| `IMPURE` on `PlanDates`, `PlanDeadline` | they read no clock: `timestamp(...)` parses the start date, as `tables.md` recommends |
| `IMPURE` on `PlanRetry` | it reads `state.enteredAt`, stored with the visit, so evaluating it again gives the same value. No other expression can give "the next working day" |
| `GAP`, `SET FAILS` on `PlanDates`, `PlanDeadline` | their cases use a start date of "" or "x"; `CheckRequest` and `Escalate` let only YYYY-MM-DD through |
| `SET FAILS` on `ChooseLaptop` | its cases use a laptop other than Mac or Linux, which the request form refuses |
| `DECLINE` on `Prepare` | taking the decline would leave the state and cancel the teams' running work; the form's rules test only its status, so the engine does not ask again and the run goes on |
| `proof: Onboarding 1/5, Preparation 1/2` | the proof counts an `at` timer's event as unproved, so no end behind one can pass; and the walk stops at `CheckRequest:accepted` because hand cases are dropped once 40 generated ones exist. The paths above run every end |
| shared checker's `NO CASE`, `GAP`, `UNREACHED` on timer states | a timer's rule is `"when": "false"` by the skill's own instruction (`waits.md`) |
| `AMBIGUOUS` between `own-head-cancels` and `own-wait-for-stock` | their root routes are the same; they differ inside the children, which a route check in the root does not see. Read in the logs: `ChooseLaptop -wait-> PlanRetry -planned-> WaitForStock`, armed for Monday 28 December 2026 on a Saturday |
| shared checker's `READ BEFORE WRITE` on `Prepare` | the children write those files while `Prepare` is active; the reads are guarded |
