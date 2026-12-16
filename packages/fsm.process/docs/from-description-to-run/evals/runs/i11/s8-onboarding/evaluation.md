# Evaluation — i11 / s8-onboarding

Reran on copies with a frozen copy of the skill scripts (`/tmp/claude-0/s/095379950585/scratchpad/eval-i11/s8-onboarding/{scripts,a,b}`), `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, `CHECK_LIMIT=90`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: Facilities, It, Onboarding, Payroll`, no warnings; check.sh `validate: ok; build: ok` on both copies. |
| C2 | 2 | 11/11 PASS on copy a and copy b (no `AMBIGUOUS` line). Of the 10 minimum paths, 9 are covered: happy, missing field (`request-incomplete-buddy-followup`, `request#2` names "missing role", "laptop choice"), out of stock → other model, out of stock → wait (twice), two rounds then as it stands (`review-limit`, `manager-notice.md`), escalation move (`Send on: 2027-03-24` for new start 2027-03-29: deadline recomputed), escalation cancel, low rating + follow-up, no buddy. "Withdrawal during parallel work" is not tested: `team-declined` is Facilities declining its form (`status: declinedBy:facilities`), and `offer-withdrawn` declines the request form before any child exists. 9/10 ≥ ¾. |
| C3 | 2 | MAPPING.md maps every stage, person, wait and the parallel group (steps 0–7) and the chart follows it. Omission: the offer withdrawn "at any point before day one" is not an event of the chart; it exists only as declines of whichever form is open, and during `AwaitSendDate`/`AwaitDayOne`/`WaitNextDay` only as the engine's run cancel (MAPPING.md row 7, RESULT.md decision 8: "not drawn, not tested"). Minor: the badge has no field (decision 12). Declines after day one routed to `cancelled` follow the rubric's allowance. |
| C4 | 3 | People are asks (8 roles); data decisions are triggers (`BuddyCheck`, `Payroll/ContractCheck`); three different child processes spawned together by `Prepare` with a join on `job:*` (`children {"It":1,"Facilities":1,"Payroll":1}`); `WriteWelcome` is an agent with prompt, scripted stand-in and `Write`; waits are clock triggers (`AwaitSendDate`, `AwaitDayOne`, `AwaitWeekEnd`, `It/WaitNextDay` with `dayMs`); children publish to `shared/teams/*.json` read by the parent. |
| C5 | 2 | Descriptions are imperatives and outcomes checkable (`welcome.md names the start date, the start time, the desk number ...`); composites' outcomes are covered in MAPPING.md "Goals". A few event descriptions carry two facts: `Escalate.cancelled` "cancelled the onboarding or declined the form", `WriteWelcome.incomplete` "misses a required item, or a requested revision left it unchanged". |
| C6 | 3 | Only `@statewalker/fsm.process/triggers` imported; triggers read only watched keys and return one event; spawn keys fixed per visit (`it`, `it-r2`...); the no-person loop is bounded (`tries + 1 >= 3` → `checkFailed`); the review loop bounded at two rounds. Nits: `Request` watches `clock` only for `d.now()`; the stand-in parses the engine's prompt heading "## How the previous visit ended" to tell a revision. |
| C7 | 3 | Both copies: same ends for all 11 paths; traces identical after removing timestamps (`requestedAt`, ISO times); same child counts (3 per path with children, escalate-move `It: 2`) and same files (count and content). |
| C8 | 3 | LOG.md: 3 validate attempts (one H1 error: `enum` on boolean/integer), 2 scripted check runs (both 11/11), 3 real runs, no dead end, 12:08 → 12:26. |
| C9 | pass | `check.sh a claude real-revise` → `PASS real-revise (completed)`, `agent.WriteWelcome.1/2: claude`. `welcome.md` names 2027-03-15, 09:00, desk 3.14, "ask for: Dana Reyes", the Elm Street parking line from the manager's change, and a `## First-week schedule` with the buddy Sam Ortiz on Monday. |

Total: 21 / 24.

## Path checks

Each path pins what makes it distinct: routes with `!` exclusions (happy excludes `AssignBuddy`, `FollowUp`, `Escalate`, `TellManager`, `StockChoice`, `AskContract`), visit counts on every loop (`root.1/Setup: 5`, `Review: 5`, `WriteWelcome: 3`), form notes (`"Ready needs the asset tag"`, `"later than 2027-03-15"`), and `status` vars that tell the three `cancelled` paths apart (`withdrawn`, `cancelledByHead`, `declinedBy:facilities`). No vacuous check found; no `AMBIGUOUS` line.

## Findings

1. **skill, high** — no pattern for "cancel at any point of a phase". FRICTION: "the skill gives no rule for 'the offer is withdrawn at any point' while no form is open (waits)". Fix in `reference/patterns.md`: a composite (`BeforeDayOne`) with a `withdrawn` transition driven by a standing ask or a trigger on a shared file, answerable while children run or a timer waits; `reference/testing.md`: a path withdrawing during the parallel work and one during a wait.
2. **skill, medium** — absolute-date deadlines have no clock-faking pattern; the real-calendar branch is untested. FRICTION: "no way to fake the clock in `run` ... The source's deadlines are absolute". Fix in `reference/code.md`/`testing.md` (a standard helper plus a compressing knob, and one path with real past dates), or an engine `--now` option.
3. **skill, medium** — `patterns.md` line 10 sends every unnamed decline to the source's non-success end even when that end is scoped ("before day one"). FRICTION: "declines after day one ... also end `cancelled`, which the source reserves for before day one". Fix: a new `declined` end for declines outside the scoped end's phase.
4. **skill, low** — `reference/chart.md` line 44: say `enum` is for strings only; `patterns.md`: say leaving a spawning state cancels its running children (found by the session in `src/core/engine.ts`).
5. **engine (scripts), low** — `check.sh` overwrites `logs/check/summary-claude.txt` on each real run; append or name it per path.
6. **scenario, low** — say whether a team's own decline counts as "withdrawal during parallel work".
