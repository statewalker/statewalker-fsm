# Evaluation: B2 / s2-incident-runbook (alternative B, hybrid)

Evaluator: a fresh-context sub-agent. Every claim below is from files read or commands rerun here, on copies in
`/tmp/claude-0/s/447329204693/scratchpad/eval/B2/s2-incident-runbook/` (`a`, `b`, `c`), with a frozen copy of the
skill's scripts (`…/scripts`) and `FSM_CLI=/tmp/claude-0/s/447329204693/scratchpad/wt/packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Summary |
| --- | --- | --- |
| C1 | 3 | validate and validate --strict clean, build ok |
| C2 | 3 | every end and loop has a passing path; the 15-minute timeouts run in a test copy with `2s` deadlines |
| C3 | 3 | every stage, decision, person and wait is in the chart; the open points are decided in RESULT.md |
| C4 | 2 | primitives right; tiers fit; but a flat 12-state root where the source has clear phases |
| C5 | 3 | imperatives, checkable outcomes, one fact per event, goals mapped |
| C6 | 3 | tables only, no code; agent loops bounded by `rounds`; person loops only unbounded |
| C7 | 3 | two fresh copies: the same 17 result lines, one instance each, identical data files |
| C8 | 2 | 1 validate by hand, 21 check runs, 1 send-back from the reviewer, one `--paths` run stopped |
| **Total** | **22 / 24** | |
| C9 | pass | real Claude path through both agent states and the rediagnose loop ended `resolved` |

## C1 Valid and built: 3

```
$ node cli.mjs validate a/processes          → valid: Incident
$ node cli.mjs validate --strict a/processes → valid: Incident
$ node cli.mjs build a/processes --home …    → Incident af6d2a08d5e5…
check.sh a: "validate: ok; build: ok", "routes: ok (Incident 40 pairs, 19 covering routes)", "cases: ok (12 table leaves, 1085 cases, 13 from cases.json)"
```

No warnings.

## C2 Every path runs: 3

`check.sh a` (all 17 files in `paths/`): **17 PASS**. The exit status was 1 only because of the 3 `AMBIGUOUS` lines and the replay's `unproved` line.

| expectation | path(s), rerun here | end |
| --- | --- | --- |
| resolved, SEV1, commander, postmortem | `gen-resolved-1`, `sev1-not-back` (also the not-back loop) | resolved |
| resolved, SEV2, engineer, postmortem due | `postmortem-fails` (`RoutePostmortem:due` after `ConfirmAsEngineer`; the postmortem fails, still resolved) | resolved |
| resolved, SEV3, engineer, no postmortem | `gen-resolved-2`, `sev3-rediagnosed-twice` | resolved |
| false alarm | `false-alarm`, `gen-falseAlarm-1..4` | falseAlarm |
| rediagnose loop, bounded at 2, then exit | `sev3-rediagnosed-twice` (`Decide:rediagnose` ×2, `Decide:noneLeft`, `Diagnose` 3 visits, then `mitigate`) | resolved |
| escalated (declines) | `nobody-acknowledges`, `confirm-declined`, `gen-escalated-1..4` | escalated |
| escalated by the 15-minute timeout | `checks/page-timeout/run.sh` (a copy with the two `15m` deadlines set to `2s`; it refuses if the chart no longer holds exactly those two) | rerun: `PASS both-expire (escalated)`, `PASS backup-acknowledges (resolved)` |

The timeout paths are not silent: they are in `checks/page-timeout/` and explained in `RESULT.md:44-49`, and they pass when rerun. They are outside `paths/`, so the main `check.sh` never runs them, and the replay lists `PageOnCall:unacknowledged` and `PageBackup:unacknowledged` as unproved. Also untaken by any path: `Diagnose:failed`, `Postmortem:revise`, `Postmortem:checkFailed` (not expected ends of the source).

## C3 Fidelity: 3

`MAPPING.md` has a row per sentence of the source; the chart matches it (transitions listed from `process.fsm.json`):

- Page on-call 15 m → backup 15 m → escalated: `PageOnCall`, `PageBackup` (`deadline: "15m"`, `onExpiry: expire`, lines 304 and 382), `Escalate` → `escalated`.
- Diagnose (agent, `diagnosis.md` + `severity` enum + `services`), Decide (three options with `why`), Mitigate, `RouteConfirmation` (SEV1 → `ConfirmAsCommander`, else `ConfirmAsEngineer`), `RoutePostmortem` (SEV3 → `notDue`), `Postmortem`, `Resolve`.
- Ends `resolved`, `falseAlarm`, `escalated`.

Decisions where the source is silent, all in `RESULT.md:29-38`: the exit after two rediagnoses (`noneLeft` back to `Decide`, mitigate or false alarm remain: the expectation's "must be recorded" is met), not-back returns to `Mitigate`, a declined later form ends as `escalated`, and the extra ends `checkFailed`/`failed` when the assistant cannot diagnose. A declined form going to an end the source names is not an invention. `escalation.md` is the hand-over the source implies ("escalated to the engineering manager"), so it is not an invention. Nothing is omitted.

## C4 Right primitives: 2

Right:
- People are `asks` (`choice`, `questions`, `approval`) with roles; the wait is the form's own `deadline` and `onExpiry: expire`, routed by `forms.page.status == "expired"` (tables only, no clock trigger).
- Decisions are tables: `RouteConfirmation`, `RoutePostmortem`, and the bound in `Decide` (`size(vars.corrections) >= int(constants.maxRediagnoses)`, line 636).
- Agent states have a prompt (`prompts/Diagnose.md`, `prompts/Postmortem.md`), a scripted stand-in (`scripted/standins.json`) and `tools: ["read_data","Read","Write"]` (lines 428-431, 1033-1036). `diagnosis.md` and `severity` are checked in the `diagnosed` rule; `rounds.max: 3` (lines 508, 1085).

Agent tiers and efforts:

| state | tier | effort | fit |
| --- | --- | --- | --- |
| `Diagnose` | `normal` (from the root) | `high` (its own) | fits: judging against rules, and its severity sets the route; `high` is argued in RESULT.md:58 |
| `Postmortem` | `normal` (from the root) | `medium` (from the root) | fits: writing from given inputs |

No vendor `agent.model`; the C9 run's job files show `normal high` and `normal medium`.

Hierarchy (the gap): there is no composite. `MAPPING.md:3` says "a group would hide nothing", but the source has clear phases with their own outputs: paging (outputs `engineer`, `escalationReason`), diagnosis and decision (the rediagnose loop, outputs `diagnosis.md`, `severity`, `services`, `corrections`), and mitigation and confirmation (the not-back loop, outputs `mitigationNotes`). Each could be a composite with a description, an outcome and declared `outputs` flowing up. As it is, the agents get their context only from the root. The "Where this state sits" section of the C9 run's `agent.Diagnose.2.json`:

> ## Where this state sits
>
> - Process Incident — Take one alert through the on-call runbook, from the page to the incident's end. Expected outcome: The incident is resolved (the service is confirmed back, postmortem saying whether postmortem.md is drafted, not needed or could not be drafted), closed as a false alarm by the engineer, or escalated to the engineering manager with escalation.md saying why; or the assistant could not deliver a usable diagnosis.

That was enough for these two agents. The prompts also repeat by hand what "Inputs" already gives ("Read the variables `alert` and `corrections` with `read_data`", `prompts/Diagnose.md:1`; `prompts/Postmortem.md:1`). That is harmless here.

Path checks:
- `check.sh` printed three `AMBIGUOUS` lines: `false-alarm` also passes on `gen-falseAlarm-3`/`-4`; `gen-falseAlarm-1` also passes on `gen-falseAlarm-2`/`-4`; `gen-resolved-1` also passes on `sev1-not-back`. The generated paths check only a `route` (with steps allowed between), never `visits`, `vars` or `files`. For example, `gen-resolved-1` does not check that `postmortem.md` exists or that `postmortem` is `drafted`.
- The hand-written trial paths pin what makes them distinct: `sev3-rediagnosed-twice` has `visits {Diagnose:3, Decide:5}`, `vars.corrections` and form text such as `"left: 0"`; `postmortem-fails` has `vars.postmortem: "not drafted"`; `nobody-acknowledges` has `"!# Diagnosis"` in `escalation.md`. None of them is vacuous.

## C5 Goals and events: 3

Descriptions are imperatives ("Page the on-call engineer and wait for the acknowledgement within the window.", "Choose who confirms the service is back, by severity…"). Outcomes are checkable ("engineer is \"backup engineer\" when they acknowledged; or the page expired or was declined, and escalationReason says so."). Each event names one fact ("The clock passed the acknowledgement window.", "The check found no rediagnosis left."). The `Goals` in `MAPPING.md` name the producing state of each fact of the root's outcome, and `check.sh --mapping` → `MAPPING.md: ok` (shell summary). There are no composites to check.

## C6 Code: 3

There are no triggers or handlers: every leaf is an events table (`RESULT.md:3`), and no code is imported. Rules read declared inputs (`check.sh` layer 2: `cases: ok`, 1085 cases). The loops with no person in them (`Diagnose:revise`, `Postmortem:revise`) are bounded by `rounds.max: 3` → `checkFailed`. The other loops go through a person (`notBack`, `unexplained`, `noneLeft`). `corrections` is appended in `set` once per answered form, which is not a handler increment.

## C7 Reproducible: 3

Copies `a` and `b`, run one after the other: the same 17 PASS lines and the same 3 AMBIGUOUS lines (`diff` empty). Each run has one instance. The md5 of each run's data files is identical across the copies for all 17 paths (for example, `sev1-not-back e94d2d94 diagnosis.md postmortem.md`).

## C8 Effort: 2

From `LOG.md` and `logs/shell/metrics.json`:
- 1 validate by hand (`LOG.md:6`); 21 `check.sh` runs (`LOG.md:22,36`).
- 1 send-back from the reviewer (`reworkCalls: 2`, `designTurns: 2`; Verify `done:sentBack` then `done:passed`). Its finding was that no kept path reached the timeout.
- 1 dead end: a `--paths` run where "every path lacked `alert` and waited 30 s; stopped" (`LOG.md:12`). There were two smaller run-time fixes (`int()`, `${state.reason}`).
- Wall time 707 s, $6.14, 0 question rounds.

With ≤ 3 validates, the rework and the stopped run give 2.

## C9 Real agent: pass

The library has no `paths/real-*.json`. `RESULT.md:75` names one as the next step (`real-sev1-rediagnosed`), but it was never written. I wrote it in copy `c` only (`c/paths/real-sev1-rediagnosed.json`): the checkout alert, acknowledged, one rediagnosis ("The gateway's certificate is valid; the timeouts start at the database connection pool."), mitigate, approve. It checks the route through `Diagnose` ×2 and `Postmortem:drafted`, `vars.postmortem == "drafted"`, `vars.corrections` and the three sections of `postmortem.md`.

```
$ check.sh c claude real-sev1-rediagnosed
PASS       real-sev1-rediagnosed (resolved)
  agent    agent.Diagnose.1.json: claude
  agent    agent.Diagnose.2.json: claude
  agent    agent.Postmortem.1.json: claude
```

What the agents wrote:
- The second `diagnosis.md` takes in the correction: "The timeouts start at the database connection pool (confirmed by the on-call engineer). The payment gateway's certificate is valid…". It keeps the three sections and the severity line `SEV1: …`, and returns `severity: SEV1` and `services: ["checkout","payment gateway"]`, which match the file.
- `postmortem.md` has `## Alert`, `## Diagnosis` and `## Mitigation`, each drawn from its source. It quotes the notes ("raised the checkout database pool from 20 to 60 connections…") and invents no times or impact figures.

Models: `claude-sonnet-5-6` at `normal/high` (Diagnose) and `normal/medium` (Postmortem).

## Expert answers

There were no question rounds (`questionRounds: 0`; no `logs/shell/r<n>-*.md`), so there are no expert answers to check. The owner-facing decisions in `RESULT.md` are self-consistent with the chart.

## Findings

1. **skill, high**: `reference/waits.md` lines 5 and 11 give only a clock trigger with a window parameter for "answered within a window, else the next person" and for a wait the tests must shorten. A tables-only library has no way to do either. The session's log shows the friction twice:
   - "FRICTION: the skill gives no table form for "answered within a window" (waits.md has a clock trigger, which is code). Used the form's `deadline` and `forms.page.status == "expired"`."
   - "FRICTION: waits.md asks for a parameter and a clock trigger when tests must shorten a wait; with tables only there is no equivalent, so a wait cannot be shortened by a path."

   Fix: add the table form to `reference/waits.md` (the ask's `deadline` + `onExpiry: "expire"` + a rule on `forms.<id>.status == "expired"`, the next person's leaf on it). Give one supported way to test it: either an engine change so that `deadline` accepts `${params.x}`/a parameter, or a `check.sh` path option (for example `"deadlines": {"<State>/<ask>": "2s"}`) that rewrites deadlines in the run's copy, as `checks/page-timeout/run.sh` does by hand.
2. **skill, medium**: `SKILL.md` is silent on when to group states into composites (the only mention is in step 3, Goals). The session kept a flat 12-state root with three clear phases, and the hybrid's Verify prompt says "composites only where states share cells". Fix: in `SKILL.md` step 1 or 2, say that a source stage with its own outputs and loop (here paging, diagnosis-and-decision, mitigation-and-confirmation) is a composite with description, outcome and declared `outputs`. Point to an example in `example/`.
3. **engine (check scripts), medium**: `scripts/static.mjs` passed a form message that fails at run time. From the log: "FRICTION: the static check printed `ok` for a form message that fails at run time (`constants.x - size(...)`: "no such overload: dyn<double> - int")". Fix: make `static.mjs`/`cases.mjs` evaluate each ask's `message` and `defaults` templates over the generated cases, as they do for rules, and report the CEL error.
4. **engine (check scripts), medium**: `check.sh --static --paths` does not fill a required parameter that no rule reads. Each generated path then waits its whole limit. From the log: "FRICTION: `--paths` does not fill a required parameter that no rule reads, and each such path then waits its whole limit." Fix: have `static.mjs --paths` take `params` from `fixtures/smoke-params.json` (or the parameter's `default`/an example from its schema), and fail at once on `parameters.<x> is required` instead of waiting.
5. **engine (check scripts), low**: the generated `gen-*` paths carry only a `route`, so 2 of the 3 `AMBIGUOUS` lines are about generated paths. `gen-resolved-1` does not even check `postmortem.md`. Fix: have `static.mjs --paths` add `visits` for every state on the route (and `"!State"` for states off it) when it writes each `gen-*.json`.
6. **skill, low**: `reference/people.md` does not say how a path answers the second of two forms with the same ask id while the first is open. From the log: "FRICTION: the skill does not say how a path answers the second of two forms sharing an ask id while the first stays unanswered: `<instance>/<State>/<visit>/<ask id>` works." Fix: one line in `reference/people.md` (or `trace.mjs`'s header) giving the `root/<State>/<visit>/<ask>` address.
7. **skill/engine docs, low**: from the log: "FRICTION: `docs/authoring.md` says a form reopened after a send-back gets the reason appended; for an events table the engine does so only on its own `reask`." Fix: correct `packages/fsm.process/docs/authoring.md` (or make the engine append the entering reason to a table leaf's form). Also say in `reference/people.md` to put `${state.reason}` in the message.
8. **engine (check scripts), low**: in the page-timeout copy, `check.sh` printed "branches: 4 decision branches, 0 taken by a path" and four `BRANCH` lines. Yet `backup-acknowledges` ran through `RouteConfirmation:engineerConfirms` and `RoutePostmortem` (it ended `resolved` via `ConfirmAsEngineer`). The branch count seems to come from the path's declared `route`, not its trace. Fix: count branches from the traces (`logs/check/*.trace.json`).

## Hybrid: three changes that would have raised the score

1. **Verify prompt** (`alternatives/B-hybrid/processes/Hybrid/prompts/Verify.md`, C4 bullet, line 11): it says "composites only where states share cells", which is the opposite of the evaluator's hierarchy test. Replace it with "a source phase with its own outputs or loop is a composite with description, outcome and declared outputs flowing up; a flat root over several phases is a C4 defect". That would have sent the flat chart back (C4 2 → 3).
2. **Code check** (`alternatives/B-hybrid/processes/Hybrid/prompts/Check.md`, Advice list): it runs only `--static`, `--mapping` and `--static --paths`, never the full `check.sh <target>`. The design session therefore never saw the `AMBIGUOUS` lines or the replay's `unproved` pairs (`Postmortem:revise`, `Postmortem:checkFailed`, `Diagnose:failed`, both `unacknowledged`). Add the full scripted `check.sh <target>` (in a copy) to the advice and quote its AMBIGUOUS/unproved lines. Also run every `checks/*/run.sh` the session adds.
3. **Shell** (`alternatives/B-hybrid/processes/Hybrid/process.fsm.json` and `prompts/Design.md`): the design ended with "Next step … the real agent: `real-sev1-rediagnosed`", but no `paths/real-*.json` exists. Have Design write one real path through every agent state and an agent loop. Have the shell's Check run it with `claude` once before Verify, or at least refuse "done" without the file. Then C9 would not depend on the evaluator writing it. Also pass `fixtures/smoke-params.json` to `--paths` so that the 30 s dead end (C8) does not happen.
