# Evaluation — i17 s8-onboarding (skill v19)

Evaluator reruns: scripts frozen in `/tmp/claude-0/s/095379950585/scratchpad/eval-i17/s8-onboarding/scripts`. I ran `check.sh` on copies `a` and `b` (scripted, every path) and `check.sh c claude real-main` (real agent). I also ran `check.sh --mapping a`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt` (rerun): `valid: Facilities, ItSetup, Onboarding, Payroll`; both copies print `validate: ok; build: ok`. |
| C2 | 2 | All 10 scripted paths PASS on both copies (`long`, `main` completed; `overdue-moved`, `request-declined`, `unconfirmed-stopped`, `withdraw-review`, `withdraw-teams`, `withdraw-welcome` cancelled; `survey-declined` notCompleted; `welcome-bound` checkFailed). 9 of the 10 minimum paths in `expectations.md` are covered. `long` covers missing field, out of stock then other model, out of stock then wait (`LaptopChoice:switched`, `LaptopChoice:wait`, `Retry:retry`), two rounds then as it stands, low rating with follow-up, and no buddy. `main` is the happy path. `unconfirmed-stopped` is the escalation cancel. `withdraw-teams` is the withdrawal during parallel work (children 1/1/1). One path is missing: **escalation with a new date then completion**. `overdue-moved` does move the date and loops back (`Teams:2` visits, 6 children, `Teams:confirmed`, `Review:approved`), but then it ends `cancelled` by a withdrawal at `SendWait`. The reason: the Head's new date is a calendar date (`2099-03-02`), and a shortened test clock cannot reach it (LOG.md:10 FRICTION). |
| C3 | 3 | MAPPING.md:7-34 places every stage, decision, person, wait and parallel group of the source: request loop, three teams, out of stock with wait, contract request, join, welcome writer plus review bound, send three days before, five-day escalation, Head's move or cancel, buddy named or assigned, end of week, survey, follow-up, withdrawal before day one. The Cast (MAPPING.md:88-104) names all eight people of the source. Every assumption is marked: People Ops records withdrawals, start time is a parameter, the reception contact, a decline goes to escalation, and the new `notCompleted` end after day one (MAPPING.md:36-46, RESULT.md:67-81). Nothing unmarked is invented. |
| C4 | 3 | People are `asks`. Data decisions are triggers (`Contract`, `Buddy`, `Rating`). Three distinct child processes are spawned together (`Onboarding/handlers/main/onboarding.ts:29-44`) and joined on `shared:/teams/*.json` (triggers/onboarding.ts:68-91), each with its own outcome (asset tag, desk, contract). `Welcome` is an agent with tools `read_data`, `Read`, `Write`, a prompt and a stand-in (`scripted/welcome.ts`). The waits are clock triggers on parameters (`startAt`, `workingDayMs`). Child results reach the parent through shared data. |
| C5 | 2 | Descriptions are imperatives and outcomes are checkable. Three gaps. (1) `revise` is two facts joined by "or": "breaking its format, or unchanged after the manager's notes" (Onboarding/process.fsm.json, Welcome events), against chart.md:12. (2) `noDate` ("The Head of People chose to move the date without a valid new date") and `unusable` ("People Ops gave a … of spaces only") name a person as sender, while the Cast (MAPPING.md:100) lists both under `(check)`. (3) The root outcome says the email "went out three working days before the start date" on every route. But a review that ends after that time sends at once (MAPPING.md:42), so this fact needs a "when …". |
| C6 | 3 | The only engine import is `observe` from `@statewalker/fsm.process/triggers` (4 files). Each trigger reads only the keys it watches (Teams reads `job:${k}` under `job:*`; the clocks watch `clock`) and returns one event. Spawn keys are fixed per round (`${team}-r${ctx.visit}`), with `pending` assigned. Handlers set values and never increment; Publish reads before it writes, with the version. The only loop with no person in it (Welcome's check) is bounded at 3 (`tries >= 3`). |
| C7 | 3 | Copies `a` and `b` give the same end on every path. The traces differ only in `startAt` (`$NOW`). Child counts and files are identical (diffed with `jq -S`, `startAt` excluded). |
| C8 | 3 | LOG.md:42-45: 3 standalone validates (one P11 fix), 10 check.sh runs, about 25 min. Two quick `main` failures: the agent check was too strict, and a child route lacked its `root.3/` prefix. One costly detour: `withdraw-welcome` hung 300 s (`logs/09-check-all.txt`: `NOT ENDED … no end within 300s`), fixed with a `slowMs` stand-in entry. No path was abandoned. |
| C9 | pass | `check.sh c claude real-main` → `PASS real-main (completed)` with `agent.Welcome.1.json: claude` and `agent.Welcome.2.json: claude` (25 s). `outbox/welcome-email.md` has every outcome line (`Start time: 09:00 on 2026-12-26`, `Desk: 3-14`, `Ask for at reception: Joel Park`, `## First week` with five days) and the manager's bike-storage note applied in visit 2. The agent added a note that 2026-12-26 is a Saturday, which comes from the shortened test clock, not from a defect. |

Total C1–C8: **22 / 24**.

## Path checks

None of the paths prints `AMBIGUOUS`. Each path pins what makes it distinct:

- `request-declined` checks `status: declined`, `unconfirmed-stopped` checks `cancelledByHead`, and every withdrawal checks `withdrawn`, so the three `cancelled` causes are told apart.
- `main` checks `!outbox/manager-notice.md`, and `long` checks the notice's text.
- `welcome-bound` checks `visits.Welcome: 3`.
- `withdraw-teams` checks the children counts.
- `overdue-moved` checks `Teams: 2` visits and the six children.

No `forms` or `vars` check is vacuous. One weakness: `overdue-moved` ends by a withdrawal, so nothing checks that a moved date reaches completion.

## Cast

`MAPPING.md` has a `Cast` section (lines 88-104).

- **Roles:** it names all eight roles the source names (hiring manager, People Ops, IT, Facilities, Payroll, Head of People, buddy, new hire), plus the `(check)`, `(decision)`, `(clock)`, `(join)` and `(handler)` senders. The chart names roles, never people: root `roles` lists all eight, and each leaf lists its participants.
- **Form addressees:** every form's `addressee.roles` is the role whose answer ends the state. `request`, `review` and `laptopChoice` go to hiringManager, `escalation` to headOfPeople, `contract`, `assignBuddy`, `followUp` and every `withdraw*` form to peopleOps, `meet` to buddy, `survey` to newHire.
- **Event senders:** most event descriptions name their sender. The exceptions are `noDate` and `unusable` (C5 above).
- **Clock roles:** `ItSetup/Retry` carries `roles: [it]` although it is a clock state.
- **Engine failures:** `Welcome`'s `failed` has no description, so it carries no domain wording, and no `timedOut` is used.
- **Cost:** the cast rules cost the session no `FRICTION:` line. The Cast was written in one pass (LOG.md:13).

## Known v19 defect

`check.sh --mapping` at step 3 reports `no path file` for rows naming paths not yet written. The session hit it and logged it:

> FRICTION: step 3's "done when check.sh --mapping prints MAPPING.md: ok" cannot hold before step 5 … Did instead: took "every chart key present" as step 3's bar and reran the lint after writing paths. (LOG.md:18)

It cost one extra lint run, and it is not docked. My rerun of `check.sh --mapping` now prints `MAPPING.md: ok`.

## Findings

1. **skill, high — dates a person gives in a form have no test-time recipe.**
   - Friction: "the source's dates are calendar dates in a form … waits.md only gives 'a start parameter in epoch ms, paths `$NOW+<ms>`'; `$NOW` becomes a bare number, so it cannot fill a string date field, and the CLI has no fake clock" (LOG.md:10); "'working days' — no reference says how to count them" (LOG.md:11).
   - What the session did instead: it invented `workingDayMs` scaling. The Head's moved date stays absolute, so "escalation with a new date then completion" cannot be run.
   - Fix: in `reference/waits.md`, add a recipe for dates given in forms. Either the trigger reads a form's date as an offset from `startAt` in test units, or `$NOW`-relative ISO values are offered in answers (for example `$NOW_DATE+<days>`, which would need CLI support). Add one sentence on working days: weekends skipped, holidays a parameter or out of scope. In `reference/testing.md`, say a move-the-date loop needs a path that completes with the new date.
2. **skill, medium — a withdrawal while an agent works cannot be driven with the stand-ins as taught.**
   - Friction: "with stand-ins the agent's visit ends before the CLI can answer the withdraw form … nothing in agents.md/testing.md says how to make a stand-in take time. Did instead: a `slowMs: 4000` entry in the stand-in's judgment table" (LOG.md:29).
   - Cost: the path first hung for 300 s (logs/09).
   - Fix: in `reference/shapes.md`, where it asks for a withdraw path per kind of leaf, and in `reference/agents.md`, add that the agent case needs a stand-in delay. That delay is a judgment-table entry keyed like the others (`slowMs`), and the path's `CHECK_LIMIT` must exceed it. Also, in `scripts/check.sh`, report a path that waits on a form already closed instead of waiting out the 300 s.
3. **skill, medium — the "one fact, one sender" re-read at step 3 let an "or" event and person-worded check events through.**
   - `revise` joins two facts with "or" (chart.md:12). `noDate` and `unusable` name a person as sender, while the Cast lists them under `(check)`.
   - Fix: in `scripts/mapping.mjs` (`--mapping`), warn on event descriptions containing ", or " / " or " between clauses. Also warn when an event the Cast lists under `(check)` or `(decision)` has a description that does not start with "The check" or "The … read". In `reference/chart.md`, add the example "The check found no valid date in the Head of People's answer." beside the reject/decline example.
4. **skill, low — step 3's root-outcome re-read missed a route.** The root's "went out three working days before" is false when the review ends late. In `SKILL.md` step 3, add to the "(a fact some routes skip says 'when …')" rule an example of a timed fact a late person can skip.
5. **engine, low — the claude adapter's job file has no summary.**
   - Friction: "for the claude adapter `outcome.call.summary` was undefined here (the files were there in `outcome.files`)" (LOG.md:36).
   - Fix: fill `outcome.call.summary` in the claude adapter, or change `reference/agents.md` to say that real runs are read from `outcome.files`.
6. **engine, low — a child route step without its instance prefix gets an unhelpful error.**
   - Friction: "my first route named a child state without its instance prefix and the check said only 'not found after Request'" (LOG.md:37).
   - Fix: when a route step names a state that exists only in a child, the `check.sh`/trace route matcher should suggest `root.<n>/<State>`.
7. **scenario, low — the moved-date-then-completion path is hard to run with calendar dates.** `expectations.md` asks for "escalation with a new date then completion", but with dates given as calendar days a shortened test clock cannot reach the new date. Either accept a path that shows the loop back with the deadline recomputed (as `overdue-moved` does), or say in the scenario that the Head's date may be given relative to the old one.
