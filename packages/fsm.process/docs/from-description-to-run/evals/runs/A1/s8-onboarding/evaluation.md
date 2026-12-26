# Evaluation: A1, s8-onboarding (skill v20)

Evaluator reruns in `/tmp/claude-0/s/950942491383/scratchpad/eval/A1/eval/s8-onboarding/` with the scripts frozen from skill v20 (`…/skill-v20/…/A-skill/skill/scripts`), `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. Copies `a`, `b` (scripted) and `c` (real agent).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes` → `valid: Onboarding, TeamPreparation`, rc 0, no warnings; `cli build processes --home <tmp>` → both bundles, rc 0; `check.sh` prints `validate: ok; build: ok`. |
| C2 | 1 | Rerun on `a` and `b`: `PASS as-it-stands (completed)`, `PASS escalation (cancelled)`, `PASS smoke (completed)`, `PASS unconfirmed-withdrawn (cancelled)`. Of the 10 minimum paths, 7 are run: happy end `completed` (smoke/as-it-stands; no pure happy path with rating 4, credited), missing field once (smoke), out of stock → other model (smoke), two rounds → as it stands (as-it-stands), escalation cancel (escalation), low rating + follow-up (smoke), no buddy (smoke). **Not run:** out of stock → wait once (`ChooseModel:waiting`, `PlanRetry:planned`, `AwaitRetry:retryDue` listed unproved), escalation with new date **then completion** (both `moved` paths end `cancelled`), withdrawal **during the parallel work** (`Prepare:withdrawn` unproved; the path withdraws at `ReviewEmail`). The owner's `incomplete` end is reached by no run. Only proved by the layers (proof.md): `incomplete`, `failed`, `checkFailed`, `childFailed`, the wait loop. 7/10 < ¾ → 1. |
| C3 | 3 | MAPPING.md covers every sentence: request + return loop (`CheckRequest`/`CompleteRequest`), the three teams in parallel (`Prepare` spawns), stock question to the manager (`ChooseModel`, roles `hiring manager`), next-working-day retry (`PlanRetry`, `AwaitRetry`), Payroll asks People Ops (`CheckContract`, `AskContract`), agent email, bounded review (`CheckRounds`, owner: no third review), send 3 working days before (`HoldEmail` `at emailAt`), notice to manager (`SendEmail` → `manager-notice.md`), escalation timer (`Prepare` `at escalateAt`) with move/cancel, buddy check/assign/meet, end-of-week survey, rating ≤ 2 follow-up, withdrawal. Additions (`incomplete` end, `kept`, `dateUnusable`) come from owner answers or declined forms and are recorded. Teams as forms justified ("done by the teams in their own systems; the process records their confirmation"). |
| C4 | 1 | Primitives right: people are asks, decisions are tables, waits are `at` timers, the agent state has a prompt, a stand-in (`scripted/standins.json`, first draft sent back on purpose) and `Read`/`Write`; children report via `shared/confirmations/*.txt` and `children.all(...)` in `Prepare`. **Hierarchy missing:** `Onboarding/process.fsm.json` has 22 leaves directly under the root, no composite, so no phase has a description/outcome/`outputs`; the withdrawal is 8 copied forms (`withdrawFillRequest` … `withdrawAwaitDayOne`) instead of one transition on a pre-day-one composite. **Children:** one generic `TeamPreparation` with `PickTeam` branching on `params.team` and a generic outcome ("confirmations/<team>.txt holds the team's confirmation"), where expectations ask for three different children with their own outcomes. Agent states: `WriteEmail` tier `normal`, effort `medium` (own) — fits (writing against rules). Prompt context "Where this state sits" (`.home/smoke/runs/<run>/instances/root/jobs/agent.WriteEmail.1.json`): "- Process Onboarding — Onboard a new employee, from the signed offer to the end of their first week. Expected outcome: The onboarding is complete: the survey is in and, when its rating is low, the follow-up conversation is held; or it is closed as incomplete with what is missing, or cancelled with its cause." — only the root, as there are no ancestors; the rest of the context is the hand-written prompt naming variables. |
| C5 | 3 | Descriptions are imperatives ("Hold the welcome email until it is due…"), outcomes checkable ("startAt, emailAt, escalateAt and weekEndAt hold…"), each event names one fact ("The join found a team that cannot confirm."). Root outcome is produced by `Close`/`Cancel` (MAPPING Goals). Minor: `Prepare`'s outcome names only the confirmed case. |
| C6 | 3 | Tables only; the only code is the fixed stand-in player (`lib/standins.ts`, imports only `../scripted/standins.json`) and `scripted/index.ts`. Spawn keys fixed (`it-v1`, `facilities-v1`, `payroll-v1`). The person-free loop `WriteEmail:revise` is bounded (`rounds`, `checkFailed`). `PlanRetry` reads `state.enteredAt` (lint IMPURE, contested: fixed per visit, so replay-stable). |
| C7 | 3 | `a` and `b`: identical summaries; per path same end, same instance count (smoke 4, as-it-stands 4, escalation 7, unconfirmed-withdrawn 5) and same md5 over every `.md`/`.txt` of the run (e.g. smoke `f1a01225…` both). |
| C8 | 3 | LOG.md: 3 direct validates (`logs/01`, `02`, `04`), 9 check.sh runs, 13 min 22 s (metrics.json `wallSec` 819, $9.89). One refused path (a race) fixed in one step; no dead end. |
| C9 | pass | `check.sh c claude real-changes` (detached): `PASS real-changes (completed)`, `agent.WriteEmail.1.json: claude`, `agent.WriteEmail.2.json: claude`. `sent-email.md` holds 09:30, desk 4-12, Dana Reyes, `## Your first week` with all three lines, and the manager's change "The team will take you to lunch at 12:30."; `onboarding-record.md` "Follow-up: held", "Missing: nothing". The `started` job-status harness bug did not trigger; no scratch change to trace.mjs was needed. |

Total C1–C8: **20 / 24**.

## Expectations

| expectation | met? |
| --- | --- |
| forms (request re-asked, review, stock question, Head of People, survey, contract request, follow-up) | yes, all present |
| three different children spawned together, joined, each its own outcome | partly: spawned together and joined, but one generic type branching on `team` |
| loops: request completion, review bounded at 2, out-of-stock retry next working day (shortened by a parameter in tests) | first two run; the retry is never run and has no parameter to shorten it (computed from `state.enteredAt`) |
| agent writes the email, with stand-in | yes |
| deadlines as clock triggers from parameters, shortened in tests | yes (`emailLeadDays`, `escalationLeadDays`; tests use a past start date and `escalationLeadDays: -1000`) |
| escalation: new date loops back, cancel ends `cancelled` | modelled; the loop back is run but never to completion |
| buddy assigned when none named | yes (smoke) |
| survey ≤ 2 → follow-up; else completed | yes (smoke 2, as-it-stands 3) |
| withdrawal any time before day one, tested during parallel work | modelled; tested only during the review |
| ends `completed`, `cancelled` | both run |

## Path checks

No `AMBIGUOUS` line. Each path pins its route (`route`, including `!FollowUp`, `visits ReviewEmail: 2`, `children TeamPreparation: 4`) and its files (`manager-notice.md` "goes out as it stands" vs `!manager-notice.md`), so they distinguish themselves. `smoke` checks `vars` with computed dates (`startAt`, `emailAt`, `weekEndAt`), which pins the date arithmetic. No vacuous check found.

## Static layers (rerun)

`routes: ok`, `dataflow: ok`, 5 RULE findings (GAP CountDays, DECLINE ReviewEmail, GAP AwaitWeekEnd, IMPURE PlanRetry, GAP AwaitRetry), all contested in RESULT.md with reasons the evaluator accepts. `proof: Onboarding 4/6` because `at` events are ✗. `proof.md:11` proves `completed` through `Survey:surveyDeclined → Close:completed`, a route the data forbids (surveyDeclined sets `gap`).

## Findings

See `evaluation.json`. Most important:

1. **skill, high** — no hierarchy and a generic child: chart.md / children.md conflict ("FRICTION: children.md asks for one composite per kind in a branch child, chart.md for composites only where states share cells. Instead: TeamPreparation is flat."). Fix: phases as composites with outcome/outputs; an any-time cancel as one transition on the phase; one process type per differing parallel item.
2. **skill, high** — 3 of 10 minimum paths and the `incomplete` end never run, while check.sh prints all PASS with only "unproved" lines. Fix: testing.md requires a path per end and loop row; show how to test `at` timers and a cancel while children run; check.sh flags uncovered loops/ends as failures.
3. **skill, medium** — static proof/cases false positives (`at` timers ✗, GAP on wait-only leaves, DECLINE on approval `""`) and a data-inconsistent proof route. Fix in scripts/static.mjs and scripts/cases.mjs.
4. **skill, medium** — tables.md wrongly says no date arithmetic; `int(timestamp)` unavailable undocumented; `state.enteredAt` flagged IMPURE.
5. **engine, low** — A2 on an agent state's own rule-set variables vs chart.md; cancel form cannot interrupt an agent turn.
6. **scenario, low** — reword "Not one child type per item".
