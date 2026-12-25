# RESULT — s8-onboarding (eval i14)

Library: `processes/Onboarding` (root), `ItSetup`, `FacilitiesSetup`, `PayrollSetup` (children, one per team, spawned in parallel by `Prepare`). One agent state: `Onboarding/Welcome/WriteWelcome`.

## check.sh (scripted, every path) — `logs/check/summary.txt`

```
PASS       agent-failed (failed)
PASS       check-bound (checkFailed)
PASS       check-wrong-once (completed)
PASS       decline-request (cancelled)
PASS       escalate-cancel (cancelled)
PASS       escalate-move (completed)
PASS       happy (completed)
PASS       return-request (completed)
PASS       review-bound (completed)
PASS       stock-contract-buddy (completed)
PASS       survey-declined (unfinished)
PASS       withdraw-children (cancelled)
PASS       withdraw-timer (cancelled)
```

13/13 PASS, no AMBIGUOUS.

## Real agent — `logs/check/summary-claude-real-happy.txt`

```
PASS       real-happy (completed)
  agent    agent.WriteWelcome.1.json: claude
  agent    agent.WriteWelcome.2.json: claude
```

- Path `paths/real-happy.json`: every team confirms, the manager asks for one change ("Add a sentence saying visitors' parking is at the Elm Street entrance."), then approves. End: `completed`.
- The loop it drove is the manager's review (a person's loop); the reason it acted on was the manager's feedback, passed as `feedback` and as the previous visit's reason. Visit 1 wrote the email (read_data, Write); visit 2 read the earlier draft, then rewrote it with the sentence "Visitors' parking is at the Elm Street entrance." added and the rest kept.
- `outbox/welcome.md` against the outcome of `WriteWelcome`: `Start time: 09:00 on 2027-03-01`, `Desk: 4-12`, `Reception: ask for Grace Hopper`, `## First-week schedule` with five items (Monday–Friday), marked as a proposal with its days called assumptions. It meets the outcome. It goes beyond the stand-in in two places: a `Subject:` line, and the laptop model (Mac) from the request.
- It took no check loop (the first draft passed the check). The check loop (`fix`, `checkFailed`) and `failed` ran with the stand-in only (`check-wrong-once`, `check-bound`, `agent-failed`).

## Runs it took

- `validate`: 2 explicit runs (`logs/01-validate.txt`: only P1 + one A3 at step 2; `logs/02-validate.txt`: valid, no warnings), plus the validate each `check.sh` does first (3).
- `check.sh`: 3 runs (all scripted paths: 1; real-happy with stand-ins: 1; real-happy with claude: 1). Nothing had to be fixed between runs.

## Outside resources and their fakes

| Resource the source assumes | In the run |
| --- | --- |
| Mail system (the welcome email "goes out") | Output file `outbox/welcome.md` (written by `SendWelcome`); no fake |
| IT's ordering, account and asset systems | IT's form `order` (people act outside, report back); no fake |
| Facilities' badge and desk systems | Facilities' form `desk`; no fake |
| Payroll's system | Payroll's approval `register`; no fake |
| The signed contract file | A file name in the request (`contractFile`) or given by People Ops in `contract`; not read by the run |
| The calendar (working days) | `workingDayMs` (default 86400000; at that length Saturdays and Sundays are skipped); start dates from the forms, overridable by the test knobs `startAtMs` / `movedStartAtMs` |
| A linked document | none |

No `fixtures/` folder is needed: nothing in the run reads an outside system.

## Ambiguities and what was decided

- **Start time** is not among the request's fields: start parameter `startTime`, default `"09:00"`.
- **Who to ask for at reception**: the buddy when named, else the hiring manager of the team (the prompt says so). The source names no other contact.
- **First-week schedule**: the source gives none; the agent proposes one from role and team and says it is a proposal.
- **"At most two rounds"**: a round is one request for changes and its revision. Two are honoured. A third request for changes is answered with "as it stands": `asIs` → `TellManager` writes `manager-notice.md` with the changes not made. A declined review also goes as it stands (`reviewAnswer: "declined"`), and the manager is told the same way.
- **Welcome email timing**: it goes out three working days before the start date. If that moment has already passed when the email is approved (a late approval or a moved date), it goes out at once. The source is silent on this.
- **Escalation**: checked only while the teams have not all confirmed (the join's deadline). After "move", only the teams not yet confirmed are spawned again (`escalate-move`: FacilitiesSetup twice, the others once). A move without a valid date asks the Head again.
- **Out of stock → wait** is a loop through `WaitDay` (one working day), with no limit: the manager can always choose the other model.
- **Contract "not attached"**: read as the request's `contractFile` field being empty.
- **Buddy assignment timing**: assigned on day one (step 5 places it there), when the request named no buddy.
- **"Cancelled if the offer is withdrawn at any point before day one"**: there is a `withdraw<State>` form on every leaf before day one that stays active a while (Prepare, Escalate, WriteWelcome, ReviewWelcome, AwaitSend, AwaitStart). The manager's decline of the request also cancels. From day one on there is no withdraw.
- **End of the week**: four working days after the start date.
- **"Complete when the survey is in and the follow-up is held"**: the follow-up form records the notes of the conversation that was held.

## Declines (patterns.md, "Declines")

- `request` → `cancelled` (`status: declined`): path `decline-request`.
- `desk` (Facilities) → the child ends `notConfirmed`, then the five-day escalation: path `escalate-cancel`. Not run, but going the same way: `order`, `pick` (IT/manager), `contract`, `register` (Payroll).
- `escalation` (Head) decline → `cancelled` (`status: headDeclined`): same end as `escalate-cancel`; not run.
- `review` decline → as it stands, manager told (`reviewAnswer: declined`): same route as `review-bound`; not run.
- `buddy` decline → on without a buddy; `meeting` decline → `missed`, on: not run (`meeting` answered `met: false` runs in `stock-contract-buddy`).
- `survey` decline → `unfinished` (`status: surveyDeclined`): path `survey-declined`. Not run: the `followUp` decline goes to the same end.
- Withdrawals: one path while children run (`withdraw-children`) and one during a timer (`withdraw-timer`). Not run: `withdrawWriteWelcome` (an agent at work; the stand-in finishes at once), `withdrawReviewWelcome`, `withdrawEscalate`, `withdrawAwaitStart`.

## Untested

- `WriteWelcome` `timedOut` (leaf timeout 30m): routed like `failed`; no path.
- The check's wrong-once and bound paths are keyed by the new hire's name in the stand-in's table ("Wanda Once", "Wes Wrong", "Nora Nowrite"). No honest input makes the real agent omit the desk line, so the real agent never ran the check loop.
- The children cannot fail (forms and code only), so `Prepare` has no `childFailed` route.
- Weekend skipping at the real day length (`workingDayMs` = 86400000) did not run: every path uses short working days.
