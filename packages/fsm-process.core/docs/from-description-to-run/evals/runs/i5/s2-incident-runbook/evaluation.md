# Evaluation: i5 / s2-incident-runbook

Evaluator reran everything on copies (`/tmp/claude-0/s/095379950585/scratchpad/eval-i5/s2-incident-runbook/{a,b}`) with a frozen copy of the skill's scripts and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm-process.core/scripts/cli.mjs`.

**Total: 22 / 24. C9: pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `cli validate a/processes` -> `valid: Incident`, no warnings; check.sh: `validate: ok; build: ok` (both copies). |
| C2 Every path runs | 3 | check.sh on copy a and b: 14/14 PASS, no AMBIGUOUS, no VACUOUS. Ends covered: resolved (resolved-sev1, resolved-sev2-backup-after-decline, resolved-sev3-backup-after-timeout, commander-reject, rediagnose-no-reason, postmortem-failed), falseAlarm (false-alarm, rediagnose-limit), escalated (escalated-no-ack, escalated-backup-declines, decision/mitigation/commander declined, diagnosis-failed). Timers tested by shortening the window through `params.ackWindowMs: 1000` (escalated-no-ack, resolved-sev3-backup-after-timeout), as the expectations credit. Rediagnose loop and its bound: rediagnose-limit (`visits Diagnose 3, Decide 4`, form `decision#4` "No rediagnosis rounds left"). |
| C3 Fidelity | 3 | MAPPING.md:9-31 maps every source step: two 15-min pages and escalation, agent diagnosis with cause/services/severity, three-way decision with reason and bound of two, mitigation with SEV1 commander vs engineer confirmation, postmortem only SEV1/SEV2, three ends. Additions (declines, commander reject loop, diagnosis/postmortem failure routes, the engineer's confirmation = mitigation submit, loop exit after the bound by re-asking the person) are engine-forced or silent-source decisions, each recorded in RESULT.md:60-70 as the expectations require. |
| C4 Right primitives | 2 | People are asks (ack, backupAck, decision, mitigation, restored); severity routing is data triggers (Confirmation, PostmortemCheck); waits are clock triggers on `state:enteredAt` + window (triggers/incident.ts:28-43); agents have prompts, stand-ins and `Write` (process.fsm.json:254-259, 622-628). Minus one: Diagnose's outputs are all `required: false` (process.fsm.json:266-284) and the prompt asks the real agent to "write nothing and return nothing" on an unreadable alert, so a real agent would not fail but stall to the 15m `timedOut`; only the stand-in (which throws) gives `Diagnose:failed`, which escalated-diagnosis-failed pins (code.md:120, SKILL.md:39). Same end, different route. |
| C5 Goals and events | 2 | Outcomes are checkable facts and composites' outcomes come from their children (MAPPING.md:70-88). But leaf descriptions of people's steps are declarative, not imperative (Decide process.fsm.json:289, Mitigate :427, Commander :516), and some events name two facts (`passed` :141, `noAck` :191, `unusable` :314). |
| C6 Code | 3 | Each trigger reads only its `watch` keys and returns one event; the round counter is trigger-owned (`round: round + 1` from the watched value), the agent's stamp `diagnosedRound` is only compared; handlers write deterministic files/vars, no increments; only `@statewalker/fsm-process.core/triggers` imported (triggers/incident.ts:2); the only loop without a person per step (rediagnose) is bounded at 2 anyway. |
| C7 Reproducible | 3 | Copies a and b: same summary; every `logs/check/*.trace.json` (end, steps, visits, files with contents, vars, forms) byte-identical (`cmp`). Text logs differ only in an extra "Run control" render line. No children. |
| C8 Effort | 3 | LOG.md: 3 direct validate runs (one expected P1 after the chart), check.sh 7/14 -> 14/14 after one diagnosed fix (LOG.md:13-18), no dead end, about 8 minutes. |
| C9 Real agent | pass | `check.sh a claude real-rediagnose` -> `PASS real-rediagnose (resolved)` in 38 s. Events: acknowledged, diagnosed, rediagnose, diagnosed, mitigate, recorded, sev1, approve, restored, needed, drafted, resolved. diagnosis.md has the fixed shape, `Severity: SEV1` revised from the engineer's reason, services payments + checkout; `severity=SEV1`, `diagnosedRound=1`. postmortem.md has every required section and marks unknowns TBD. resolution.md: SEV1, confirmed by commander. Matches the outcomes. |

## Expectations

- Timers 15 min on-call -> backup -> escalated: met (clock triggers, `ACK_WINDOW_MS` fallback, `ackWindowMs` test knob; escalation.md written).
- Agent states with prompt, stand-in, `Write`: met (Diagnose outputs diagnosis.md + `severity`; Postmortem outputs postmortem.md).
- Three-way choice, rediagnose loop with reason, bounded to 2, exit recorded: met. After the bound the decision form is re-asked with "No rediagnosis rounds left" so the person must pick mitigate or false alarm (RESULT.md:65); path rediagnose-limit.
- Severity routing and postmortem only SEV1/SEV2: met (resolved-sev1, resolved-sev2-..., resolved-sev3-... with `!Postmortem`).
- Ends resolved (several routes), false alarm, escalated: met.
- Timeout paths: tested by shortening the timer through params; agent `timedOut` route listed as untested (RESULT.md:58).

## Path checks

Each path pins its distinct state (`PagePrimary:passed`, `Confirmation:minor`, `!Commander`, `PostmortemCheck:skip`, form texts like `decision#2` "Say why...") and pins `visits` of the looping states; check.sh reported no AMBIGUOUS and no VACUOUS. Weak spots: escalated-diagnosis-failed pins `Diagnose:failed`, true only for the stand-in (see C4); real-rediagnose does not pin `Confirmation:sev1` or `severity`, so it would pass even if the real agent ignored the engineer's SEV1 reason (it did honour it in this run).

## Findings

1. **skill, high**: patterns.md:28-30 / code.md:125 imply `facts.reason` reaches the next state; the engine gives `previousReason` only to a state visited before. FRICTION (LOG.md:16): "a forward transition to a state entered for the first time (PagePrimary -> PageBackup, Decide -> Escalate) gives it no `previousReason`". Cost the session a 7/14 check run. Fix: state the rule in both files with the assign-to-variable workaround for forward exits.
2. **skill, medium**: agent failure semantics. code.md:120 ("fail by writing nothing") holds only when an output is required; the session made all Diagnose outputs optional, so the real agent's "write nothing" means `timedOut` after 15 min, not `failed`. Fix: put the requirement beside that bullet in code.md; ideally a validate warning (agent state routes `failed` with no required output).
3. **skill, medium**: contradictions and gaps in agent-loop docs. FRICTION (LOG.md:25): code.md "trigger never waits on a variable the agent can write" vs patterns.md's agent-returned stamp; FRICTION (LOG.md:31): the rejection block format "is not documented in code.md". Fix: reword the rule (the agent must not write the counter; a returned stamp is fine) and document the prompt's rejection block for stand-ins.
4. **skill, low**: no pattern for an implied confirmation (FRICTION LOG.md:27); testing.md:29 silent on one path covering both "unchanged data" and "past the bound" (FRICTION LOG.md:29).
5. **engine, low**: schema `default` of parameters is not applied (process.json:9 vs triggers/incident.ts:6-7); apply defaults or warn.
6. **skill, low**: chart.md should show imperative descriptions for people's leaves and one-fact events (C5).
