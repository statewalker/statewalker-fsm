# Evaluation: A4 / s8-onboarding (alternative A, skill v23)

Evaluator reruns are in `/tmp/claude-0/s/950942491383/scratchpad/eval/A4/eval/s8-onboarding/` (scripts copy `scripts/`, copies `a/`, `b/`, `c9/`, outputs `check-a.txt`, `check-b.txt`, `c9.log`). Each run used `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs` and `CHECK_LIMIT=60`. The full checks took about 21 s each, well under the 10-minute limit, so none was stopped.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict a/processes` and `cli validate` both print `valid: Onboarding, Preparation` with no warnings. `cli build a/processes --home bh` printed both bundle hashes. check.sh: `validate: ok; build: ok`. |
| C2 | 2 | All 11 paths `PASS` on both copies (check-a.txt, check-b.txt). Expected paths: 8 of 10 are run in full, 2 only in part (details below). |
| C3 | 2 | Every stage, person, wait and parallel group is in MAPPING.md and in the chart. One point off for the withdrawal: declining a withdraw form closes it for the rest of that visit in `Prepare` and `ReviewEmail`, and no form exists during `WriteEmail` (RESULT.md "Departures"). So "at any point before day one" holds only until the first decline. |
| C4 | 2 | Details below. People are `asks`. Decisions are rules. The parallel work is spawned children, joined by `allConfirmed`. The waits are `at` timers. The agent state has a prompt, a stand-in and `Write`. Points off: the IT retry wait has no parameter to shorten it in tests, the dates have no test parameter either, and `Preparation` does two jobs (a team strand or the deadline watch). |
| C5 | 2 | Composite outcomes are made by their children (MAPPING.md "Goals"). But many leaf descriptions are declarative, not imperative: `ChooseLaptop` "The hiring manager picks the other laptop model…", `CheckRequest` "People Ops checks…", `MeetNewHire` "The buddy meets the new hire on day one.", `Escalate` "The Head of People moves the start date…". One outcome uses the banned form: `CheckContract` "contract is known to name a file, or to be empty". Event descriptions each name one fact. |
| C6 | 3 | Tables only. The one code file, `lib/standins.ts`, imports only the local JSON. The spawn key is fixed (`item`). `Publish` writes a fixed path per kind. The only loop with no person in it is `WriteEmail` revise, bounded by `rounds.max: 3` → `checkFailed`, which `own-check-failed` runs. `PlanRetry` reads `state.enteredAt`, stored with the visit, so evaluating it again gives the same value. |
| C7 | 3 | Copies a and b: for all 11 traces, `end`, `children` (`Preparation: 4`), `files` and `visits` are the same. 7 traces are byte-identical. In 4 (`own-check-failed`, `own-failed`, `own-incomplete`, `own-wait-for-stock`) only the text of the escalation form differs, for example `these teams have not confirmed: IT, Facilities, Payroll` in one copy and `…: .` in the other. That is a timing race caused by the past start dates (finding 1), not a different outcome. |
| C8 | 3 | LOG.md: 3 direct validate runs (lines 12, 14, 16), 8 check.sh runs, about 13 minutes (metrics.json `wallSec: 770`, $4.87). No dead end: two paths were rewritten after check 5 (LOG.md:25). |
| C9 | pass | `check.sh c9 claude real-onboarding` was run detached and its log polled: `PASS real-onboarding (complete)`, with `agent.WriteEmail.1.json: claude` and `agent.WriteEmail.2.json: claude`. |

Total: **20 / 24**.

## C2: ends and loops

| expected path | run by | status |
| --- | --- | --- |
| happy (all confirm, email approved first time, rating 4) | no single path. `smoke` has all confirm but one change round and rating 2; `own-moved-as-is` has rating 3 with no follow-up; `own-withdrawn-hold` approves first time but ends `cancelled` | partial: each part runs, but never together to `complete` |
| missing field once, then complete | `smoke` (`CheckRequest:returned`, then `accepted`) | ✓ |
| out of stock, then the other model | `smoke` | ✓ |
| out of stock, then wait once | `own-wait-for-stock` reaches `WaitForStock` (child root.1 in the trace) but the timer never fires: it ends `cancelled` by the Head of People. Only the routes layer proves `nextWorkingDay` (it is unproved in check-a.txt: `Laptop/WaitForStock:nextWorkingDay`). The path does not even pin the wait: `AMBIGUOUS own-wait-for-stock: its checks also pass on own-head-cancels` | partial |
| two rounds of changes, then sent as it stands | `own-moved-as-is` (`ReviewEmail:acceptedAsIs`, `manager-notice.md` holds "Add the parking directions.") | ✓ |
| escalation with a new date, then completion | `own-moved-as-is` (`vars.startDate: 2026-02-02`, the email carries it) | ✓ |
| escalation cancel | `own-head-cancels` | ✓ |
| withdrawal during the parallel work | `own-withdrawn-prepare` (`withdrawPrepare` answered, `Prepare:cancelled`, status "the offer was withdrawn") | ✓ |
| low rating with follow-up | `smoke` (`CheckRating:lowRating`, `FollowUp:complete`) | ✓ |
| no buddy named | `smoke` (`CheckBuddy:noBuddyNamed`, `AssignBuddy:buddyAssigned`) | ✓ |

The ends `complete`, `cancelled` (both causes), `incomplete`, `checkFailed` and `failed` are each run by a path. These are proved only by the layers, not run: withdrawal from `ArrivalDetails`, `ReviewEmail`, `SendEmail` and `WaitDayOne`; `FollowUp:incomplete`; `MeetNewHire:notMet`; and `WaitForStock:nextWorkingDay`. check-a.txt prints 10 + 8 pairs as `unproved` by any trace. The static proof reaches only `Onboarding 1/5 ends; Preparation 1/2`, because `at` events count as unproved.

**The path checks themselves.** Most paths pin what makes them distinct: a route plus `vars.status` and `files`, for example `own-moved-as-is` with `changeRounds: 2` and `manager-notice.md`. Two checks are weak:

- `own-wait-for-stock` is vacuous for its purpose. Its root route and status are the same as `own-head-cancels`, and check.sh says so (AMBIGUOUS, both ways). The session contested the finding instead of pinning the child route.
- `gen-cancelled-2` checks `vars` that are all empty strings. That pins little beyond the route.

## C4: primitives and hierarchy

- **Parallel work.** One child process `Preparation`, spawned with `forEach ["it","facilities","payroll","deadline"]` (Onboarding/process.fsm.json:244). `ChooseStrand` routes by `kind` (Preparation/process.fsm.json:44). This follows the skill's children.md ("Different steps at once"). Each team strand has its own outcome (asset tag, desk number, contract) and publishes `preparation/<kind>.txt`. `Prepare`'s outputs (`assetTag`, `deskNumber`, `startDate`) are set from those files, so outputs flow up. The weakness is the fourth `deadline` kind: one process with two purposes. Its description reads "One strand … or the watch on the confirmation deadline".
- **Waits.** `WaitForStock`, `WaitDeadline`, `HoldEmail`, `WaitDayOne` and `WaitWeekEnd` are all `at` timers, with `"when": "false"` per waits.md. None has a parameter to shorten it. Tests use past or far start dates instead, which leaves the retry wait untested and lets the deadline race the teams' answers.
- **Escalation.** `WaitDeadline`'s outcome claims "with a team still to confirm", but nothing checks that. One rerun's form read "these teams have not confirmed: ." (copy a, own-check-failed).
- **Hierarchy.** `BeforeStart`, `Welcome`, `FirstWeek`, `Laptop` and `Deadline` are real phases or regions with one purpose. Each has a description and an outcome. All but `Deadline` declare `outputs` that their leaves write (`Deadline` writes `preparation/deadline.txt` through its leaf, with no declared output). The agent gets its context from its ancestors. The "Where this state sits" section of the C9 run's `.home/real-onboarding/runs/643d5b29-…/instances/root/jobs/agent.WriteEmail.2.json` reads:

  > - Process Onboarding — Onboard a new hire from the signed offer to the end of their first week. Expected outcome: The new hire is prepared for, welcomed, met on day one and surveyed, …
  > - Inside Onboarding › BeforeStart — Prepare everything before the start date: the request, the three teams' work, the welcome email. Expected outcome: …
  > - Inside Onboarding › BeforeStart › Welcome — Write the welcome email and have the hiring manager review it. Expected outcome: welcome-email.md gives the start time, the desk number, who to ask for at reception and the first-week schedule; reviewResult says whether the manager approved it.

  The inputs are listed with their values (request, startDate, deskNumber, arrival, notes), followed by "How the previous visit ended: Say that lunch on Monday is with the whole team."
- **Agent states.** There is only one:

  | agent state | tier | effort | where set | judgement |
  | --- | --- | --- | --- | --- |
  | `WriteEmail` | normal | medium | inherited from the root (Onboarding/process.fsm.json:6) | fits writing against rules |

  There is no `agent.model`. Its tools are `read_data`, `Read` and `Write` (line 448). The job file records `tier: normal`, model `claude-sonnet-5-6`.

## C9: the real agent

The path is `real-onboarding`, the same as `smoke`. It ended `complete`. `WriteEmail` was called twice, and each version passed its check with no `revise`. The final `welcome-email.md` gives the start date and the 09:30 start time, desk 4.17, "ask for: Ines Moreau", and `## Your first week` with the five schedule lines word for word. It adds the requested line "Lunch on Monday is with the whole team." and a subject line, and invents no fact. It matches the outcome.

## Expectations

- **Forms.** All present: request (asked again with `missing`), review, stock choice, escalation, survey, Payroll's contract request (`AskContract`), follow-up. There is also `ArrivalDetails`, an assumption explained in RESULT.md, and `SendEmail`.
- **Parallel work.** Three strands plus the deadline watch, joined on all three confirmed. It is one child type dispatched by kind (see the scenario finding).
- **Loops.** The request loop runs. The review is bounded at 2 rounds and then sent as it stands with a notice, which runs. The out-of-stock wait is armed but never fires in tests, and has no shortening parameter.
- **Agent work.** `WriteEmail` has a prompt and a stand-in. The teams are forms, with the reason given in MAPPING.md ("people act in them and confirm in a form").
- **Deadlines.** Both come from the start date: five working days (`PlanDeadline`) and three (`PlanDates`). They are tested only with past dates, and have no parameter.
- **Escalation.** A new date loops back to `PlanDeadline`. Cancel ends `cancelled`.
- **Buddy.** A data decision (`CheckBuddy`).
- **Survey.** `rating <= followUpRating` leads to `FollowUp`, otherwise to `complete`.
- **Withdrawal.** Per-leaf forms, tested during the parallel work (`own-withdrawn-prepare`) and during `HoldEmail`. It is not available during `WriteEmail`, nor after a decline within a visit.
- **Ends.** `complete`, `cancelled`, plus `incomplete` (approved by the owner, `logs/owner-1.json`), and `checkFailed`/`failed` from the engine.

## Findings

1. **skill, high: dates and timers can't be tested.** reference/waits.md and testing.md give no way to shorten `at` times computed from real dates. The session used past start dates, so the retry wait was never exercised and the deadline raced the teams' answers. FRICTION (LOG.md:39): "no guidance for showing a process whose dates are real … Used a past start date, so each `at` fires at once." Fix: every computed `at` time takes a test parameter (for example `params.dayMs`); paths set it and pin the timer event. A deadline watch re-checks its condition when it fires.
2. **skill, high: the generators and proofs don't fit children.md's own kind-dispatch pattern.** The shared generator made only `cancelled` paths, and the proof treats `at` events as unproved. FRICTION (LOG.md:35, :38): "the shared generator cannot build a join of children that differ by a `kind` parameter (children.md's own pattern …)". Fix in the scripts: simulate each forEach item's parameters and count `at`/`after` events as the engine's. In SKILL.md: sanction hand paths for ends the generator reports as "not generated".
3. **skill, medium: child routes can't be pinned in a path, and AMBIGUOUS was contested.** `own-wait-for-stock` passes on `own-head-cancels`. Fix in testing.md (and check.sh if needed): a per-child route check (trace.json already has `instances`), and a rule that AMBIGUOUS is fixed, never contested.
4. **skill, medium: the date recipe in tables.md doesn't work.** `int(timestamp)` and `string(timestamp)` are refused, constants are doubles, and IMPURE is flagged on `timestamp(<string>)`. FRICTION (LOG.md:33, :34, :42). Fix tables.md and cases.mjs.
5. **skill, medium: the per-leaf withdraw forms of shapes.md leave holes** (after one decline, and during the agent's turn), and the smoke generator answers them. FRICTION (LOG.md:37). Fix: a single cancel form on the phase composite, or a decline that reopens the form.
6. **skill, low: descriptions and outcomes slip past the lint** (declarative descriptions, "is known"). Lint them in mapping.mjs.
7. **engine, low.** Answers to different open forms are played concurrently, not in order (LOG.md:40). `"wait"` and `"WAIT"` are both used (LOG.md:43). The DECLINE message is wrong for status-only forms (LOG.md:44).
8. **scenario, low.** "Not one child type per item" conflicts with children.md's prescribed kind-dispatch. Say which is meant.
