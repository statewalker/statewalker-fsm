# Evaluation: s8-onboarding (session A2, alternative A, skill v21)

Evaluator reruns, from the frozen scripts `scratchpad/skill-v21/scripts` copied to `scratchpad/eval/A2/eval/s8-onboarding/scripts`, with `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. Copies `a` and `b` of the work folder, homes and `logs/check` removed first, were checked one after the other (`check-a.txt`, `check-b.txt` in the scratch folder).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict` → `valid: Onboarding, TeamTask`, no warning; `cli build … --home` prints both bundle hashes, rc 0. |
| C2 | 2 | 8 of the 10 minimum paths are run and pass (details below); "out of stock then wait" is never run; "escalation, new date, then completion" is run only by an escalation from a declined team (not the deadline) that ends `incomplete`, and that path is flaky. Four generated paths in `paths/` fail (see below). |
| C3 | 2 | Every stage, decision, person, wait and the parallel group are in the chart and `MAPPING.md`. One invention: a third end `incomplete` (survey or follow-up declined), not a source end and not `cancelled` (MAPPING "Ends"). Departures are documented (24 h for "next working day", no public holidays). |
| C4 | 2 | Forms for every person, data decisions as rules, a timer `at` for the escalation, send day, day one and week end, three spawned children joined. Gaps: `TeamTask/Equipment/AwaitStock` has `after: {"24h": "retry"}` hard-coded, not a parameter, so no test can shorten the wait and the loop is never run; the three teams are one child process `TeamTask` with a `Dispatch` on `owner` (one type per item, which the expectations warn against, though each branch has its own outcome); the withdrawal is seven copied `withdraw<State>` forms, which disable the engine's re-ask (see findings). No agent states: the source names People Ops as the writer of the email; `RESULT.md` says why. |
| C5 | 2 | Leaf descriptions are imperatives ("Fill in the onboarding request.", "Check whether the signed contract file is attached."), outcomes checkable, events one fact. Composite descriptions are not imperatives: `BeforeStart` "Everything before the start date: …", `FirstWeek` "The first week: …", `Prepare` "IT, Facilities and Payroll prepare …", `Equipment` "IT orders the laptop …". Composite outcomes are produced by their children (MAPPING "Goals"). |
| C6 | 3 | Tables only, no code imported; spawn keys fixed (`item + "-v" + string(state.visit)`), `skipIf` for confirmed teams; the only bot-only loop (`ReviewWelcome`) is bounded by `maxReviewRounds`. The `PlanDates` date arithmetic is one 600-character CEL expression (correct: `smoke` pins the dates), hard to maintain. |
| C7 | 2 | 17 of 18 path lines identical in `a` and `b`; files and child counts identical for `smoke`, `as-is`, `withdrawn`, `approved-withdrawn`, `late-cancelled`. `moved-date` differs: `a` PASS, `b` `REFUSED (surface deleted)`; four more reruns: PASS, PASS, PASS, REFUSED. In `b` the IT decline (`answers[4]`) ended `Prepare` with `teamUnconfirmed` before Payroll's `register` (`answers[2]`) was taken (`b/logs/check/moved-date.txt:57-61`). |
| C8 | 3 | `LOG.md`: 2 validate attempts (one E1 fix), 5 `check.sh` runs, 15 min 47 s (`metrics.json`: 903 s, $9.06). Two own path mistakes fixed in one round; one `CHECK_GEN=0` attempt refused by permissions. |
| C9 | n/a | No agent states (`ls processes/*/prompts` empty), so no real-agent path exists; nothing to rerun. |

**Total: 19 / 24.**

## C2 detail

Run by a passing path (both copies unless noted):

| expected | path |
| --- | --- |
| happy (all confirm, approved first time, rating 4) | partly: `as-is` (complete, rating 5, but three review rounds); "approved first time" only in `approved-withdrawn` |
| missing field once, then complete | `smoke` (`CheckRequest:requestIncomplete`) |
| out of stock, other model | `smoke` |
| out of stock, wait once | **not run**: `ChooseLaptop:waitForStock` and `AwaitStock:retry` are in the "unproved" list; static ERROR `RULE NO CASE TeamTask/Equipment/AwaitStock: retry` |
| two rounds of changes, sent as it stands | `as-is` (`manager-notice.md` contains "Say where to park.") |
| escalation, new date, completion | partly: `moved-date` escalates on `teamUnconfirmed` (declined stock form), moves the date, ends `incomplete`; flaky (C7). `Prepare:late → DecideStart:dateMoved` is "not generated" |
| escalation, cancel | `late-cancelled` (`Prepare:late`, `DecideStart:calledOff`) |
| withdrawal during parallel work | `withdrawn` (`Prepare:withdrawn`; the three children end `cancelled` in `ended/`) |
| low rating with follow-up | `smoke` (rating 2, `FollowUp:complete`) |
| no buddy named | `smoke` (`CheckBuddy:noBuddy`, `AssignBuddy:buddyAssigned`) |

Ends: `complete` (the scenario's `completed`) by `smoke` and `as-is`; `cancelled` by four paths; `incomplete` by `moved-date`. Only proved by the layers: `ChooseLaptop:waitForStock`, `AwaitStock:retry`, `FollowUp:incomplete`, `AssignBuddy:unassigned`, the withdrawals in `Request`, `WriteWelcome`, `SendWelcome`, `AwaitDayOne`. The proof itself proves only 1 of 3 root ends ("proof: Onboarding 1/3 ends"), since `static.mjs` does not count `at` timer events; `complete` and `incomplete` are shown only by hand-written runs.

Generated paths (v21): 12 `gen-cancelled-*`; 8 PASS, `gen-cancelled-2`, `-4`, `-9` `REFUSED (surface deleted)`, `gen-cancelled-3` FAIL (`route Prepare:teamUnconfirmed: not found after PlanDates`). No `walk-*.json` was generated: "not generated end complete (Onboarding/AwaitSendDay: no answer its form schema allows takes sendDay)". The session's diagnosis holds: in `gen-cancelled-2` the `withdrawWriteWelcome` answer is meant for the second visit and is played against the first.

## Path checks

- `smoke` pins the most: the route (22 steps), `welcome.md` contents, `!manager-notice.md`, the shared confirmations, and the computed `dates`. Good.
- `as-is` pins the three review rounds and the notice. `moved-date` pins `new-date.md` with "Already confirmed … facilities".
- `withdrawn` checks route and `status` but not that the children were cancelled.
- `AMBIGUOUS late-cancelled: its checks also pass on gen-cancelled-3`: its route `["Prepare:late","DecideStart:calledOff","Cancel:cancelled"]` does not exclude the moved-date loop; it needs `"!DecideStart:dateMoved"` or `visits`.

## Hierarchy (C4)

`Onboarding` → `BeforeStart` (phase where the offer can be withdrawn), `Cancel`, `FirstWeek`; `BeforeStart` → `Welcome`; `TeamTask` → `Equipment`, `ContractRegistration`. Each composite has a description, an outcome and declared `outputs` written by its leaves (`BeforeStart`: request, buddy, dates, status; `Welcome`: `manager-notice.md`, status; `Equipment`/`ContractRegistration`: `confirmation`), and cells for what stays inside (`welcome.md`, `arrival`, `laptop`, `contract`). The phases have one purpose each. The child's result reaches the parent through `shared/confirmations/<team>.txt`, checked by `skipIf` and the join. No agent states, so no tier or effort to judge and no "Where this state sits" prompt to quote.

## Findings

1. **skill, high — timers are neither proved nor testable.** `reference/waits.md:6` says "No test needs a short window: the layers prove the timer's route, and the smoke route avoids timers", and `reference/testing.md:3` "Write no path files by hand". But `static.mjs` does not count `at` events as the engine's (proof 1/3 ends), the generator makes no path through a timer, and `after` durations are literals. Result: the out-of-stock wait is never run, `complete` is reached only by hand paths with a past start date and `escalateDaysBefore: -4000`. FRICTION: "`static.mjs` counts an `after` timer's event as the engine's, but not an `at` timer's, so every end behind an `at` is `no route to it walks with the data`." and "the generator makes no path through a timer, and neither the CLI nor the skill moves the clock." Fix: in `waits.md` require every `after` duration to be a parameter (default the source's value) and every date an `at` on a variable from parameters; in `static.mjs` treat an `at` event like an `after` event; in the generator, emit paths through timers with the parameters set to fire them at once (`after` → `1s`, dates in the past), and drop "no test needs a short window".
2. **skill + engine, high — the withdraw form per leaf disables re-asks and breaks generated paths.** `reference/shapes.md:8` prescribes a `withdraw<State>` form on every long-waiting leaf; the engine re-asks only when no form of the leaf is pending (`src/definitions/event-tables.ts:1448`, `if (table.asks.some((id) => PENDING.has(status(id)))) return {};`), so with the withdraw form open an unusable answer leaves the leaf stuck; and the generator answers the first visit's withdraw form where it means a later one (`gen-cancelled-2/-4/-9` REFUSED). FRICTION: "The engine re-asks only when **no** form of the leaf is open … so with both, an unusable answer leaves the leaf stuck." and "A generated path meant to withdraw on a leaf's second visit answers the first visit's form instead". Fix: in `shapes.md` say that a leaf with a withdraw form needs explicit send-back events (no engine re-ask), or better, let an ask be marked `"standing": true` and exclude standing asks from the re-ask pending check; in the generator, address a withdraw answer to the visit it means (`<State>/<visit>/<form>`), or emit a `!` guard; and let `cases.mjs` skip `DECLINE` on a standing withdraw form (the session contests this finding).
3. **skill/scripts, medium — parallel paths race, and check.sh does not see it.** `moved-date` is REFUSED in 2 of 6 reruns: answers are played to whichever form is open, and the join's `teamUnconfirmed` ends `Prepare` before a sibling's answer is taken. FRICTION: "answers are not played strictly in order; each goes to its form as soon as one is open." Fix: in `check.sh`/`trace.mjs`, play an answer only after the run is quiet (no event pending) and in file order, or let a path say `"after": "<State>:<event>"` for an answer; and run each path twice in `check.sh` (or add a `--twice` flag) and print `FLAKY` when the two differ. In `reference/children.md` warn that a join rule firing on the first unconfirmed child cancels siblings mid-work, so a path must answer the siblings first.

Further findings:

4. **skill, medium** — generated paths cannot be taken over: `gen-*.json` have no `"generated"` key and are rewritten on each run, so the four failing ones stay in `paths/` against `testing.md` (FRICTION "generated paths cannot be taken over"). Fix: write `"generated": true` into `gen-*.json`, keep a file once the session removes it, and let a `paths/.skip` list names the generator must not write.
5. **skill, low** — `testing.md` gives `"expect": "wait"` for `cases.json`, `cases.mjs` compares with `WAIT` (FRICTION). Fix: accept both in `cases.mjs`, or correct `testing.md`.
6. **skill, low** — the version labels disagree (SKILL.md v21, testing.md title v20, item 8 v21) (FRICTION). Fix: one version line in SKILL.md only.
7. **skill, low** — `RULE GAP` on timer-only leaves (`AwaitWeekEnd`, `AwaitStock`) that `waits.md` prescribes (`"when": "false"`), and `SET FAILS` on `PlanDates` for start dates a prior check excludes. Fix: `cases.mjs` should not report GAP for a leaf whose only exit is a timer, and should build `PlanDates` cases from the upstream check's guard (or take `cases.json` `_params` as the only inputs when given).
8. **engine, low** — "surface deleted: an answer breaks the form's schema" is the message for an answer to a form that has been closed; it names the wrong cause. Fix: "the form `<id>` was closed before this answer (its state was left)".
9. **scenario, low** — expectations say the end is `completed`; the source's own wording ("the onboarding is complete") makes `complete` as fair. "Not one child type per item" is ambiguous with a single child process dispatching on the team; say whether three child processes are required.
