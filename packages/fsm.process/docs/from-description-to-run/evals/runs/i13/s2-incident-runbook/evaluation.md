# Evaluation — s2-incident-runbook, iteration 13

Evaluator reran everything on copies (`/tmp/claude-0/s/095379950585/scratchpad/eval-i13/s2-incident-runbook/{a,b}`) with a frozen copy of the skill's `scripts/` and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`.

| Criterion | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `check.sh a`: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: Incident`, no warnings, no `MISSING PROMPT`. |
| C2 Every path runs | 3 | 13/13 scripted paths PASS on copy a and copy b (no `AMBIGUOUS` line); `real-sev1-rediagnose` PASS scripted too. Ends covered: resolved by SEV1 (commander, via backup + not-restored loop), SEV2 (engineer + postmortem), SEV3 (no postmortem), check send-backs, postmortem bound; falseAlarm (direct, rediagnose bound, unclear reason); escalated (both windows expired with `ackWindowMs: 1000`, both pages declined, Decide declined). Timeout paths credited: timer shortened through the `ackWindowMs` parameter (process.json, `escalated-no-ack.json`). |
| C3 Fidelity | 3 | Every source stage, decision, person and wait is in MAPPING.md and the chart: PageOnCall/PageBackup with 15-min clock trigger (triggers/incident.ts:37-61), Escalate → `escalated`, Diagnose agent, Decide three-way `questions` form, rediagnose loop bounded at 2 (`MAX_REDIAGNOSES`, triggers:12, 87), SEV1 → CommanderConfirm, SEV2/3 → EngineerConfirm, NeedsPostmortem SEV1/2 only. Additions are recorded as source-silent decisions in RESULT.md 1-10 (not-restored loop, declines → escalated, Diagnose engine ends, Postmortem failure → resolved). The loop exit after two rediagnoses (third refused, form re-asked; person must choose mitigate/false alarm) is recorded (RESULT.md item 3), as expectations.md requires. |
| C4 Right primitives | 3 | People are asks (approval for acks/confirmations, questions for decide/mitigation); severity routing is data decisions (ConfirmBy, NeedsPostmortem); waits are a clock trigger on `state:enteredAt + ackWindowMs`; Diagnose and Postmortem are agent states with prompts, scripted stand-ins and `Write` in `agent.tools` (process.fsm.json Diagnose/Postmortem). No per-item work, so no children needed. |
| C5 Goals and events | 2 | Descriptions are imperatives, events name one fact, composites' outcomes produced by children (MAPPING.md Goals). Gap: the root outcome (process.fsm.json:4) says resolved comes "with postmortem.md for SEV1 and SEV2", untrue on the Postmortem checkFailed/failed/timedOut → Resolve route (`postmortem-bound`: "Postmortem: not drafted"), and the root's engine ends from Diagnose write no incident.md; SKILL.md step 3 asks for "when …" there. Decide's outcome ("decision holds …") also does not hold on its declined route. |
| C6 Code | 3 | Each trigger reads only its `watch` keys and returns one event; handlers write fixed content (no increments, no spawns); no-person loops bounded at 3 (`MAX_TRIES`, triggers:13, 73, 147); only `@statewalker/fsm.process/triggers` imported (triggers:2). |
| C7 Reproducible | 3 | Copies a and b: every `*.trace.json` (end, steps, visits, children, files, vars, forms) identical once ids/timestamps are stripped (14/14 "same"). |
| C8 Effort | 3 | LOG.md: 3 direct validate runs, 4 check.sh runs (one fix round for 3 path checks, no dead end), wall time 14:06:34 → 14:15:49. |
| C9 Real agent | pass | `check.sh a claude real-sev1-rediagnose`: `PASS real-sev1-rediagnose (resolved)`, agent jobs Diagnose.1, Diagnose.2, Postmortem.1 all `claude`, 34 s. diagnosis.md has `Severity: SEV1`, both sections, and after the engineer's rediagnose the cause becomes release 4.2, marked as coming from the engineer; postmortem.md has Alert, Diagnosis, Mitigation from the inputs only, extras marked as assumptions; incident.md "Status: resolved / Confirmed by: incident commander / Postmortem: drafted". Meets the outcomes. |

**Total: 23 / 24. C9: pass.**

## Expectations

- Timers: clock trigger per page, on-call → backup → escalated; tested with a 1 s window. Met.
- Agent states Diagnose (diagnosis.md + `severity` assigned by its trigger, triggers:70-71) and Postmortem, each with prompt, stand-in and `Write`. Met.
- Three-option choice; rediagnose loops to Diagnose with the reason (`facts.reason`, `rediagnoseReason` input), bounded at 2; exit after the bound recorded in RESULT.md. Met.
- Severity routing and postmortem only for SEV1/SEV2. Met (`sev3-no-postmortem` checks `!postmortem.md`).
- Ends resolved (several routes), false alarm, escalated. Met.

## Path checks

Each path pins what makes it distinct: route steps with events and negations (`!EngineerConfirm`, `!Decide:unclear`), visit counts, form messages per instance (`decide#4`: "No rediagnoses left", `mitigation#2`: "Errors still at 30%"), and per-path variables (`rediagnoses: 2` vs `1`, `postmortemState: "not drafted"`) unique among paths with the same end. No `AMBIGUOUS` lines; no vacuous `forms`/`vars` checks found. Untested by design (testing.md:44): declines of mitigation, commanderConfirm, engineerConfirm (same end and variables as the tested Decide decline), Diagnose/Postmortem `timedOut`.

## Findings

1. **skill, medium** — Root outcome not conditional on routes that skip a fact (Postmortem failure → resolved; Diagnose engine ends). Fix: SKILL.md step 3: walk every transition into the root's ends, engine ends included, and reread the root outcome on each; mirror in patterns.md beside the checkFailed rule.
2. **skill, medium** — chart.md:37-38 lists `agent.timeout` and leaf `timeout` side by side without saying which to use. LOG.md: "FRICTION: chart.md lists agent.timeout … and a leaf timeout … side by side; unclear which to use or whether both together race." Fix: one bullet in chart.md: leaf `timeout` for agent states, `agent.timeout` only to count slowness as failure, never both.
3. **skill, medium** — code.md gives `answeredBy`'s type but not that CLI runs set `id: "user"` for every form; 3/13 paths failed first (logs/04-check.txt). LOG.md: "FRICTION: … silent on what a scripted test run puts there (it is 'user' for every form)." Fix: note in code.md under the Request type and in testing.md's path checks.
4. **skill, low** — testing.md:71 doesn't say the real path's inputs must be in the stand-in's table (LOG.md FRICTION, step 5b). Fix: one sentence in "The real agent".
5. **skill, low** — reject of an acknowledgement as a decline is only hinted at chart.md:46 (LOG.md FRICTION). Fix: state it in patterns.md "Declines".
6. **scenario, low** — The skill's examples now carry this scenario's wording (chart.md:34 "Ask the on-call engineer to choose mitigate, false alarm or rediagnose", patterns.md:14, SKILL.md:55, code.md:138), so s2 tests recall more than generality. Fix: swap these for examples from a domain no scenario uses, or add a held-out scenario.
7. **engine, low** — Addressees are roles only; "the engineer who acknowledged" cannot be singled out (MAPPING.md People). Fix: `ctx.form(id, { addressee })` narrowed at run time.
