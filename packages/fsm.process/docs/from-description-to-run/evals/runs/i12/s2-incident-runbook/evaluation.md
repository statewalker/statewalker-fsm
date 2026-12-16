# Evaluation: i12 / s2-incident-runbook

Evaluator rerun on copies `/tmp/claude-0/s/095379950585/scratchpad/eval-i12/s2-incident-runbook/{a,b}` with a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

**Total: 23 / 24. C9: pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `check.sh a`: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: Incident`, no warnings. |
| C2 Every path runs | 3 | Both copies: 12/12 `PASS`, no `AMBIGUOUS`, no `NOT ENDED`. Ends covered: `resolved` by SEV1/commander (`sev1-commander-resolved`, `sev1-commander-rejects`), SEV2/backup/engineer (`sev2-backup-resolved`), SEV3/no postmortem (`sev3-no-postmortem`, `rediagnose-unclear`); `falseAlarm` (`false-alarm`, `diagnose-wrong-once`, `rediagnose-limit`); `escalated` by timer (`escalated-no-ack`, `ackWindowMs: 1000`, as the expectations credit) and by decline. Rediagnose loop bounded at 2 (`rediagnose-limit`: Diagnose 3 visits, Decide 4, form `decision#4` shows "No rediagnoses left"). Engine ends `checkFailed`, `failed` run too. |
| C3 Fidelity | 3 | MAPPING.md rows 0–6 cover every sentence; chart matches (Page{PageOnCall,PageBackup}, Diagnose, Decide, Mitigate{RecordMitigation,BySeverity,CommanderConfirm,EngineerConfirm,Restored}, NeedsPostmortem, Postmortem, Resolved, Escalate). Added routes are allowed by the rubric or recorded: declines → `escalated` (an end the source names), confirmation reject → back to RecordMitigation, rediagnose past two re-asks the form (exit by a person's choice, recorded in RESULT.md "Ambiguities"). "The engineer who acknowledged" is approximated by both roles plus a message naming `responder` — an engine limit, documented (MAPPING.md People). |
| C4 Right primitives | 3 | People are `asks` (ack/backupAck approvals, decision/mitigation questions, commander/engineer approvals); severity routing is triggers (BySeverity, NeedsPostmortem); the 15-minute wait is a clock trigger on `state:enteredAt + ackWindowMs` (triggers/incident.ts PageOnCall/PageBackup); Diagnose and Postmortem are agent states with prompts, scripted stand-ins and `agent.tools: ["read_data","Read","Write"]`. No per-item work, so no children needed. |
| C5 Goals and events | 2 | Outcomes are checkable (Diagnose: headings + `Severity:` line; Mitigate: `mitigation` and `mitigationConfirmedBy`), composites' outcomes come from their children. But five descriptions are not imperatives: process.fsm.json:327 (Decide "The engineer who acknowledged reads…"), :487, :561, :605, :650 ("One exit for both confirmations."). Event `rediagnose` "says the diagnosis is wrong, and why" (:350) joins two facts. Root outcome claims postmortem.md for SEV1/SEV2, untrue on the Postmortem `failed` → Resolved route. |
| C6 Code | 3 | Each trigger reads only its `watch` keys (e.g. `Resolved` watches `var:severity`, `file:/postmortem.md`), returns one event; only `@statewalker/fsm.process/triggers` is imported; handlers only open forms or write `escalation.md` (idempotent); the person-free Diagnose check loop is bounded (MAX_TRIES 3 → `checkFailed`, pinned by `diagnose-check-failed` `diagnoseTries: 3`). Counters live in trigger assigns, not handlers. |
| C7 Reproducible | 3 | Copies a and b: same end, visits, child count (0) and file names for all 12 traces; `.md` files under every home are byte-identical between a and b. |
| C8 Effort | 3 | LOG.md: 2 standalone validates, 3 check.sh runs (one failed path fixed by a path-syntax change, not a dead end), 13:09:04 → 13:19:05, about 10 minutes. |
| C9 Real agent | pass | `check.sh a claude real-sev1-rediagnose`: `PASS real-sev1-rediagnose (resolved)`, Diagnose ×2 and Postmortem ×1 by claude. diagnosis.md after the rediagnose blames the expired payments-gateway TLS certificate (the reason's cause), both sections and `Severity: SEV1`; postmortem.md has `## Alert`, `## Diagnosis`, `## Mitigation` (the renewed certificate), plus follow-ups traceable to the diagnosis. |

## Expectations

- Timers: met (clock trigger, `ackWindowMs` shortened to 1000 ms in `escalated-no-ack`, `sev2-backup-resolved`).
- Agent states: met (Diagnose writes diagnosis.md and assigns `severity`; Postmortem writes postmortem.md; prompts, stand-ins, `Write`).
- Three-way choice, rediagnose loop bounded to 2, exit decision recorded in RESULT.md: met.
- Severity routing and postmortem for SEV1/SEV2 only: met (`!CommanderConfirm` in sev2 path, `!Postmortem` in sev3 path).
- Ends resolved (several routes), false alarm, escalated: met.

## Path checks

Each path pins its distinguishing route (`!PageBackup`, `!EngineerConfirm`, `!CommanderConfirm`, `!Postmortem`, `!Diagnose`, `!Decide`), visit counts and the file contents that differ (severity line, `escalation.md` reason). check.sh printed no `AMBIGUOUS`. Gaps: the declines of PageBackup, RecordMitigation, CommanderConfirm and EngineerConfirm are not run (only Decide's); `timedOut` of both agents is untested (stated in RESULT.md).

## Findings

1. **skill (medium)** — `reference/testing.md`: `forms` negation by key (`"!decision#4"` = never opened) is undocumented, unlike `files`; cost one check.sh run. LOG.md: "FRICTION: in `files` a `!` key means never written, but in `forms` a `!` key is read as a form id that never opened". Fix: document both negation forms for `forms` and `files` side by side.
2. **skill (medium)** — `reference/code.md`: `Request` lacks `answeredBy` though patterns.md:14 relies on it. LOG.md: "code.md's `Request` type has no `answeredBy` and does not say its shape". Fix: add it with its type and what the CLI sets (`user`).
3. **skill (medium)** — `reference/chart.md`: give imperative examples for a person's step ("Ask the on-call engineer to choose …") and a pass-through; five descriptions here are declarative.
4. **skill (low)** — `reference/patterns.md`: say where `failed`/`timedOut` of an agent step after the goal is met goes, and that the root outcome names the "missing" variable. LOG.md FRICTION on Postmortem.
5. **skill (low)** — `reference/testing.md`: define "declines that go the same way" (per trigger branch, one per composite). LOG.md FRICTION on declines.
6. **engine (low)** — `ctx.form` overrides cannot narrow the addressee, so "the engineer who acknowledged" reaches both roles.
7. **skill (low)** — SKILL.md step 4: a stand-in given a person's correction should use it; the Diagnose stand-in always blames "the network".
