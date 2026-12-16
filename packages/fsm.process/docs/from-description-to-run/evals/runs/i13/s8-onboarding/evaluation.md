# Evaluation: i13 / s8-onboarding

Evaluator rerun (frozen scripts copy, `FSM_CLI` set) on two fresh copies `a` and `b` of the work folder, in `/tmp/claude-0/s/095379950585/scratchpad/eval-i13/s8-onboarding/`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` → `valid: FacilitiesSetup, ItSetup, Onboarding, PayrollSetup`, no warnings; `check.sh` on both copies: `validate: ok; build: ok`. |
| C2 | 3 | 15/15 scripted paths `PASS` on copy a and on copy b, no `AMBIGUOUS` line. Every minimum path of expectations.md is covered: happy (`happy`), missing field then complete (`incomplete-request`, twice), out of stock → other (`it-stock-other`), out of stock → wait (`it-stock-wait`, but through a decline of the stock form, not the `wait` choice), two rounds then as-is (`review-limit`), escalation move (`escalate-move`), escalation cancel (`escalate-cancel`), withdrawal during parallel work (`withdraw-children`), low rating + follow-up and no buddy (both in `incomplete-request`). Both ends `completed`/`cancelled` reached. |
| C3 | 2 | MAPPING.md quotes every sentence; chart matches it. Gaps: (1) "at most two rounds": the second change request is never drafted (`ReviewWelcome` trigger, `rounds >= MAX_ROUNDS` → `asIs`, onboarding.ts:136), a defensible but narrower reading (flagged in RESULT.md); (2) "withdrawn at any point before day one": `Escalate` opens no withdraw form, and withdrawing during `Request` is only a decline (`status: requestDeclined`). New end `notCompleted` for declines after day one is justified in MAPPING.md (not counted as invention). |
| C4 | 3 | People are `asks` with roles; BuddyCheck, ContractCheck, RatingCheck are triggers; three distinct child processes spawned together under keys `it`/`facilities`/`payroll` (Onboarding handler `Prepare`); `WriteWelcome` has a prompt, a stand-in (`scripted/welcome.ts`) and tools `read_data, Read, Write`; waits are clock triggers on parameters (`AwaitSend`, `AwaitDayOne`, `AwaitRestock`, `Prepare`'s deadline); child results reach the parent through `confirmations/<team>.json` read in `Collect`. |
| C5 | 2 | Descriptions imperative, outcomes checkable (file and variable names). A few events name two facts: `StockChoice.wait` ("chose to wait, or declined to choose"), `Escalate.cancel`, `ReviewWelcome.asIs`. Composite outcomes are produced by their children (MAPPING.md "Goals"). |
| C6 | 3 | Every trigger reads only watched keys (e.g. `Prepare` watches `job:*`, `var:pending`, the clock and the four date vars it reads via `at()`); one event per return; fixed spawn keys; handlers only write fixed values (`Prepare` skips teams with a shared confirmation, idempotent); the only loop without a person (`WriteWelcome` fix) is bounded at 3; only `@statewalker/fsm.process/triggers` imported. |
| C7 | 3 | Copies a and b: same end on all 15 paths, same instance count per path (4, 5 for `escalate-move`, 1 for `request-declined`) and identical md5 of every data/shared file per path. |
| C8 | 3 | LOG.md: 2 direct validate runs (01 chart only, 02 valid), 4 check.sh runs all passing first time, no dead end, 17 min 38 s. |
| C9 | pass | `check.sh a claude real-review-changes` → `PASS real-review-changes (completed)`, two `claude` visits of `WriteWelcome` (34 s). `outbox/welcome.md` holds start date 2027-01-18, 09:00, desk D-12, "ask for: People Operations", a `## First week` section with each day marked as a proposal, and the Elm Street parking entrance asked for in review (applied in the revision). |

**Total: 22 / 24.**

## Path checks

Each path pins its distinguishing states (`route` with `!` exclusions, `visits`, `children` for `escalate-move` — IT respawned, 2 ItSetup — and form messages such as `escalate#2: valid new start date`). No vacuous check found; no `AMBIGUOUS`. Weak spots: `withdraw-children` does not check the children were cancelled; `it-stock-wait` reaches `wait` only by a decline; `withdrawWelcome`, `withdrawReview`, `withdrawDayOne` are untested (patterns.md asks one path per kind of leaf withdrawn).

## Expectations

- Forms: all present (request with optional buddy, review, stockChoice, escalate, survey, askContract, followUp). ✓
- Parallel: three different child processes, joined on all `done`, each with its own outcome. ✓
- Loops: request until complete ✓; review bounded with notice to the manager (`manager-notice.md`) ✓ (reading noted in C3); restock wait one working day, shortened by `workingDayMs` ✓.
- Agent: welcome email with prompt and stand-in; teams as forms, explained in MAPPING.md. ✓
- Deadlines: clock triggers from parameters (`today`, `workingDayMs`), shortened in tests. ✓
- Escalation: move loops back with the deadline recomputed (`escalate-move`, email carries 2027-01-25); cancel → `cancelled`. ✓
- Buddy assigned when none named (data decision `BuddyCheck`). ✓
- Survey ≤ 2 → follow-up, else completed. ✓
- Withdrawal: transitions at `BeforeStart`, tested during parallel work and during a wait. ✓ (Escalate not covered.)

## Findings

1. **skill, high** — reference/patterns.md "A wait or a deadline" covers only dates given as `$NOW+<ms>` start parameters, not a date filled in a form, nor working days. LOG.md: "FRICTION: the source's start date is filled in a form, but patterns.md ("A wait or a deadline") only covers a date given as a start parameter…", "FRICTION: … the engine has no calendar". Fix: add the `today` + `dayMs` mapping (deadline = t0 + days(today, date) × dayMs, Mon–Fri unless a calendar is named) to patterns.md and its clock trigger to code.md.
2. **skill, medium** — reference/patterns.md line 57 ("no handler" for an agent leaf) contradicts line 82 (an agent at work opens a `withdraw<State>` form); line 82 also asks one path per kind of leaf withdrawn, then lists only two. LOG.md: "FRICTION: patterns.md says 'every leaf … (an agent at work) also opens a small form (withdraw<State>)', but 'Agent work' says an agent leaf has 'no handler'." Fix: allow a handler that only opens forms on an agent leaf; make the path rule one list of kinds (timer, children, agent, person's form).
3. **skill, medium** — re-entered fan-out: chart.md line 36 does not say how a handler knows which children are done, testing.md line 20 not what id a re-spawned child gets. LOG.md FRICTION 14:23:30, 14:23:35. Fix: name the shared-data confirmation pattern in chart.md and "ids count every spawn of the run" in testing.md.
4. **skill, low** — SKILL.md rule 5 vs testing.md line 45 on `childFailed`; the job outcome shape only as a type in code.md line 25 (FRICTION 14:23:40, 14:23:45). Fix: say when `childFailed` may stay unrouted; add a join example reading `job:<key>.outcome.event`.
5. **scenario, low** — "at most two rounds" has two readings; expectations.md should choose one or accept both.
6. **skill, low** — the skill did not lead the session to a withdraw form on the escalation form or to run the explicit `wait` choice. Fix in patterns.md "Cancel at any point" and testing.md as in evaluation.json.
