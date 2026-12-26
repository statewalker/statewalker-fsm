# Evaluation — i16 / s2-incident-runbook

Evaluator reran everything on copies (`scratchpad/eval-i16/s2-incident-runbook/{a,b}`) with a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a` and `check.sh b`: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: Incident`, no warnings. |
| C2 | 3 | Rerun, both copies: 8/8 `PASS` (`declines (escalated)`, `diagnosis-bound (checkFailed)`, `false-alarm (falseAlarm)`, `nobody-acks (escalated)`, `postmortem-bound (resolved)`, `sev1-commander-rejects (resolved)`, `sev2-rediagnose (resolved)`, `sev3-backup (resolved)`), no `AMBIGUOUS`, no `MAPPING.md lacks`. Every expected end and loop has a path: resolved by SEV1 (commander), SEV2 (engineer + postmortem), SEV3 (no postmortem); false alarm; escalated by both timeouts and by a decline; rediagnose loop to its bound. Timeouts are tested by shortening the window (`"ackWindowMs": 1000`, paths/nobody-acks.json, paths/sev3-backup.json), as waits.md prescribes. Untested but listed (RESULT.md:45): `PageBackup:declined`, `Mitigate`/`Commander` declines, `failed`/`timedOut`. |
| C3 | 3 | MAPPING.md:7-26 covers every sentence of the source; the chart matches it (process.fsm.json). Page → backup → escalation (Page composite, Escalate); Diagnose agent with severity; Decide's three options with a reason and a bound of two (Decide trigger, `MAX_REDIAGNOSES = 2`); Mitigate record; SEV1 commander vs. engineer confirmation (ConfirmBy, Commander, `serviceBack`); postmortem for SEV1/2 only (NeedPostmortem); three ends. Additions are all routes the source leaves open and are recorded (RESULT.md:59-71): declines → `escalated` (allowed by the rubric), commander reject / `serviceBack: false` → back to Mitigate, a third rediagnose re-asks with a note (the loop's exit is the person's mitigate/false-alarm choice, RESULT.md:61, as expectations.md requires), postmortem failure → `resolved` with `notDone` (agents.md:44). Cast complete (see below). |
| C4 | 3 | People are asks (`ackOnCall`, `ackBackup`, `decide`, `mitigation`, `restored`), each addressed to the right role; severity routes are triggers; Diagnose and Postmortem are agent states with prompts, stand-ins (`scripted/incident.ts`) and `["read_data","Read","Write"]`; the 15-minute waits are a clock trigger on `state:enteredAt + var:ackWindowMs` (triggers/incident.ts:13-23) with the source's value as default (process.json:9). No per-item work, so no children (correct). |
| C5 | 3 | Descriptions are imperatives; outcomes are checkable facts (e.g. Diagnose: headings, a `Severity:` line, `severity` the same value). Each event names one fact and its sender ("The incident commander said the service is not back.", "The clock passed the acknowledgement window…", "The handler wrote escalation.md…"). Page's outcome (`responder`/`why`) is produced by its children; the root's outcome is true on each route into its ends, engine ends included. Engine events are undeclared (no trigger returns them), so carry no domain wording. |
| C6 | 3 | Every trigger reads only its `watch` keys and returns one event; handlers only open forms or write a fixed file (idempotent); the two no-person loops are bounded (`tries`, `pmTries` ≥ 3 → `checkFailed`, reset on success); only `@statewalker/fsm.process/triggers` is imported. Cosmetic: the page messages say "within 15 minutes" even when `ackWindowMs` is shortened (handlers/main/incident.ts:11,14). |
| C7 | 3 | a and b: same 8 ends; the normalised `logs/check/*.trace.json` (route, visits, children 0, files, vars, forms) are identical for every path. |
| C8 | 3 | LOG.md: 2 standalone validates (the first the expected P1/A3 step-2 run), 4 check.sh runs (one with 2 FAILs from path-file mistakes, fixed in one round), ~9 minutes, no dead end. (LOG.md's timestamps are out of order at lines 9 and 18: sloppy, not scored.) |
| C9 | pass | `check.sh a claude real-sev1`: `PASS real-sev1 (resolved)`, `agent.Diagnose.1/2`, `agent.Postmortem.1` all `claude`. The second `diagnosis.md` follows the engineer's reason (cdn-edge as cause and affected service), keeps `Severity: SEV1` with `severity: "SEV1"`, marks the unknown root cause as an assumption; `postmortem.md` has non-empty Alert, Diagnosis, Mitigation from the three inputs. Both meet their outcomes. |

Total: 24 / 24.

## Expectations

- Timers on on-call, backup, escalation: clock trigger + `ackWindowMs`, both expiries tested shortened (nobody-acks: `PageOnCall:expired`, `PageBackup:expired`, `Unacknowledged`, `Escalate`). Met.
- Agent states with prompt, stand-in, `Write`; Diagnose outputs `diagnosis.md` + `severity`. Met.
- Three-way choice, rediagnose loop with reason, bounded at 2, exit recorded (RESULT.md:61; sev2-rediagnose: `Decide:noRoundsLeft`, `decide#4` "No rediagnoses left"). Met.
- Severity routing and postmortem only for SEV1/SEV2 (sev1-commander-rejects, sev2-rediagnose `!Commander`, sev3-backup `!Postmortem`). Met.
- Ends resolved (several routes), falseAlarm, escalated. Met.

## Path checks

Each path pins what makes it distinct: `declines` the `responder: backup` and `status: declined`; `nobody-acks` the escalation text and `!diagnosis.md`; `false-alarm` the `noReason` note on openings 2-3 and its absence on `decide#1`; `sev3-backup` "backup engineer" in later forms; `postmortem-bound` `notDone`; `real-sev1` "cdn-edge" in both files. No vacuous `forms`/`vars` check found; check.sh prints no `AMBIGUOUS`. Gap: the decline routes of `PageBackup`, `Mitigate` and `Commander` each assign their own `why`, untested (listed in RESULT.md:45).

## Cast

MAPPING.md:63-75 has a Cast: monitoring (out of run, starts the run), onCall, backup, assistant, commander, manager (out of run, the `escalated` end), plus clock/check/decision; each state's participants and each event's sender are listed. The chart names roles only (`onCall`, `backup`, …); each form's `addressee.roles` is the role whose answer ends the state (`ackOnCall` onCall, `ackBackup` backup, `decide`/`mitigation` both engineer roles with `responder`/`answeredBy` naming who acknowledged, `restored` commander); every event description names its sender. Engine failures are not declared, so no domain wording. Small inconsistency: `monitoring` is in the Cast but not in the root's `roles` (chart.md: "the root: every role"); arguably right, since monitoring has no state. The cast rules cost friction once: the senders column needs event names before the chart exists (LOG.md:16).

## Findings

1. **skill (medium)** — SKILL.md step order vs. the Cast's senders. LOG.md:16: "the skill orders 'Map → Chart → Goals → Code' but MAPPING.md's Cast/Goals need every event name, which only exists once the chart is drawn". Fix: in SKILL.md step 1 keep roles and participants; fill the 'sends' column in step 2/3.
2. **skill (medium)** — No shape for "acknowledge within N, else page the next" nor a Branches line for "addressed to whoever answered earlier". LOG.md:26 ("needed both rules at once … the skill does not join them for acknowledgements with a window"), LOG.md:11. Fix: a waits.md shape (approval + clock trigger on `state:enteredAt` + window parameter; reject/decline = no acknowledgement; next leaf on `expired`/`declined`) and a SKILL.md Branches line pointing to people.md's `answeredBy` rule.
3. **skill (low)** — Silent on the run's starter (LOG.md:12: "not clear whether the alert is an outside resource needing a fake … or just a start parameter") and on an unrouted reject (LOG.md:25); testing.md's forms rule shows no numbered-opening negation, which cost a check run (LOG.md:24, logs/03-check.txt). Fix: a Cast/outside.md sentence on the starter (`out of run`, input is a start parameter, no fake), a people.md rule for unrouted rejects (back to the producing step with the comment as `facts.reason`, in RESULT.md), and the example `"decide#1": "!Say why"` in testing.md.

No engine or scenario findings. Also noted (session, not scored): LOG.md:27 asks whether check.sh's validate counts as an attempt; criteria.md answers it, the skill does not need to.
