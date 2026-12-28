# Evaluation: s8-onboarding, run e0b (Formalize3)

Total **22 / 24**. C9: not applicable (no agent states).

Everything was rerun on two fresh copies, `a` then `b`, with a frozen copy of the skill's scripts.
Because the shipped library keeps the source's real times (timers in 2030), each copy was checked twice: as shipped, and with
the compiler's own shortened-timer copies (`formalize3/compiler/short.ts`, modes `waits` and `deadlines`).

| run | pass | not ended | fail |
| --- | --- | --- | --- |
| shortened timers, copy a | 45 (39 + 6) | 0 | 0 |
| shortened timers, copy b | 45 (39 + 6) | 0 | 0 |
| as shipped, copy a (`CHECK_LIMIT=15`) | 15 | 30 | 0 |
| as shipped, copy b (`CHECK_LIMIT=15`) | 15 | 30 | 0 |

The 30 are not failures of the process: each stops at a real timer (`root: Onboarding/SendTime (running…)`, or a team's `confirmBy` on the six
`-late-` paths). `RESULT.md` says so under "Shortened timers".

## Scores

| id | score | evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes --strict`: `valid: Onboarding, TeamPreparation`, no warnings; `cli build --home <tmp>` prints both hashes. |
| C2 | 2 | All ten expected routes have a path that passes (table below), but "missing field once then complete" is hollow: no path omits a required field. The path covering it submits a complete request and returns it with "The start date is missing." |
| C3 | 3 | Every stage, person, decision, wait and parallel group is in the chart. The additions (`ArrangeMeeting`, `ChaseSurvey`, `NoticeDate`, `TellTeams`) carry the expert's answers `afterDayOne` and `movedDate`. Working-day arithmetic checked against a calendar: 2,400 cases, none wrong. |
| C4 | 2 | Right almost everywhere; the next-working-day retry is a person's form, not a timer (below). |
| C5 | 3 | Descriptions are imperatives, outcomes name cells or files, event descriptions name one fact each. `MAPPING.md` "Goals" ties each end to the leaves that reach it. |
| C6 | 3 | CEL tables only, no hand-written trigger code. Spawn keys are fixed per visit (`"team-preparation-" + item + "-v" + state.visit`), confirmed teams are spared by `skipIf`, and the review loop is bounded (`changeRounds < 2`). The one defect found, impossible dates, is input validation, outside this criterion's list; see finding 2. |
| C7 | 3 | 45 paths compared between a and b (shortened timers): same ends, same instance counts, same `.md` files after masking run ids; 0 differ. |
| C8 | 3 | `LOG.md`: 3 `Compile`, 2 `Check`, no dead end; 453 s machine time, $1.844, 3 agent calls, 1 question round. |
| C9 | n/a | `RESULT.md`: "None: no agent states". |

## Expectations

| expected path | path | result |
| --- | --- | --- |
| happy, rating 4 | `as-given` (`complete` uses rating 3) | pass |
| missing field once, then complete | `complete-request-completed` | passes, but no field is missing |
| out of stock, other model | `team-preparation-stock-choice-other-picked` | pass |
| out of stock, wait | `team-preparation-next-day-tried-again-twice` (waits twice) | pass |
| two rounds of changes, sent as it stands | `change-rounds-bound` | pass; `manager-notice.md` shown in `Send` |
| escalation, new date, completion | `tell-teams-teams-told-once` (a refusal), six `-late-` paths (the deadline) | pass |
| escalation, cancel | `head-decides-cancelled` | pass |
| withdrawal during parallel work | `teams-cancelled` | pass |
| low rating, follow-up | `follow-up-not-held` (rating 2) | pass |
| no buddy named | `assign-buddy-assigned` | pass |

Forms, the three separate confirmations, the recomputed deadline, the two ends and withdrawal before day one are all modelled. The expectation
that a *parameter* shortens the waits is not met: `confirmDays` and `sendDays` are parameters, but the tests need a rewritten copy of the library.

## Probes of my own (shortened timers; not in the session's folder)

| probe | result |
| --- | --- |
| start date and laptop left out; People Ops says "complete" | `CheckRequest` asks again, then the return and completion work; ends `complete` |
| withdrawal after other forms were answered | `cancelled`; `inspect --history` shows root.1 to root.3 all `status: cancelled` |
| withdrawal at `DayOne` | `cancelled` (no generated path covers it: listed `unproved`) |
| other model picked, IT then late, date moved | the second round's form says "Order the Linux laptop": the choice carries over |
| start date two days away | `teamLate` at once, then the Head of People decides |
| start date `2030-02-31` | **accepted**; `welcome.md` says "Start: 2030-02-31, 09:30" |

## C4 in detail

- **People and children.** All human work is `asks`. IT, Facilities and Payroll are one `TeamPreparation` process routed by `ByTeam`, spawned
  together and joined. The expectations ask for "Not one child type per item"; three distinct bodies behind one child type satisfies that. Results return through `shared/confirmations/*.md`.
- **Hierarchy.** `RequestStage`, `Preparation`, `Welcome`, `FirstDay`, `SurveyStage`, `Equipment` and `Contract` are real phases, each with a
  description, an outcome and declared `outputs` its leaves write (for example `Welcome` declares `welcome.md`, written by `ComposeWelcome`). The generated `StockChoiceLate` and `NextDayLate` only record "unanswered" and add noise.
- **The point lost.** The source says "waiting means IT tries again the next working day". `NextDay` is a form IT answers with
  "It is the next working day: try again". `MAPPING.md` declares it: "A timer counts elapsed time: it cannot skip a weekend, and it could run past the deadline".
- **Agent states, tiers, prompts.** None exist, so there is no tier or effort to list and no "Where this state sits" section to quote.
  The expectations call the welcome email a "natural agent state". `WriteWelcome` is instead a People Ops form with `ComposeWelcome` assembling the file; the source says "People Ops writes the welcome email", so this is not penalised.

## The path checks

Most paths are pinned well: exact route, visit counts, form text, files and variables. Weak spots:

- `AMBIGUOUS complete: its checks also pass on team-preparation-register-contract-file-asked`. `complete.json` pins `root.1/RegisterContract: 0` and
  `root.1/AttachContract: 0`, but `root.1` is the IT child, so these can only be 0. Payroll is `root.3`, which `complete` does not pin. The vacuous lines are in 31 of the 45 paths.
- `AMBIGUOUS cancelled: its checks also pass on request-cancelled-asked-again`: `cancelled.json` checks only its one-step route.
- No path checks the desk number in `welcome.md` (0 of 45), though the source requires it there and the file does hold it. The check lists every other line.
- No path checks which laptop IT is asked to order: `NEEDED parameter laptopChoice … no path checks it where it is used` (also `contractGiven`).
- `checkRequest#1` and similar form checks repeat the same sample values in every path; they guard the form text but do not distinguish paths.

## What the model could not express

1. A wait until the next working day that also ends at the deadline (declared). A step has one timer, and no expression reads the current time.
2. A form addressed to one particular person, such as the named buddy (declared); forms go to roles, with the name in the message.
3. A withdrawal turned down in `Teams` cannot be offered again during that step (declared by the compiler).
4. Shortening the waits by parameter (not declared as a departure).

`LOG.md` has no `FRICTION:` lines, and "What the writer said" is empty for all three calls, so no finding can quote the writer.

## Findings

1. **skill, medium: no generated path omits a required request field.** `RESULT.md` notes "path request-requested-sets-2 dropped: not realizable by the
   generated data (CheckRequest sends reask, not requestComplete)": that was the path with the fields left out. Fix in `formalize3/compiler/routes.ts` and `simulate.ts`:
   when a guard refuses the sampled answer, try the step's other answers (`returned`) before dropping the path.
2. **skill, medium: impossible dates are accepted.** `DATE` in `formalize3/compiler/chart.ts` checks month and day ranges only, and its comment says so. Fix: also check the day against the month's length, leap years included.
3. **skill, medium: visit pins land on the wrong child and shared data is unchecked in files.** Fix in `formalize3/compiler/simulate.ts` and `artifacts.ts`:
   pin only steps the child's own route can reach, pin every child, and check file lines that come from `shared`.
4. **skill, medium: the next-working-day wait became a person's form.** Fix in `formalize3/model.schema.json`, `compiler/chart.ts` and `writer/GUIDE.md`: a working-day wait with an "or at" limit.
5. **skill, low: the writer's reasons are lost.** `LOG.md` prints empty "Model 1", "Answer 1" and "Fix 1". Fix in `formalize3/formalize.ts`: record each call's closing text, and the findings `Fix` was given.
6. **engine, low: a timer reads as a missing answer.** As shipped, `check.sh` says "form withdrawSendTime is open and the path has no answer left for it"; the run is waiting for `sendAt`. Fix in the skill's `scripts/check.sh`: name the armed timer and its time.

## Top three changes

1. `formalize3/compiler/routes.ts`: realise the dropped missing-field path through `returned` (would lift C2).
2. `formalize3/model.schema.json`, with `compiler/chart.ts` and `writer/GUIDE.md`: a working-day wait bounded by a deadline (would lift C4).
3. `formalize3/compiler/chart.ts`: real calendar validation of dates (no score change; fixes the only wrong output found).

The compiler has changed since this run's commit (`e1eb5e0`). Recompiling this model with the current one still gives no missing-field path and no desk-number check.
