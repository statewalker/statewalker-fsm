# RESULT — New hire onboarding

## Runs

`logs/check/summary.txt` (scripted, every path):

```
PASS       declines-on (completed)
PASS       draft-bound (checkFailed)
PASS       draft-once (completed)
PASS       happy (completed)
PASS       head-cancel (headCancelled)
PASS       laptop (completed)
PASS       low-rating (completed)
PASS       overdue-move (offerWithdrawn)
PASS       request-declined (cancelled)
PASS       review-asis (completed)
PASS       withdraw-draft (offerWithdrawn)
PASS       withdraw-request (offerWithdrawn)
PASS       withdraw-setup (offerWithdrawn)
```

No `AMBIGUOUS`, no `MAPPING.md lacks`.

`logs/check/summary-claude-real-review.txt` (real agent):

```
PASS       real-review (offerWithdrawn)
  agent    agent.Draft.1.json: claude
  agent    agent.Draft.2.json: claude
```

Counts: 2 standalone `validate` runs (both clean after the chart's expected P1/A3), 5 `check.sh` runs (2 full scripted, 1 partial scripted, 1 scripted dry run of the real path, 1 real-agent run).

## Paths and what each shows

| path | end | shows |
| --- | --- | --- |
| happy | completed | contract attached, every team confirms at once, email approved, sent, named buddy met, rating 4 |
| low-rating | completed | request returned twice (no laptop), IT without asset tag twice, desk of spaces twice, contract missing → asked, spaces twice; no buddy → assigned; buddy declines the meeting (`notMet`); rating 2 → follow-up held |
| laptop | completed | out of stock: other model twice, wait twice (`Retry`), other model again, ordered (final model linux) |
| review-asis | completed | two rounds of changes (the same request twice), a third → sent as it stands, `outbox/manager-notice.md` with the unapplied notes |
| draft-once | completed | the email misses the desk line once, revised after the check |
| draft-bound | checkFailed | the email misses the schedule heading three times |
| declines-on | completed | manager declines the review (sent as it stands, manager told), People Ops declines assigning a buddy (`noBuddy`) |
| overdue-move | offerWithdrawn | IT silent past five working days → escalation; move without a date (`unusable`), then to 2099-01-05; only IT spawned again; offer withdrawn while waiting to send (timer leaf) |
| head-cancel | headCancelled | Facilities declines → `teamDeclined` → Head of People cancels |
| request-declined | cancelled | manager declines the request |
| withdraw-request | offerWithdrawn | withdrawal during a person's form |
| withdraw-setup | offerWithdrawn | withdrawal while the children run |
| withdraw-draft | offerWithdrawn | withdrawal while the writer (agent) works |
| real-review | offerWithdrawn | real agent: draft, a change round ("bikes in the basement garage"), approval, then withdrawal before the send date (keeps the run short) |

Untested routes (listed as the skill asks): `Draft` `failed` and `timedOut` (nothing honest makes the writer fail); the other declines reaching `Cancelled` (`escalationDeclined`, `surveyDeclined`, `followUpDeclined`) share the `request-declined` end; the other child ends without confirming (`itDeclined`, `managerDeclined`, `contractDeclined`, `payrollDeclined`) reach `teamDeclined` like `facilitiesDeclined` in `head-cancel`; withdrawal during `Escalate`, `Review`, `DayOneWait` (same forms-and-timer shape as the paths above); `Meet` reject (same as decline).

## Real agent (5b)

Path `real-review`, ended `offerWithdrawn` as expected. Draft 1 held every required line (Start with date and 09:30, Desk 4.12, reception Sam Lee, `## First week` with the three schedule lines) and passed the check first time: no check loop taken. After the manager's change request the agent re-read the file and added "If you come by bike, you can park it in the basement garage." keeping everything else; the revision check (differs from the seen draft) passed. Difference from the stand-in: the stand-in writes "As you asked: …" lines, the agent wove the change into the text. No fake mechanics leaked (there are no fakes).

## Outside resources and their fakes

| resource | fake / model |
| --- | --- |
| IT, Facilities, Payroll systems | none: the teams report back through forms |
| the signed contract file | start parameter `contractFile` (path text; nothing reads it) |
| email to the new hire and the manager | output files `outbox/welcome-email.md`, `outbox/manager-notice.md` |
| calendar / working days | `workingDayMs` (default one day, weekends skipped; paths use 1000 ms) |

## Ambiguities and decisions

- **Start date**: the manager's request carries it, but a form answer cannot hold a time relative to the test's start; the start parameter `offerStartDate` (the date in the signed offer, "from the signed offer") is used when the request leaves the date empty. The Head of People's new date is a form date (paths use 2099-01-05 and end by withdrawal).
- **Working days**: escalate at start − 5 working days, send at start − 3, the survey at the end of the 5th working day; at the default day length weekends are skipped, no public holidays.
- **"People Ops writes the welcome email"**: agent work (role `peopleOpsWriter`), reviewed by the manager.
- **Who to ask for at reception**: the named buddy, else "your hiring manager" (the source names no one). Start time and first-week schedule: start parameters `startTime`, `firstWeekSchedule` (People Ops' standing information; no defaults, since the source gives none).
- **"at most two rounds"**: two rounds of changes; a third change request sends it as it stands (`acceptedAsIs`) and writes the note to the manager. The manager declining the review also sends it as it stands, with a note.
- **A team that ends without confirming** (a decline in a child) escalates at once (`teamDeclined`) instead of waiting for the five-day deadline. After a moved date only teams without a confirmation are spawned again (keys `<team>-r<visit>`).
- **Withdrawal of the offer**: sender assumed People Ops (the owner); a `withdraw<State>` form on every waiting leaf before day one; nothing after day one.
- **Declines** with no fitting end (manager's request, Head of People, new hire's survey, People Ops' follow-up) go to a new `cancelled` end via the pass-through `Cancelled`, `status` naming the step. Declines of steps the onboarding can do without go on: buddy assignment (`noBuddy`), the buddy's meeting (`notMet`), the review (`reviewDeclined`). A desk number, contract file or IT confirmation lacking a field is re-asked; People Ops giving a buddy of spaces counts as no buddy.
- **Assumed senders**: `offerWithdrawn` and the request's `incomplete` (People Ops).
- The stand-in waits 4 s for the name "Noor Haddad" so that the `withdraw-draft` path can withdraw while the writer works (otherwise the scripted writer ends before the answer is played).
