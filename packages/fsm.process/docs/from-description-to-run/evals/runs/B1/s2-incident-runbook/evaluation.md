# Evaluation: B1 / s2-incident-runbook (alternative B, hybrid)

Evaluator: a fresh-context sub-agent. I reran everything on copies under `/tmp/claude-0/s/447329204693/scratchpad/eval/B1/s2-incident-runbook/` with a frozen copy of the skill's scripts (`…/scripts`) and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`:

- `a`, `b`: plain copies of the work folder, `check.sh` on each, one after the other (C1, C2, C7);
- `c`: a copy with six extra path files I wrote (every end, the rediagnose loop and its bound, SEV2 and SEV3, a failing diagnosis), to see whether the library works where it has no path;
- `d`: a copy with both `deadline: "15m"` cut to `"3s"` (`sed`, 2 replacements) and two timeout paths;
- `e`: a copy with `paths/real-rediagnose.json` (the path RESULT.md's next step describes), run with `check.sh e claude real-rediagnose` (C9).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate --strict a/processes` → `valid: Incident`, no warnings; `build a/processes --home …/bh` → `Incident c297b2ef…`; `check.sh a`: `validate: ok; build: ok`, `routes: ok (Incident 39 pairs, 18 covering routes)`, `cases: ok (12 table leaves, 1103 cases, 31 from cases.json)`. |
| C2 | 1 | The folder has one path, `paths/smoke.json` (generated, `resolved` by the SEV1 route): `PASS smoke (resolved)` on `a` and `b`. Of the expected ends and loops (resolved by commander, resolved by engineer/SEV3 without postmortem, false alarm, escalated after two timeouts, rediagnose loop with its bound) only one has an answers file: strictly ¼ → 0. I give 1 because the layers' 18 covering routes reach every end, and my own paths on copies of the library all pass (below); the session's scratch paths, which RESULT.md says passed ("nobody acknowledges; the backup takes over, uses both rediagnoses…"), were deleted ("on a scratch copy since removed"), so the claim could not be reproduced from the folder. |
| C3 | 3 | MAPPING.md's stage table maps every sentence: PageOnCall/PageBackup with 15-minute deadlines, Escalate, Diagnose, Decide (three options + why), Mitigate, Confirmer → CommanderConfirm (SEV1) / EngineerConfirm (SEV2/3), PostmortemNeed (SEV3 none) → Postmortem, three ends `resolved`, `falseAlarm`, `escalated` (`process.fsm.json:160-268`). The additions (page declines go where timeouts go, later declines escalate, `escalation.md`, "not back" → Mitigate, third rediagnose refused with `noneLeft`) are each recorded in RESULT.md "Decisions where the source is open"; nothing silent. The "engineer who acknowledged" is held as a role and the later forms are addressed to both roles (`Decide.asks.decide.addressee.roles`, line 550): a declared departure, not an omission. |
| C4 | 2 | People are `asks` (6 forms); severity decisions are tables (`Confirmer`, `PostmortemNeed`); agent states have prompts (`prompts/Diagnose.md`, `Postmortem.md`), stand-ins (`scripted/standins.json`) and `Write` (lines 421-425, 982-986); the bounded check loops use `rounds: {max: 3, onExhausted: "checkFailed"}`. Gap: the wait is the form's `deadline: "15m"` hard-coded twice (lines 309, 381), not a parameter, so no test can shorten it without editing the chart (I had to `sed` it to `3s` in copy `d`); RESULT.md declares this. Hierarchy: one flat process of 12 leaves, no composites: acceptable for one linear runbook sharing one set of cells, and the agent prompt still gets context from the root (quoted below). Tiers: root `agent: {tier: normal, effort: medium}` (line 13); **Diagnose** `normal`/`high` (own effort, inherited tier; judging a cause from an alert: fits, `high` slightly generous); **Postmortem** `normal`/`medium` (inherited; writing from three sources: fits). No vendor `agent.model`. |
| C5 | 3 | Descriptions are imperatives ("Page the on-call engineer and wait for the acknowledgement.", "Choose who confirms the service is back from the severity."); outcomes are checkable ("diagnosis.md gives the probable cause, the affected services and the severity, and severity holds that same severity", line 416); each event names one fact; the root's outcome is produced by its leaves (MAPPING.md "Goals"). |
| C6 | 3 | No trigger or handler code (tables only, by the shell's rule); rules read declared inputs (cases layer clean, 1103 cases); the only loops without a person (`Diagnose`/`Postmortem` revise) are bounded at 3 rounds; `Decide`'s `noneLeft` self-loop and `notBack` → Mitigate loop involve a person who can decline; `escalation.md`'s `write` is deterministic. |
| C7 | 3 | `smoke` on `a` and `b`: both `ended (resolved)`, identical route (`… Postmortem -revise-> Postmortem -drafted-> Close -resolved->`), 0 children, the same files (`diff` of `diagnosis.md` and `postmortem.md`: identical). |
| C8 | 2 | LOG.md: "validate by hand 5", the first "5 errors, all from the missing prompts" (the step-2 run, exempt) → 4 counted; check runs 9; wall 16:20:36–16:26:57 (6.5 min; shell `metrics.json`: `wallSec 442`, `reworkCalls 0`, `designTurns 1`, `questionRounds 0`, $2.84). No dead end; one rework of the stand-ins to suit the smoke generator. 4 > 3 → 2. |
| C9 | pass | `check.sh e claude real-rediagnose` → `PASS real-rediagnose (resolved)`; route `PageOnCall -acknowledged-> Diagnose -diagnosed-> Decide -rediagnose-> Diagnose -diagnosed-> Decide -mitigate-> Mitigate -recorded-> Confirmer -commander-> CommanderConfirm -confirmed-> PostmortemNeed -needed-> Postmortem -drafted-> Close -resolved->`; three real calls (`claude-sonnet-5-6`, tier normal, efforts high/high/medium). The second `diagnosis.md` takes the correction in ("The deploy of `checkout-api` v2.14 at 09:58 introduced a connection leak… The deploy and the leak come from the engineer's correction"), keeps the three sections, `## Severity` "SEV1: …" matching output `severity: SEV1`; `postmortem.md` has `## Alert`, `## Diagnosis`, `## Mitigation` from the three sources and marks assumptions. |

**Total C1–C8: 20 / 24.**

## Extra reruns (not in the folder)

```
check.sh c   →  PASS e-diagfail (escalated)   PASS e-escalate-declines (escalated)   PASS e-false (falseAlarm)
                PASS e-rediag (resolved)      PASS e-sev2 (resolved)                 PASS e-sev3 (resolved)   PASS smoke (resolved)
check.sh d   →  PASS e-backup-after-timeout (falseAlarm)   PASS e-timeout (escalated)     (deadlines cut to 3s)
```

`e-rediag` pins three diagnoses, a refused third rediagnose (`forms.decide#4` holds "Not accepted"), the commander's "not back" (`mitigate#2` pre-filled with "errors persist") and `postmortemStatus: drafted`; `e-sev3` pins `!Postmortem` and `notNeeded`; `e-timeout` pins `PageOnCall:unanswered`, `PageBackup:unanswered`, `!Diagnose`. The library behaves as MAPPING.md says on every end; what is missing is only the folder's own evidence.

## Expectations

| expectation | met? |
| --- | --- |
| 15-min ack deadline on-call → backup → escalated | yes: `deadline: "15m"`, `onExpiry: "expire"`, `unanswered` events; run with a 3 s copy (`d`). Hard-coded, not a parameter. The session ran it on a shortened scratch copy and said so (RESULT.md: "its two deadlines cut from 15 minutes to 3 seconds"), so it is not a silent omission, but the copy is gone. |
| Diagnose (diagnosis.md + severity), Postmortem (postmortem.md), prompts, stand-ins, `Write` | yes |
| three-option choice; rediagnose loops with reason, bounded to 2, exit recorded | yes: `corrections` appended with `why`; `maxRediagnoses` default 2; `noneLeft` refuses a third and re-opens Decide (mitigate / false alarm / decline → escalate), recorded in RESULT.md |
| SEV1 → commander, SEV2/3 → engineer; postmortem for SEV1/2 only | yes (`e-sev2`, `e-sev3`, smoke) |
| ends resolved (several routes), false alarm, escalated | yes in the chart; only `resolved` has a path in the folder |
| timeout paths tested or explained | explained and tested on a removed copy; credit, with the C2 deduction for no file |

## Path checks

`paths/smoke.json` pins the full route (10 steps), which makes it distinct; there is only one path, so check.sh printed no `AMBIGUOUS` line, and nothing in it is vacuous. Its route passes `Postmortem:revise` only because the session made the stand-in's first postmortem incomplete to suit the smoke generator (LOG.md FRICTION, last line): the path's distinctness comes from the generator, not from a source case.

## Where this state sits (agent prompt, `a/.home/smoke/runs/…/jobs/agent.Diagnose.1.json`)

> ## Where this state sits
>
> - Process Incident — Handle one monitoring alert: page an engineer, have the assistant diagnose it, and let the engineer who acknowledged decide what happens to it. Expected outcome: The incident has reached one of its three ends. Resolved: the service is confirmed back, and postmortemStatus says whether postmortem.md is drafted, due or not needed. False alarm: the engineer closed it on the diagnosis. Escalated: escalation.md hands it to the engineering manager with its cause.
>
> ## Inputs
>
> - `diagnosis.md` (optional; absent) — The diagnosis the engineer sent back, on a later visit.
> - variable `alert` = "CRITICAL checkout: database connection timeouts, error rate 98% for 5 minutes." — The alert as monitoring raised it.
> - variable `corrections` = null — …

The context comes from the root's description/outcome and the state's declared inputs, not hand-written text.

## Expert answers

None: `metrics.json` `questionRounds: 0`, no `logs/shell/r<n>-*` files; RESULT.md: "No question was put to the owner". Nothing to honour.

## Findings

1. **skill, high** — `reference/waits.md:5,11` prescribes a wait as a parameter read by a clock trigger, while a tables-only library (`reference/tables.md`) has no way to make a form `deadline` from a parameter. FRICTION: "waits.md asks for the wait as a parameter read by a clock trigger; the tables-only rule forbids triggers and tables.md is silent on windows. Used the form's `deadline`". Result: a 15-minute literal no path can shorten. Fix: in `reference/tables.md` add a "Deadlines" paragraph: an ask's `deadline` from a start parameter (if the engine accepts an expression, e.g. `"deadline": "${params.ackWindow}"`; else name the departure and tell the session to keep a timer-shortened copy's paths under `paths/` with `fixtures/` notes); link it from `waits.md`.
2. **engine + skill, medium** — `reference/people.md:17` tells a later step to address whoever answered earlier through `answeredBy`, but a table rule cannot read it. FRICTION: "people.md has a later step address whoever answered earlier through `answeredBy`; a table cannot read it. Kept the role in `responder`". Fix: expose `forms.<id>.answeredBy` in table `when`/`set` expressions (engine) and add one line to `tables.md` showing `set: { responder: "forms.pageOnCall.answeredBy" }`; until then, `people.md` should say the tables-only fallback (store the role, address both roles).
3. **skill, low** — `reference/testing.md:32` says a case's `expect` may be `"wait"`, `scripts/cases.mjs:19,458` accepts only `"WAIT"`. FRICTION: "testing.md says a case's `expect` may be `"wait"`; cases.mjs accepts only `"WAIT"`." Fix: make cases.mjs compare case-insensitively (or fix the doc to `"WAIT"`).
4. **skill, low** — `reference/agents.md:45` sends `checkFailed`/`failed` "to the source's end for that failure, else out to the root"; with an exhaustive list of ends this leaves the session to invent. FRICTION: "the source lists its ends exhaustively and names none for this. Used `escalated`." Fix: add "when the source's ends are exhaustive, route to the end that hands the work on (an escalation) or to the success end when the goal is met, and record it".
5. **engine, low** — a rule's `reason` on a send-back is not shown in a table form's message (only a re-ask's is): FRICTION "The messages show `${state.reason}` themselves." Fix: show the previous visit's reason on the re-opened form by default, or document `${state.reason}` in `tables.md`.
6. **skill, low** — the Diagnose check `containsLoose(<Severity section>, outputs.severity)` passes when the section names several severities ("SEV2, not SEV1"). Fix in `reference/agents.md` (form checks): compare the section's first token, e.g. `section.trim().startsWith(outputs.severity)`.
7. **scenario, low** — `expectations.md` asks for every end to have an answers file (C2), while the hybrid brief forbids test paths; C2 cannot reach 3 under alternative B. Fix: state in `criteria.md` how C2 is scored when paths are generated (e.g. credit the layers' covering routes plus generated paths per end).

## Hybrid (alternative B): top three changes

1. **Generate a path per root end, not one smoke path** (`alternatives/B-hybrid/bin/smoke.mjs`, and `processes/Hybrid/prompts/Design.md` rule 2): for each root end (here `resolved`, `falseAlarm`, `escalated`) and each bounded loop's exhausted branch, take a covering route and answer its forms as now; write them as `paths/gen-<end>.json`. That alone would have raised C2 from 1 to 3 (my six paths show the library passes them). Also tell Design to keep any scratch path it ran under `paths/` instead of deleting it.
2. **Make smoke.mjs follow the stand-ins' outputs** (`bin/smoke.mjs`): run the library's `scripted/standins.json` rows when choosing the route (or prefer routes without `revise`), so the session need not reorder decisions and make a stand-in's first draft fail on purpose (FRICTION: "the smoke generator does not know agent outputs… Reordered two decisions… and made the stand-in's first draft incomplete").
3. **Let the Verify prompt and the code check see waits** (`processes/Hybrid/prompts/Verify.md`, `bin/players.mjs` Check): flag a literal `deadline` (or timer) longer than a few seconds with no parameter, and run the smoke generator on a copy with deadlines cut to seconds so the timeout route is proved by a run; in `Design.md` allow one exception to "tables only" for waits (a clock trigger reading a parameter, as `waits.md` says), or point to a parameterised deadline once the engine accepts one.
