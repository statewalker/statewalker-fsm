# RESULT: New hire onboarding

`processes/Onboarding` runs one onboarding; it spawns `processes/TeamTask` once per team (IT, Facilities, Payroll). Both hold forms, decisions, timers and composed files only.

## Checks

From the last full run (`logs/06-check.txt`, also `logs/check/summary.txt`); no chart or path changed after it:

- `validate: ok; build: ok`, `routes: ok`, `dataflow: ok`, `MAPPING.md: ok`.
- `cases`: 6 findings, all contested below. `proof`: `Onboarding` 1/3 ends, `TeamTask` 2/2; the two unproved ends are contested below and reached by runs.
- My six paths pass: `smoke` (`complete`), `as-is` (`complete`), `moved-date` (`incomplete`), `approved-withdrawn`, `withdrawn` and `late-cancelled` (`cancelled`).
- Generated paths: 8 of 12 pass. `gen-cancelled-2`, `-4` and `-9` are `REFUSED` and `gen-cancelled-3` is `FAIL`, contested below. **They still stand as failing in `paths/`**, against testing.md's rule, because every run writes them again.
- 12 of the 50 `Onboarding` transitions were in no completed run: `partBlank`, `unassigned`, `FollowUp` `incomplete`, `SendWelcome` `dropped`, the withdrawals in `Request`, `WriteWelcome`, `SendWelcome` and `AwaitDayOne`, and four engine re-asks. Layers 1 and 2 cover their routes and rules, except that the re-asks of `WriteWelcome`, `DecideStart` and `ReviewWelcome` can no longer fire.
- One `AMBIGUOUS` line: the checks of `late-cancelled` also hold on `gen-cancelled-3`, which also passes through the escalation timer. Harmless.
- Runs of the tools: `validate` 2; `check.sh` 5 (2 `--static`, 2 full, 1 `--mapping`).

- Real agent (step 5b): **none: no agent states.** Every step the source gives is done by a named person or team, so each is a form; the welcome email is composed from what People Ops enters. No real-agent run was made.
- The Mermaid diagram: `logs/check/sequence.md`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `complete`, with a follow-up | the smoke path (rating 2) |
| `complete`, without a follow-up | `as-is` (rating 5) |
| `cancelled`, offer withdrawn | `withdrawn` (during the preparation), `approved-withdrawn` (before the send day) |
| `cancelled` by the Head of People, after the escalation date | `late-cancelled` (the timer fires) |
| `incomplete` (survey declined) | `moved-date` |
| `incomplete` (follow-up declined) | rule cases only: the `FollowUp` table sends it for a decline, and its route is the survey's |
| request returned for missing data | smoke path |
| laptop out of stock, other model | smoke path |
| laptop out of stock, wait and retry | routes and rule cases only: the wait is 24 h, and no test can move the clock |
| contract missing, asked of People Ops | smoke path |
| changes asked, reworked | smoke path (one round), `as-is` (two rounds) |
| third request for changes: sent as it stands, manager told | `as-is` (`manager-notice.md`) |
| start date moved, confirmed teams kept | `moved-date` (`new-date.md`) |
| no usable new date, asked again | `moved-date` |

**The test settings.** Everything after the preparation lies behind timers. The paths that go through them use a start date in the past, so the timers fire at once, and `escalateDaysBefore: -4000`, so the escalation does not. These values are in the path files only. The runs therefore show the order of the steps, not that a timer waits the right number of days. The smoke path checks the computed dates for one start date (Wednesday 2026-01-07: email on Friday 2026-01-02, week end on Friday 2026-01-09).

## Contested findings

| finding | why it is wrong |
| --- | --- |
| proof: `complete` and `incomplete` have "no route to it walks with the data" | the walker does not know `at` timers, and both ends lie behind three; scripted runs reach both |
| `GAP` and `SET FAILS` on `PlanDates` | the cases use start dates that are no dates; `CheckRequest` and `DecideStart` let only YYYY-MM-DD dates through |
| `DECLINE` on `AwaitSendDay` and `AwaitDayOne` | declining the withdrawal form means that the offer stands; the engine then waits for the timer, as it should |
| `GAP` on `AwaitWeekEnd` and `AwaitStock` | only their timers leave them |
| `gen-cancelled-3` `FAIL`: `Prepare:teamUnconfirmed` not found | the generated path moves the start date to 2026-02-02, already past (a value taken from `moved-date`), with the default `escalateDaysBefore`: the escalation timer rightly fires first |
| `gen-cancelled-2`, `-4`, `-9` `REFUSED` with `surface deleted` | the generated path answers the withdrawal form of a leaf's first visit where it means the second; the generator rewrites these files on each run, so they cannot be corrected |

## Owner's answers

1. `review-rounds`: two requests for changes are worked in and reviewed again; a third is not, the email goes out as it stands and the manager is told.
2. `team-cannot-confirm`: escalated to the Head of People at once.
3. `moved-date`: confirmations stand and only the other teams are asked again; the confirmed teams are told the new date (`new-date.md`).

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "working days" | Monday to Friday, public holidays not known; times at midnight UTC | the source names no calendar |
| "tries again the next working day" | IT is asked again after 24 hours; the form asked on a Saturday waits until someone answers | a rule cannot read the clock |
| "the end of the week" | the Friday of the start week | "the end of their first week" |
| the signed contract, "if it is not attached" | a start parameter `contract`, empty by default | the request's list does not name it |
| nobody is named as recording a withdrawn offer | People Ops, through a form open in each waiting state before day one | they own the checklist |
| "tells the manager", "goes out" | People Ops sends the email and the notice, then confirms | the process cannot send email |
| nothing on a manager who declines to review | the email goes out as it stands | the source does not let the review block it |
| nothing on a form declined before day one | `cancelled`, with `status` naming who declined; a team's own form escalates instead | the source's only non-success end |
| nothing on a declined survey or follow-up | a new end, `incomplete` | the source limits a cancellation to before day one |
| nothing on a buddy who declines, or none assigned | the week goes on | completion depends only on the survey and the follow-up |
| nothing on undoing orders after a cancellation | nothing is undone; `status` names the cause | the source is silent |
| roles | all named by the source; none assumed | |

When the date is moved, teams that had not confirmed start their part again. IT keeps the last laptop model and Payroll the contract file, through `progress/<team>.txt`.

## Departures

- **Public holidays** are not counted: no table holds a calendar.
- **The next working day** for the laptop is a fixed 24 hours, not a computed day: a rule cannot read the clock.

## Outside resources and fakes

The signed contract file is a link or a path that Payroll opens. The laptop order, accounts, badges, payroll system and email are worked by people who report back in forms. There is nothing to fake, so there is no `fixtures/`.
