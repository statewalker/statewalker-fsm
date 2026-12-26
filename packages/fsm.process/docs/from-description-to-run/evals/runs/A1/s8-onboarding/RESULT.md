# RESULT: New hire onboarding

The source is a library of two processes: `Onboarding` (root) and `TeamPreparation` (one child per team). It validates strictly, builds, and ran to an end on five paths, one of them with the real agent.

## Runs

| path | agent | end | what it shows |
| --- | --- | --- | --- |
| `smoke` | scripted | `completed` | a returned request, an out-of-stock laptop, a missing contract, an email sent back by its check, no buddy named, a rating of 2 with its follow-up |
| `as-it-stands` | scripted | `completed` | two rounds of changes, then the email goes out unreviewed and the manager is told |
| `escalation` | scripted | `cancelled` | the timer escalates; a move without a date is asked again; the new date is used; the Head of People cancels |
| `unconfirmed-withdrawn` | scripted | `cancelled` | Payroll cannot confirm, so the case is escalated at once; only Payroll starts again; the offer is withdrawn during the review |
| `real-changes` | claude | `completed` | the manager asks for one change, the agent makes it, the manager approves |

Validate runs: 3 (plus one inside each `check.sh` run). `check.sh` runs: 9 (2 `--mapping`, 1 `--static`, 4 scripted, 2 with the real agent).

`logs/check/summary.txt`, the last full scripted run, without its `unproved` lines:

```text
routes: ok (Onboarding 58 pairs, 27 covering routes; TeamPreparation 24 pairs, 10 covering routes; 10 ms)
RULE  GAP         Onboarding/CountDays
RULE  DECLINE     Onboarding/ReviewEmail
RULE  GAP         Onboarding/AwaitWeekEnd
RULE  IMPURE      TeamPreparation/PlanRetry
RULE  GAP         TeamPreparation/AwaitRetry
cases: 5 finding(s) (32 table leaves, 20576 cases, 17 from cases.json)
dataflow: ok (every required read written on every route into its reader)
proof: Onboarding 4/6 ends; TeamPreparation 2/2 ends reached by events the rules send (logs/check/proof.md)
smoke: paths/smoke.json is the session's own (no "generated": true): kept
PASS       as-it-stands (completed)
PASS       escalation (cancelled)
PASS       smoke (completed)
PASS       unconfirmed-withdrawn (cancelled)
```

`logs/check/summary-claude-real-changes.txt` repeats the static lines, then:

```text
PASS       real-changes (completed)
  agent    agent.WriteEmail.1.json: claude
  agent    agent.WriteEmail.2.json: claude
```

- Proof per end, step by step: `logs/check/proof.md`. `cancelled`, `failed`, `checkFailed` and `childFailed` are proved, and so are both child ends. `completed` and `incomplete` are marked unproved only at timer steps (contested below). The runs reached `completed`; no run reached `incomplete`.
- Sequence diagram (Mermaid): `logs/check/sequence.md`.
- The checker lists 25 of 58 pairs in `Onboarding` and 11 of 24 in `TeamPreparation` that no run took. They include waiting for a laptop (`ChooseModel:waiting`, `PlanRetry`, `AwaitRetry`), most withdrawal forms, and the `incomplete` end.

### The real run

The email stated the start time, desk, reception contact and all three schedule lines on the first visit, so its check never sent it back (the stand-in's first draft is sent back on purpose). `WriteEmail` ran twice because the manager asked for lunch on day one to be mentioned; the revision added that line. The run was repeated after two small text edits to the chart, with the same end.

## Test setting

`smoke`, `as-it-stands`, `unconfirmed-withdrawn` and `real-changes` start on a past date (2026-01-15), so the email, day-one and end-of-week timers are due at once. They set `escalationLeadDays` to -1000, which puts the escalation in 2029; with the default 5 it would be due at once too. `escalation` uses the defaults.

## Owner's answers (`logs/owner-1.json`)

| question | answer | in the process |
| --- | --- | --- |
| after two rounds of changes, a third review? | no: the second revision goes out as it stands and the manager is told | `CheckRounds` `asItStands`, `SendEmail` |
| a team says it cannot confirm | escalate at once when the other teams are done | `Prepare` `teamUnconfirmed` |
| the survey is declined, or the follow-up is not held | an end of its own, with the reason | `incomplete`, `onboarding-record.md` |

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "working days" | Monday to Friday, dates at 00:00 UTC | it names no calendar or time zone |
| "at the end of the week" | Friday of the start week, 15:00 UTC; a weekend start uses the next Friday | "the end of their first week" |
| "People Ops writes the welcome email" | an agent drafts it for People Ops from what the run holds | writing is agent work; the manager reviews it |
| start time, reception contact, first-week schedule | required start parameters | the source names them but not where they come from |
| "the signed contract file" | the start parameter `contract` (a path or link); empty means not attached | the request's fields do not include it |
| who records a withdrawn offer | People Ops, on a form open in every state before day one | the source names nobody |
| "returns the request with a note" | a data check composes the note, and the manager's form shows it | what is missing can be computed |
| the start date moves | confirmations already given stand; only the unconfirmed teams start again | "the process continues with the new date" |
| a team's work under way at an escalation | its open form closes and opens again after the move; the laptop model and contract file are kept | leaving the state ends its children |
| the email is approved after its sending date | it goes out at once | the source gives no other date |
| the manager declines the review | the email goes out, `emailStatus` `reviewDeclined` | the work can go on without it |
| the manager gives no answer on the other model | IT waits for the chosen model | it was the manager's choice |
| the manager declines the request, or the Head of People declines to decide | `cancelled`, with the cause | the source's only non-success end |
| no buddy can be assigned, or the buddy did not meet the new hire | the week goes on; the record says so | the source makes neither a condition of completion |

Roles named by assumption: People Ops for the withdrawal forms.

## Departures and limits

- **Public holidays** are not counted: the run holds no calendar, and no table can look one up.
- **Sending the email and telling the manager** produce `sent-email.md` and `manager-notice.md`; no mail system is called.
- **A withdrawal while the agent writes** takes effect when the agent returns, not during its turn: the engine reads a state's rules only then.
- **A declined withdrawal form** stays closed until the next state in `FillRequest`, `CompleteRequest`, `Prepare`, `Escalate`, `WriteEmail` and `ReviewEmail`. The two pure waits (`HoldEmail`, `AwaitDayOne`) open it again.
- **`checkFailed`** after three attempts at the email, `failed` and `childFailed` leave the run on those engine ends.

## Outside resources and fakes

None is called, so there is no `fixtures/`. The teams' own systems and the mail system are used by people outside the run; the contract is a reference the process never opens.

## Contested findings

| finding | why it is wrong here |
| --- | --- |
| GAP `CountDays` | its cases feed dates that are not dates; both ways in (`CheckRequest` `complete`, `Escalate` `moved`) test the same `datePattern` first |
| DECLINE `ReviewEmail` | its example answers the approval with `decision: ""`; an approval's answer is only `approve` or `reject`, and both have a rule |
| GAP `AwaitWeekEnd`, `AwaitRetry` | they only wait for a timer, whose rule is `"when": "false"` as `waits.md` asks |
| IMPURE `PlanRetry` | `state.enteredAt` is recorded with the visit, so the rule gives the same result each time; it is the only way a table can find "the next working day" |
| proof 4/6 | the ✗ steps are `emailDue`, `dayOne` and `weekEnded`, sent by `at` timers; the proof counts only `after` timers as sent by the engine. The `smoke` run took all three |

## Path files

`smoke.json` was taken over: the generated one answered the withdrawal forms, gave an empty name and start date, and repeated Payroll's answer for all three teams. Three more scripted paths were written by hand for the timers, the parallel join and the restart of one team, which the generator does not reach.
