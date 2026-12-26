# Evaluation: A2, s2-incident-runbook (skill alternative A, v21)

Evaluator with a fresh context. Everything below was rerun on copies under
`/tmp/claude-0/s/950942491383/scratchpad/eval/A2/eval/s2-incident-runbook/` (`a`, `b`: scripted; `c`: real agent; `d`: a test copy with the timers shortened), using the frozen scripts copy `scripts/` (skill-v21) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate <a>/processes` prints `valid: Incident`, nothing else; `logs/check/validate.txt` (strict): `valid: Incident`; `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | `check.sh a`: `PASS gen-escalated (escalated)`, `PASS smoke (resolved)`, `PASS walk-falseAlarm (falseAlarm)`, `PASS walk-resolved (resolved)`; no `AMBIGUOUS` line. Every end has a passing path; the rediagnose loop with its bound and its exit runs. The 15-minute timers are not run, explained in RESULT.md:31 (following `reference/waits.md:6`), not silent; I ran them myself on a copy with `"2s"` timers: `PASS timer-escalated (escalated)` (no answers: `PageOnCall:expired → PageBackup:expired → Escalate`) and `PASS timer-backup (falseAlarm)` (`PageOnCall:expired → PageBackup:acknowledged …`). |
| C3 | 3 | MAPPING.md:7-20 covers every stage, person, wait and decision of the source; the chart matches it (process.fsm.json:25-55). Gap fills are owner answers (`logs/owner-1.md`, 4 questions) or recorded assumptions (RESULT.md:69-79): `noneLeft` after two rediagnoses, `notBack`, `handedOver`, `checkFailed`/`failed` → `Escalate`, `MissingPostmortem`. Nothing invented beyond those. Small point: "the engineer who acknowledged" is not enforced (the forms address both engineer roles, the message names `acknowledgedBy`); it is recorded as an assumption (RESULT.md:75). |
| C4 | 3 | People are `asks` (`approval` for pages and the commander, `questions` for Decide and Mitigate); the severity routing is a data table (`PostmortemRoute`, process.fsm.json:320-329); the waits are `"after": { "15m": "expired" }` (:71, :101); the two agent states have prompts, rows in `scripted/standins.json` and `agent.tools: ["read_data","Read","Write"]` (:129, :343); both are bounded by `rounds: {max: 3}`. No children are needed. Details on the hierarchy and the tiers are below. |
| C5 | 2 | The descriptions are mostly imperatives with checkable outcomes, and the Goals (MAPPING.md:73-79) tie the root's outcome to its leaves. Gaps: `ConfirmBack.description` is not an imperative ("The incident commander checks whether…", :282), and its outcome ("The incident commander's answer: …", :283) is weakly checkable; `PostmortemRoute.due` "The severity read above SEV3." states a reading, not a fact. |
| C6 | 3 | There is no trigger or handler code: tables only, plus the skill's fixed player (`lib/standins.ts` is identical to the skill's `scripts/standins.ts`, checked with `diff`). The loops with no person (Diagnose and Postmortem `revise`) are bounded by `rounds`. `rediagnoses` is incremented in a rule's `set`, on the person's loop, and the bound is checked by `noneLeft`. |
| C7 | 3 | `check.sh a` then `check.sh b`: identical output (timings stripped), identical routes. Per path, 1 instance each, and the md5 of every final file matches between a and b (gen-escalated 63e751…, smoke d9a1cf…, walk-falseAlarm 24d8bb…, walk-resolved 12d46f…). |
| C8 | 3 | LOG.md:31-33: 3 direct validate attempts (01, 03, 09), 9 check runs, 7 min 29 s wall (`logs/metrics.json`: 463 s, $2.56). No dead end: the composite `Assess` came out after one D5 (LOG.md:11), and `revise` was added after one E1. |
| C9 | pass | `check.sh c claude real-rediagnose`, run detached: `PASS real-rediagnose (resolved)` with `agent.Diagnose.1.json: claude`, `agent.Diagnose.2.json: claude`, `agent.Postmortem.1.json: claude` (on claude-sonnet-5-6). |

**Total: 23 / 24. C9: pass.**

## C2: what is run and what is only proved

- Run by a path: `resolved` for SEV1 with a postmortem (`smoke`, `real-rediagnose`) and for SEV3 with none (`walk-resolved`); `falseAlarm` (`walk-falseAlarm`); `escalated` after two refusals (`gen-escalated`). The loops: rediagnose twice, then a third refused (`noneLeft`) in `walk-resolved`; the commander's `notBack` and the Diagnose `revise` in `smoke`. The backup engineer acknowledging is in `smoke`.
- Proved by the layers only: `PageOnCall:expired` and `PageBackup:expired` (the timers; I ran them on a 2 s copy, see C2), the SEV2 route (`Mitigate:confirmed` with `PostmortemRoute:due`), the three `handedOver` branches, `Diagnose:checkFailed`/`failed`, the Postmortem `revise`/`checkFailed`/`failed` → `MissingPostmortem` → `resolved`, and every `reask` (cases only). `check.sh` lists 16 of 34 pairs as "unproved", each on a covering route.

## C4 detail

- **Hierarchy.** The chart is flat: 10 leaves under the root, no composite. The root has a description, an outcome and a declared output (`postmortem`), written by `PostmortemRoute`, `Postmortem` and `MissingPostmortem`. The session tried a composite `Assess` (Diagnose with Decide) and removed it after `D5` under `--strict` (LOG.md:11). With no composite, every agent call sees only the root, and the root's description is enough context here. `chart.md:9` asks to group roots of more than about eight states, but no grouping that both shares cells and passes D5 is evident (the paging pair shares only the `alert` parameter). I count this as no fault.
- **Tier and effort**, both inherited from the root's `"agent": { "tier": "normal", "effort": "medium" }` (process.fsm.json:6); no `agent.model`:
  - `Diagnose`: normal / medium. It writes a diagnosis and judges a severity against rules, so the tier fits.
  - `Postmortem`: normal / medium. It writes from three sources, so the tier fits.
- **Context from ancestors.** The prompt of `agent.Diagnose.2.json` (C9 run, `.home/real-rediagnose/runs/*/instances/root/jobs/`) gets it from the root description and its inputs, with no hand-written context:

  > ## Where this state sits
  >
  > - Process Incident — Handle an alert from monitoring: page an engineer, diagnose, let the engineer decide, mitigate, write the postmortem the severity calls for. Expected outcome: The incident is closed: resolved, with the service confirmed back and postmortem saying whether postmortem.md was drafted; a false alarm; or escalated to the engineering manager with escalation.md.

  The same prompt shows the `objection` input and, under "How the previous visit ended", the engineer's reason. The loop carries the reason as it should.
- **Path checks.** `smoke` and `walk-resolved` both end `resolved`, and each pins its own route, vars (`acknowledgedBy` "backup engineer", `severity` SEV1 vs `rediagnoses` 2, `severity` SEV3, `postmortem` "not needed") and files. `real-rediagnose` pins `diagnosis.md ~ "index"` (the objection's cause reached the new diagnosis) and `postmortem.md ~ "4.17"`. `gen-escalated` and `walk-falseAlarm` pin only their route. The route is distinctive, but `gen-escalated` does not check `escalation.md` (its "did not acknowledge" cause). There are no `AMBIGUOUS` lines.

## C9 detail

The run followed the expected route: two diagnoses, the rediagnose loop, mitigate, the commander's confirmation, then the postmortem. It ended `resolved`. The files the agents wrote (copy `c`, `instances/root/data/`) match the outcomes:
- `diagnosis.md` has `## Probable cause` (the unindexed query from release 4.18.0, taken from the objection and marked as unverified), `## Affected services` (checkout-api, payment-worker, orders-db) and `## Severity` (SEV1, with the reason).
- `postmortem.md` has `## Alert`, `## Diagnosis` (SEV1, cause, services, open points) and `## Mitigation` (the rollback at 02:31 and the 5xx rate at 02:36), and marks what is still open. It does not invent facts beyond the three sources.

## Expectations

| expectation | verdict |
| --- | --- |
| 15-min timers on-call → backup → escalated | `after: 15m` on both pages, `expired` routed (process.fsm.json:28, :31, :71, :101). Not run by the session: it explained why, citing the skill. They run when shortened (my 2 s copy). |
| Diagnose (diagnosis.md + severity) and Postmortem (postmortem.md), prompt + stand-in + `Write` | Met; severity is an enum output checked against the file. |
| three-way choice, rediagnose loop with a reason, bounded at 2, exit decided and recorded | Met: `rediagnoses` vs `maxRediagnoses`, `noneLeft` re-asks Decide; recorded in RESULT.md:65 and 74. |
| SEV1 → commander, SEV2/3 → engineer; postmortem only SEV1/2 | Met: `Mitigate.recorded`/`confirmed` split by severity, `PostmortemRoute`. |
| Ends resolved (several routes), false alarm, escalated | Met: three ends, resolved by SEV1, SEV3, and (proved) SEV2 and missing postmortem. |
| timeout paths tested or clearly explained | Explained (RESULT.md:31), not tested. The skill tells sessions not to test them (`reference/waits.md:6`). |

## Findings

1. **skill, medium.** `reference/waits.md:6` says "No test needs a short window: the layers prove the timer's route, and the smoke route avoids timers". So the session never ran the scenario's main escalation mechanism (RESULT.md:31: "**not run**"). Running it costs almost nothing: on a copy with `"after": {"2s": "expired"}` and `answers: []`, `check.sh` gave `PASS timer-escalated (escalated)` in seconds.
   - Fix: have `waits.md` ask for one path per timer chain, run on a copy with the duration shortened. Better, give `check.sh` a path-level override (e.g. `"timers": {"PageOnCall": "2s"}` or `CHECK_TIMER_SCALE`) that rewrites `after` in the run's bundled copy, and have `static.mjs` generate a `walk-` path for each `expired` branch with it.
2. **skill (generator), medium.** The generated paths did not survive this chart, so the session took over `smoke.json` and `walk-resolved.json` by hand. The shared generator printed 27 "not generated" lines, all because "no schema-minimal output of its agent takes diagnosed". In the session's words:
   - "FRICTION: testing.md promises a smoke path to a success end. The generated one ended `escalated`: nothing lets a chart or MAPPING.md say which ends are successes."
   - "FRICTION: the generated `walk-resolved` assumed a severity other than SEV1 while the stand-in for its parameters returns SEV1."
   - "FRICTION: the shared generator … cannot build an agent output passing `Diagnose`'s check, and does not use the stand-in rows."

   Fix:
   - In `scripts/static.mjs` and the shared generator, take an agent state's outputs from its `scripted/standins.json` rows (the first row whose `when` holds) rather than from a schema-minimal output, and carry the resulting variables into later steps.
   - Let `MAPPING.md`'s Goals (or the chart's end outcome) mark the success ends that `testing.md` step 7 needs, and document that in `reference/testing.md`.
3. **skill, low/medium.** Two rules in the references disagree with what the validator enforces.
   - "FRICTION: chart.md says a root of more than about eight states groups its phases into composites, but D5 fails `--strict` for the only group that shares cells here". Fix: in `reference/chart.md:9`, say that a flat root is right when no phase shares cells beyond the root's (as here), and give the D5 threshold.
   - "FRICTION: tables.md … does not say plainly that `revise` must be written by hand." Fix: in `reference/tables.md:27`, say "write the transition `[State, "revise", State]` yourself; the engine does not add it (unlike `reask`)".
4. **engine (shared static checker), low.** `logs/check/shared-static.txt` reports `ERROR RULE NO CASE … expired: no case makes its rule hold (when false)` for exactly the timer rule that `waits.md:3` prescribes. The skill's own layer accepts it. Fix: the shared checker should treat a rule whose event is a timer's (`after`/`at` on the state) as sent by the engine. Also, `check.sh` prints only the counts ("2 error(s), 2 warning(s)"); it should print the lines, or point to `logs/check/shared-static.txt` ("FRICTION: … their text is only in `logs/check/shared-static.txt`, which no reference file mentions. Three of those warnings were useful.").
5. **skill, low.** C5 wording: `ConfirmBack` has a non-imperative description and an answer-shaped outcome. Fix: the step-3 lint in `mapping.mjs` (or `reference/chart.md`) could flag a state description that does not start with a verb, and an outcome that names an answer rather than a fact.
6. **skill/path checks, low.** The generated `gen-escalated` and `walk-falseAlarm` pin only the route. Fix: the generator could add a `files` check for a file the end's last handler writes (`escalation.md` here).
7. **scenario, low.** `expectations.md` asks that timeout paths be tested by shortening the timer, while the skill under test forbids it (`waits.md:6`). One of the two should change; until then, sessions following the skill will always only explain.
