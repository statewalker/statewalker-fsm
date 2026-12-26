# RESULT — New hire onboarding

Library: `processes/Onboarding` (root), children `ItSetup`, `Facilities`, `Payroll`. Mapping: `MAPPING.md`.

## Runs

`logs/check/summary.txt` (scripted, every path):

```
PASS       long (completed)
PASS       main (completed)
PASS       overdue-moved (cancelled)
PASS       request-declined (cancelled)
PASS       survey-declined (notCompleted)
PASS       unconfirmed-stopped (cancelled)
PASS       welcome-bound (checkFailed)
PASS       withdraw-review (cancelled)
PASS       withdraw-teams (cancelled)
PASS       withdraw-welcome (cancelled)
```

`logs/check/summary-claude-real-main.txt` (the real agent, claude):

```
PASS       real-main (completed)
  agent    agent.Welcome.1.json: claude
  agent    agent.Welcome.2.json: claude
```

Counts: validate runs and check runs are totalled at the end of `LOG.md`.

## Paths and what each shows

| path | end | shows |
| --- | --- | --- |
| `main` | completed | the main chain, buddy named, rating 4 |
| `long` | completed | request returned twice (missing laptop), IT incomplete twice, out of stock → other model → out of stock → wait → retry, Facilities' desk of spaces twice, no contract → People Ops asked (spaces twice), welcome draft without the desk line revised once, manager without notes twice, two rounds of changes then a third → sent as it stands with `outbox/manager-notice.md`, no buddy → People Ops assigns (spaces twice), rating 2 → follow-up held |
| `overdue-moved` | cancelled | not confirmed five working days before → Head of People, move without a date twice, then moved → teams started again (6 children), then the offer withdrawn at the send wait (a timer) |
| `unconfirmed-stopped` | cancelled | Facilities declines → escalation → the Head cancels (`status` `cancelledByHead`) |
| `withdraw-teams` | cancelled | withdrawn while the three teams work (children) |
| `withdraw-welcome` | cancelled | withdrawn while the writer works (an agent) |
| `withdraw-review` | cancelled | withdrawn while the manager's review is open (a form) |
| `request-declined` | cancelled | the manager declines the request form (`status` `declined`) |
| `welcome-bound` | checkFailed | the welcome draft never has the desk line: `checkFailed` on the third check |
| `survey-declined` | notCompleted | the new hire declines the survey after day one |

Not driven by a path (listed, sharing a tested route):
- declines going to `Cancelled` like `request-declined`: the manager's review form, the Head's escalation form;
- the other withdraw forms: `withdrawRequest`, `withdrawEscalate`, `withdrawDayOne` (same trigger code as the tested ones, kinds form and timer covered);
- children ending `notConfirmed` like Facilities in `unconfirmed-stopped`: IT's order form, the manager's laptop choice, People Ops' contract form, Payroll's registration (reject or decline);
- `FollowUp` not held → `notCompleted` (`status` `followUpNotHeld`), sharing `survey-declined`'s end;
- `Meet` not confirmed (`notMet`) and `AssignBuddy` declined (`noBuddy`): the run goes on;
- `Welcome` `failed` (the root's `failed` end): no honest input makes the writer fail; untested.
- the `Welcome` check's "unchanged after the manager's notes" branch: the stand-in always applies notes; no honest key, untested.

## Outside resources and their fakes

| resource | how the run treats it |
| --- | --- |
| the signed offer | the run starts after it; its start date is the start parameter `startAt` (epoch ms) |
| the signed contract file | a reference given in the request (`contractFile`) or by People Ops; nobody reads it in the run, so no fake |
| the laptop order, accounts, badge, desk, payroll system | people acting in outside systems and reporting back through forms (people.md): no agent, no fake |
| the email system | `Send` writes `outbox/welcome-email.md` (to the new hire) and `outbox/manager-notice.md` (to the manager): what would be sent |

No `fixtures/` were needed.

## Ambiguities and decisions

- **Dates and test time.** The start date is in the manager's request, the Head of People gives a new one; waits.md only offers epoch-ms start parameters for dates. Decision: the request's `startDate` is optional and defaults to the offer's `startAt`; `workingDayMs` (default one day) is the length of a working day for every lead time, so paths shrink it to 1 s. A date the Head of People gives is absolute.
- **Working days**: at the default length Saturdays and Sundays are skipped; holidays are not known to the run.
- **"at most two rounds"**: read as two rounds of changes made; when the manager asks for changes a third time, the email goes as it stands (`acceptedAsIs`), the third notes kept in `remainingNotes` and named in `outbox/manager-notice.md`. A request for changes with no notes is asked again and is not a round.
- **The review ends after the send time**: the email then goes at once (the source says nothing of holding it).
- **Escalation causes**: a team not confirmed five working days before (`overdue`) and a team ending without confirming (a decline, `unconfirmed`) both go to the Head of People: a decline hands the work on (people.md), and the source's only other end is cancelling.
- **Moving the date**: back to `Teams`, which starts again only the teams with no result in the shared data; a confirmed team stays confirmed.
- **Cancel at any point before day one**: People Ops (assumed) records a withdrawn offer on a `withdraw<State>` form beside every leaf that stays open (`Request`, `Teams`, `Escalate`, `Welcome`, `Review`, `SendWait`, `DayOne`).
- **Declines**: before day one, a form's decline goes to `cancelled` (`status` `declined`) — the source's only non-success end; in a team's child it ends the child `notConfirmed` (escalation). After day one the source has no non-success end: a survey decline or a follow-up not held is a new end `notCompleted`; the buddy's meeting and People Ops' buddy assignment are not needed for completion, so their declines go on (`buddyMet` false).
- **Start time** (welcome email): a parameter `startTime`, default `09:00` (assumed).
- **Who to ask for at reception**: the buddy when the request names one, else "your hiring manager" (assumed: an unnamed buddy is assigned only on day one, after the email).
- **End of the week**: start date plus four working days.
- **Assumed roles** (Cast): People Ops checks the request, records a withdrawal, writes the welcome email (the agent).
- **withdraw-welcome**: the stand-in for the new hire "Noor Haddad" takes 4 s (`slowMs` in `scripted/welcome.json`) so the withdrawal can come while the writer works.

## Real agent

Path `real-main` (completed): the main chain with one round of the manager's changes ("Mention that bike storage is by the north gate."), then approved.

- `Welcome` visit 1: the draft held every outcome fact (`Start time: 09:00 on <date>`, `Desk: 3-14`, `Ask for at reception: Joel Park`, `## First week` with five days, the last the survey); it marked the plan of days 2 to 4 as "to be confirmed", as the prompt asks for anything the inputs do not hold. It also added a line that Payroll has the contract (true from `confirmations`, not asked).
- `Review` `changes`, then `Welcome` visit 2 read its draft, added "If you come by bike, bike storage is by the north gate." and kept the rest; the trigger's "changed after notes" check passed and `outbox/welcome-email.md` holds it.
- Differences from the stand-in: the stand-in applies notes as a `Note:` line and never marks assumptions; the real agent rewrote prose. The real agent took no check loop (`revise`): its first draft passed.
- The start date in the email is the day of the run because the path shrinks `startAt`/`workingDayMs`; the agent invented no date.
- Agent states not run by a real agent: none (`Welcome` is the only one). Its reasons per loop are in `.home/real-main/runs/<run>/instances/root/jobs/agent.Welcome.<n>.json` (`outcome.files`; `outcome.call.summary` was empty).
