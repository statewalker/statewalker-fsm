# Evaluation — i2 / s2-incident-runbook

Evaluator reran everything on copies (`/tmp/claude-0/s/095379950585/scratchpad/eval-i2/s2-incident-runbook/{a,b,c}`, `.home` and `logs/check` removed first).

**Scores:** C1 3 · C2 3 · C3 2 · C4 3 · C5 2 · C6 3 · C7 3 · C8 2 → **21 / 24**. C9: **pass**.

## Scores and evidence

### C1 Valid and built — 3
`cli validate <copy>/processes` → `valid: Incident`, no warning or error. `check.sh` on both copies → `validate: ok; build: ok`.

### C2 Every path runs — 3
`check.sh` on copy a and copy b: 10/10 `PASS` (escalated ×3, falseAlarm ×2, resolved ×5). Coverage of `expectations.md`:
- resolved, several routes: SEV1 via Commander + postmortem (`resolved-sev1-commander`), SEV2 via backup + SelfConfirm + postmortem (`resolved-sev2-backup`), SEV3 without postmortem (`resolved-sev3-no-postmortem`), rediagnose then mitigate, not-back loop.
- false alarm: `false-alarm`, `rediagnose-twice-same-reason` (exits through `decideFinal`).
- escalated: both windows expire (`escalated-no-ack`), primary declines then backup silent, diagnosis agent fails.
- timeouts: tested with `"ackWindowMs": 1000` in the path params (paths/escalated-no-ack.json, resolved-sev2-backup.json); the history shows `expired` then `noAck` from the trigger 1 s apart (`inspect --history`: steps 1 and 2 at 224159848Z / 224200849Z). Credited per the expectations.
- Not run: the rediagnose-twice-then-mitigate route and the Postmortem `failed` → Resolve route (a silent-source decision). Not required by the expectations.

### C3 Fidelity — 2
Every stage, decision, person and wait of the source is in MAPPING.md (lines 7-26) and in the chart; the silent-source decisions (agent fails → Escalate, not-back → Record, postmortem fails → still resolved, decline = no ack, loop exit via `decideFinal`) are recorded in MAPPING.md:46-52 and RESULT.md:32-45. One gap: "the engineer who acknowledged" is not the addressee of the later forms: `SelfConfirm`'s ask is addressed to role `on-call` (process.fsm.json:517-529) even when the backup acknowledged; `Decide` and `Record` asks have no addressee. The engineer is only named in the message (handlers/main/incident.ts:136-152). Minor: the source's "they say why" is not enforced (reason optional, fallback "The engineer gave no reason.", triggers/incident.ts:9,53).

### C4 Right primitives — 3
People are `asks` (ack, backupAck, decide/decideFinal, notes, confirm, selfConfirm). Data decisions are triggers (`ConfirmRoute`, `PostmortemRoute`, triggers/incident.ts:68-99). Waits are a clock trigger over `state:enteredAt` + `ackWindowMs` (triggers/incident.ts:17-39), the pattern of reference/patterns.md:43. Agent states `Diagnose` and `Postmortem` have prompts, scripted stand-ins and `Write` in `agent.tools` (process.fsm.json:202-207, 627-633). The rejection reason reaches the next Diagnose via `facts.reason` (history: step 3 `"facts":{"reason":"Latency is from the probe region only."}`; round-1 diagnosis.md "Revised after the engineer's reason"). There is no per-item or simultaneous work, so no spawns are needed.

### C5 Goals and events — 2
Outcomes are checkable facts. Every composite's outcome is matched to its children (MAPPING.md:54-63; e.g. Close: "postmortem.md exists for SEV1/SEV2 … resolved" ← PostmortemRoute/Postmortem/Resolve). Each event description names one fact. But several state descriptions are statements, not imperatives: Decide "The engineer who acknowledged reads the diagnosis and chooses…" (process.fsm.json:235), Record "The engineer records what they did." (:380), Commander "The incident commander confirms…" (:450), SelfConfirm "The engineer confirms…" (:490).

### C6 Code — 3
Triggers read only their `watch` keys (e.g. Primary watches clock, state:enteredAt, var:ackWindowMs, var:onCall, form:ack and reads only those). Each returns one event at a time. The only import is `@statewalker/fsm-process.core/triggers` (triggers/incident.ts:2; handlers and scripted import nothing). Handlers are idempotent: Escalate writes only when the content differs (handlers:169); Resolve assigns a value. The rediagnose loop is bounded: `round < 2` (triggers:52) plus the `decideFinal` form (handlers:135). The not-back loop is unbounded, but every turn needs a new human answer and RESULT.md:40-41 records the choice. Non-event strings sit in constants (triggers:7-14).

### C7 Reproducible — 3
Copies a and b: same end for all 10 paths. The run stores list the same files (only timestamped log names differ). The content hashes of every `instances/root/data/*` file (diagnosis.md, postmortem.md, escalation.md) are identical across the copies (`diff a.files b.files` → no difference, 23 entries). Each run has one instance (`root`) and no children in both copies.

### C8 Effort — 2
LOG.md:35-38: 5 validate runs (3 standalone, logs/01, 02, 05; plus 2 inside check.sh), 2 check.sh runs (both 10/10), wall time ≈ 5.5 min (22:35:28 → 22:40:53). There was no real dead end. The second check fixed a defect that the tools did not show (parameter defaults not applied). There were more than 3 validate attempts, so the score is 2.

### C9 Real agent — pass
Copy c kept only `resolved-sev1-commander`. `check.sh <c> claude` → `PASS resolved-sev1-commander (resolved)` in 40 s. History: Diagnose ran with `"adapter":"claude"` and wrote a real diagnosis.md with "**SEV1**". The SEV1 route went `commander` → `confirmed` → `needed`. Postmortem (claude) wrote postmortem.md (blameless; times "unknown" as the prompt asks), then `drafted` → `resolved`.

## Expectations check
- 15-min ack deadline on-call → backup → escalated: yes, clock trigger with default 900000, shortened by params in tests (C2).
- Diagnose (diagnosis.md + severity), Postmortem (postmortem.md): prompts, stand-ins and `Write`: yes.
- Three-option choice; rediagnose loops back with the reason, bounded to 2; the exit after it is recorded in RESULT.md:39: yes.
- SEV1 → commander, SEV2/3 → engineer; postmortem only SEV1/SEV2: yes (sev1/sev2/sev3 paths; the sev3 run has no postmortem.md).
- Ends resolved (several routes), falseAlarm, escalated: yes.
- Timeout paths tested by shortening the timer: yes.

## Findings

1. **engine (high)**: `default`s of process.json parameters are not applied. The run's start variables are only `{"alert": ...}` (verified on resolved-sev3-no-postmortem). Without the session's fallback, the documented clock trigger would never fire. Fix: apply the defaults at start, or have the validator warn.
2. **skill (high)**: reference/chart.md:7 and reference/patterns.md:43 ("default the source's value") imply the default reaches the trigger. reference/code.md:58 reads `var:ackWindowMs` with no fallback. Session: "FRICTION: chart.md says 'Each parameter becomes a variable of the instance' … but defaults are not applied … check.sh cannot catch it." Fix: show the fallback in code.md and patterns.md, say in chart.md that `default` is documentation only, and add a testing.md path without the timing params that checks the forms name real people.
3. **skill (medium)**: check.sh compares only the end event (scripts/check.sh:24-29). Session: "FRICTION: check.sh only compares the end event; a wrong route that reaches the right end … passes." `inspect --history` also truncates entries. Fix: an optional `route` (states visited, in order) and `files` in path files, checked by check.sh; document it in reference/testing.md.
4. **skill (medium)**: there is no example of a clock trigger, and nothing says how to make a stand-in fail. Session: "FRICTION: no example process … uses a clock trigger" and "the skill does not say how to make a scripted stand-in fail to test a `failed` route; read src/agents/scripted.ts". Fix: say in testing.md that a stand-in that throws sends `failed`, steered by its inputs rather than a test-only parameter (see also FRICTION 22:36:54), and add a timed example process.
5. **skill (low)**: forms can only be addressed by static roles, so "the engineer who acknowledged" cannot be targeted. Fix: document a runtime addressee override, or say the role is advisory and the message must name the person.
6. **scenario (low)**: the expectations do not say whether a rediagnose without a reason must be refused.
