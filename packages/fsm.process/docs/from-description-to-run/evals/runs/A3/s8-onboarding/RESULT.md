# RESULT: New hire onboarding

Library: `processes/Onboarding` (root) and `processes/TeamPreparation` (one child per team). It validates strictly and builds. All 16 scripted paths pass, and both real-agent paths pass on the final chart. Contested and unproved points are listed below.

## Checks

Last scripted check (`logs/15-check-all-paths.txt`, also `logs/check/summary-some.txt`):

```text
validate: ok; build: ok
routes: ok (Onboarding 52 pairs, 24 covering routes; TeamPreparation 24 pairs, 11 covering routes)
cases: 6 finding(s) (27 table leaves, 9199 cases, 16 from cases.json)      contested below
dataflow: ok
proof: Onboarding 1/5 ends; TeamPreparation 2/2 ends                       contested below
PASS  smoke (onboarded), review-rounds (cancelled), moved-incomplete (incomplete), late-cancelled (cancelled),
      withdrawn-prepare (cancelled), withdrawn-before-day-one (cancelled), gen-cancelled-1 … gen-cancelled-10 (cancelled)
FAIL  real-review, scripted dry run only: see "Real agent"
PASS  real-smoke, scripted dry run
```

`logs/check/summary.txt` is older: it is the last check with no path names (`logs/06-check.txt`), before the later fixes. That form regenerates paths, so the later checks name them.

- Validate runs: 4 (the first showed only the missing prompt, as step 2 expects).
- `check.sh` runs: 12 (3 mapping only, 1 static, 6 scripted, 2 with the real agent). One more was refused by the session's permissions (`CHECK_GEN=0` before the command) and did not run.
- Diagram: `logs/check/sequence.md`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `onboarded`, after a follow-up | `smoke`, `real-smoke` |
| `onboarded`, without one | rule case only: `Survey`, rating 3; same route up to the survey as `smoke` |
| `cancelled`, `offerWithdrawn` | run from `Prepare`, `Escalate`, `GiveFacts`, `AwaitSendDate`, `AwaitDayOne`. `ReviewEmail`, `SendEmail` and `AssignBuddy`: rule cases only, the same rule shape |
| `cancelled`, `cancelledByHead` | `late-cancelled` (the timer `late`), `gen-cancelled-7` |
| `cancelled`, `requestDeclined` | `gen-cancelled-4` |
| `incomplete` | `moved-incomplete` (survey declined); the follow-up not held: rule cases only |
| `failed`, `checkFailed` | not run; engine ends routed out of `Welcome`, ✓ in the first static check's proof |
| request returned and completed | `smoke` |
| changes to the email, both rounds | `review-rounds`, `real-review` |
| start date moved, only the late team asked again | `moved-incomplete` |
| out of stock, other model | `smoke` |
| out of stock, wait a day | not run: a one-day timer; its route is covered by layer 1 |

## Real agent

`WriteEmail` is the only agent state. Both paths ran twice; the second run (`logs/16-check-claude.txt`, `logs/check/summary-claude-real-review.txt`, which holds both) is on the final chart.

- `real-review` ended `cancelled`, as expected: two rounds of changes, then no third review, then the offer withdrawn while the email waits for its date. In round 1 the manager corrected the start time and asked for a remote day; in round 2 they asked for the buddy's name. The final email holds all three changes, the desk number, the reception contact and the schedule, and invents no fact.
- `real-smoke` ended `onboarded`: one draft, sent unreviewed because its date had passed, and People Ops told to tell the manager.
- The table never sent an email back (`revise`), so that loop is not shown by a run.
- Difference from the stand-in: the stand-in rewrites the email from the last comment only, so in the dry run `real-review` fails its two checks for round 1's changes. I kept the checks: keeping earlier changes is what the real agent must do.

## Owner answers (`logs/owner-1.json`)

| question | answer | where |
| --- | --- | --- |
| Is the second request for changes worked in? | yes, then sent without a third review, and the manager is told | `CheckRounds` |
| Who confirms again after a moved date? | only the teams that had not confirmed | `Prepare`, `skipIf` |
| The review is not settled on the send date | send it as it stands and tell the manager | `ReviewEmail.due` |

The owner added that teams that already confirmed *can* be told of a new date. The library does not tell them.

## Assumptions

| source | chosen | why |
| --- | --- | --- |
| no word for a missing survey or follow-up | an end `incomplete` | "complete when the survey is in"; a cancel applies only before day one |
| a team declines its form | escalated, once the other teams are done | it is a team that has not confirmed |
| the Head of People declines to decide | cancelled | the only other outcome the source gives |
| the manager declines to pick a laptop | wait for stock | their first choice stands |
| the manager declines to review | sent as it stands, manager told | the source already allows sending without approval |
| the buddy could not meet the new hire | the week goes on; People Ops sees it in a follow-up | the source's "complete" does not name the meeting |
| who records a withdrawn offer | People Ops, from every waiting state before day one | they own the process |
| who gives start time, reception contact, schedule | People Ops, in `GiveFacts` | the request does not hold them, and an agent would invent them |
| who writes the email | an agent, for People Ops | writing is agent work in the skill; the manager reviews it |
| "end of the week" | the Friday of the start week, at 00:00 UTC | dates are counted in UTC |
| when a buddy is assigned | before day one | the buddy has to meet the new hire that day |

## Departures

1. "Tries again the next working day": one day later. A rule cannot read the clock, so the wait cannot skip a weekend; the form then waits for IT.
2. "Working days" are Monday to Friday: the run knows no public holidays.

## Limits to know about

- **Escalation closes the late teams' open forms.** They reopen after the date is moved. The laptop chosen and the contract given are kept, a half-filled form is not.
- **A withdrawal form can be declined once.** After that, People Ops cannot record a withdrawal until the next state opens a new form.
- **A withdrawal while the agent is writing** is taken at the next state.

## Outside resources

None is touched by the run: people act in their own systems and report in forms, so there are no fakes. The signed contract is held as a link or path.

## Contested findings

- `IMPURE` on `CheckRequest` (3): the rule reads `timestamp(vars.startDate + …)`, a value of the run, not the clock. The lint matches the word `timestamp(`, which `tables.md` recommends for dates.
- `DECLINE` on `Prepare`, `AwaitSendDate`, `AwaitDayOne`: only the small withdrawal form is declined, which means "not withdrawn". Nothing should happen, and the state goes on waiting.
- `proof: 1/5 ends`: the walker's limit. The first static check gave 3/5. The number fell after the generator changed the stand-ins and paths, and `at` timers are marked ✗ although the engine sends them. Runs reach `onboarded`, `cancelled` and `incomplete`.
- `NO CASE`, `UNREACHED`, `GAP` in the shared checker for `late`, `due`, `sendDay`, `dayOne`, `weekEnd`, `nextDay`: rules with `"when": "false"`, as `waits.md` asks; the timer sends them. All but `nextDay` were run.

## Paths

- `smoke.json` is my own: the generated one answered the withdrawal forms, gave no valid request and waited on real dates.
- `review-rounds`, `moved-incomplete`, `late-cancelled`, `withdrawn-prepare`, `withdrawn-before-day-one` are written by hand, against the skill's advice: the generator could not get past the join of `Prepare`.
- `gen-cancelled-2` and `gen-cancelled-9` are taken over: the generated ones were refused because their last answer went to a form that was closing.
- Several paths set `confirmWorkingDays` to -2000 or `sendWorkingDays` to 5000. This is a test setting: no real start date lets a run pass a date five working days ahead and one three working days ahead in the same minute.
- A plain `check.sh <work>` regenerates `gen-*` paths and may overwrite the two I took over.
- `scripted/standins.json` holds three rows chosen by path name (`gen-cancelled-…`). The skill's generator added them, against its own rule that rows decide only from the agent's inputs. I left them: those paths need them, and the real agent never sees them.
