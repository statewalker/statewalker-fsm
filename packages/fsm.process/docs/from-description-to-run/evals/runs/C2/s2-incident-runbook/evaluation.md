# Evaluation: s2-incident-runbook, C2 (alternative C, roles HFSM)

Evaluator reran everything on copies under the scratchpad (`a`, `b`, plus `c` for extra probes), with frozen skill scripts (`scripts/check.sh`, `FSM_CLI=packages/fsm.process/scripts/cli.mjs`).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok` (no error/warning lines); `routes: ok (IncidentRunbook 31 pairs, 15 covering routes)`, `cases: ok (10 table leaves, 646 cases)`. Session's own `validate --strict: 0 error(s), 0 warning(s)` (logs/check/static.txt:1-4 region, RESULT.md "Check"). |
| C2 | 2 | 13/15 PASS on both copies; `NOT ENDED smoke-IncidentRunbook-escalated-2 / -3 (waits on nothing: PageOnCall / PageBackup)` (the 15m deadline). Expected items: resolved SEV1 (resolved, resolved-3 PASS), resolved SEV3 (resolved-2 PASS), falseAlarm (8 paths PASS), escalated by decline (escalated, escalated-4 PASS), commander loop (resolved-3 PASS), rediagnose loop one round (falseAlarm-4 PASS). Expiry routes: not run, but covered by layers (static.txt covering routes `PageOnCall:expired → PageBackup:declined → Escalate:escalated`, `PageOnCall:declined → PageBackup:expired → …`; rule cases `PageOnCall:expired ← pageOnCall expired`, `PageBackup:expired ← pageBackup expired`), and MAPPING.md "Not run" explains why: credited. Not covered by any path nor by a listed route/case: SEV2 → postmortem → resolved (the only SEV2 covering route ends `DraftPostmortem:failed`), and the rediagnose bound (no case with `rediagnoseCount == maxRediagnoses`). ≥ ¾ → 2. Evaluator probes on copy `c` (deadline rewritten to `3s`, two hand-written paths) all PASS: `eval-bound (falseAlarm)` (3 rediagnoses asked, Diagnose visited 3×, Decide 4×), `eval-sev2 (resolved)`, `smoke-…-escalated-2 (escalated)`, `smoke-…-escalated-3 (escalated)` – the chart is right; the session's paths just don't show it. |
| C3 | 2 | All stages, people, waits and decisions present (MAPPING.md Stages table ↔ process.fsm.json transitions). Departures/inventions: (1) `Decide`/`Mitigate` address both engineer roles instead of "the engineer who acknowledged" (MAPPING.md "Departure"); (2) q1 only partly honoured – `rediagnose` stays in the enum and re-asks (process.fsm.json Decide `enum: [mitigate, falseAlarm, rediagnose]`); (3) invented `failed` end with a 3-round bound on agent checks ("The source sets no such limit", RESULT.md); (4) engineer also self-confirms on SEV1 before the commander (Mitigate `serviceBack` always required). (1)–(3) are recorded; together one point. Source's "at most twice" exit decision recorded in RESULT.md (q1). |
| C4 | 2 | Asks for people with `deadline: "15m"`, `onExpiry: "expire"` (PageOnCall, PageBackup); data decision `CheckSeverity` is a table; agent states with prompts, stand-ins and `tools: [read_data, Read, Write]`; bounded `rounds`. Agent tiers: root `agent: {tier: normal, effort: medium}` inherited by **Diagnose** (normal/medium – judging and writing, fits) and **DraftPostmortem** (normal/medium – writing from sources, fits); no vendor `agent.model`. Faults: flat chart, no composites – the natural phases (paging with backup; diagnose/decide loop; mitigate/confirm/postmortem) have no description/outcome/outputs, so agents get only the root context. Quoted from `.home/smoke-IncidentRunbook-falseAlarm-4/runs/<run>/instances/root/jobs/agent.Diagnose.2.json` (C9 run): "## Where this state sits — Process IncidentRunbook — Take one alert from the page to its end: an engineer acknowledges, the assistant diagnoses, the engineer decides and mitigates, and a serious incident gets a postmortem. Expected outcome: The incident is resolved (…), closed as a false alarm, or escalated to the engineering manager with status saying why." Also the SEV3 stand-in is keyed on the path's file name (`standins.json`: `"path": {"contains": "-resolved-2"}`), a test coupled to names, not inputs. Path checks: `AMBIGUOUS smoke-…-falseAlarm-5` (passes on falseAlarm-2) and `AMBIGUOUS smoke-…-falseAlarm-6` (passes on falseAlarm); falseAlarm-2's route `PageOnCall:reask` and escalated's `PageBackup:reask` are phantom (enum-closed forms cannot reask; `unproved … PageOnCall:reask, PageBackup:reask`), so those paths duplicate others; 7 `NEEDED` crossings, no vars/files check in any path. |
| C5 | 3 | Descriptions are imperatives ("Page the on-call engineer…", "Route the mitigated incident by the severity…"); outcomes checkable ("diagnosis.md names the probable cause, the affected services and one severity…, and severity holds that same value"); events name one fact. No composites, so the root outcome is produced by the leaves directly (Resolve/Decide/Escalate). Minor: re-ask `message`s sit on an unrelated event (Decide `mitigate` carries the rediagnose message; ConfirmService `confirmed` carries "Say what is still wrong"). |
| C6 | 3 | No hand-written trigger code: every state's events are CEL tables; `scripted/index.ts` only `play("Diagnose")`, `play("DraftPostmortem")`, importing the fixed `lib/standins.ts`. Loops with no person (`revise`) bounded by `rounds.max: 3`; person loops unbounded by design. `rediagnoseCount` is set once per event in the table. |
| C7 | 3 | Copies `a` and `b`: identical PASS/NOT ENDED lines; per-path hashes of the run's `instances/root/data/*` blobs identical (`diff cmp-a.txt cmp-b.txt` → SAME); no children. |
| C8 | 2 | logs/metrics.json: wall 574 s, expert wait 17 s, machine 557 s; 7 calls, `reworkCalls: 0` (no Check→Design or Review→Design/Analyse send-back). Designer's transcript has 4 `check-c.sh` runs (each one validate) → 4 validate attempts, no dead end → 2. |
| C9 | pass | `CHECK_LIMIT=900 check.sh a claude smoke-IncidentRunbook-falseAlarm-4` → `PASS smoke-IncidentRunbook-falseAlarm-4 (falseAlarm)`, `agent.Diagnose.1.json: claude`, `agent.Diagnose.2.json: claude` (the rediagnose loop). The second `diagnosis.md` has all three sections, Severity `SEV1` alone on its line, and addresses the rejection reason as the prompt asks ("The previous diagnosis was rejected with the reason "x", which does not say what is wrong… The cause is repeated because the alert leaves no other supported one"). DraftPostmortem not exercised by a real agent. |

Total C1–C8: **20 / 24**.

## Expectations

- Timers: 15m deadlines with `onExpiry: expire` on both pages, then `Escalate` – present; runs not attempted, explained in MAPPING.md "Not run" (credited); evaluator verified with a 3 s copy.
- Agent states Diagnose (diagnosis.md + `severity` enum output) and Postmortem (postmortem.md): prompts, stand-ins, `Write` – yes.
- Three-way choice; rediagnose loop with reason, bounded by `maxRediagnoses: 2`; exit after the bound recorded (q1) – yes, but the choice stays listed (re-ask).
- Severity routing SEV1 → commander, SEV2/3 → engineer; postmortem only SEV1/SEV2 – yes (`CheckSeverity`, `sev3` → Resolve).
- Ends resolved (SEV1, SEV3 run; SEV2 not run by the session), falseAlarm, escalated – yes (plus `failed`).

## Expert answers

- q1 (no more rediagnose after two): **partly** – the rule refuses it and the message says none is left, but the option is still offered.
- q2 (commander not back → same engineer with what is wrong, no limit): honoured (`ConfirmService:notBack → Mitigate`, `stillWrong` shown).
- q3 (decline moves on at once): honoured (`PageOnCall:declined → PageBackup`, `PageBackup:declined → Escalate`).
- q4 (decline to decide → escalated): honoured (`Decide:declined → Escalate`, `status` set).

## Findings

No `LOG.md` and no `FRICTION:` lines exist in this export; evidence is from the reruns and logs.

1. **skill / alt C, high** – Expiry routes never run, though the chart passes with a shortened deadline. Fix: a deadline-shortening mode in `.claude/skills/fsm-process-from-description/scripts/check.sh`, used by `alternatives/C-roles/tools/check-c.sh` for `:expired` routes; document in `reference/waits.md`, `reference/testing.md`.
2. **skill / alt C, high** – Generated paths cover pairs, not ends × branches or loop bounds (no SEV2-resolved path, no bound path); phantom `:reask` pairs on enum-closed forms; re-asked states lose their visit pin (static.mjs:256) → AMBIGUOUS; no vars checks for NEEDED crossings. Fix in `alternatives/C-roles/tools/static.mjs` (see evaluation.json).
3. **skill, medium** – Stand-in keyed on the path file name. Fix: per-path stand-in overrides in `scripts/standins.ts` + `reference/testing.md`, written by static.mjs from the targeted rule case.
4. **skill / alt C, medium** – Flat chart; ask for phase composites in `alternatives/C-roles/processes/Roles/prompts/Design.md` and `reference/shapes.md`.
5. **engine, low** – A form's enum cannot depend on vars, so q1 could only be approximated; support a computed enum or document the two-state pattern in `reference/people.md`.

## Top three changes to alternative C

1. `tools/check-c.sh` (+ `tools/static.mjs`): run `:expired` smoke paths on a build copy with deadlines rewritten to seconds – would have turned both NOT ENDED into PASS (shown on copy `c`).
2. `tools/static.mjs`: generate per-end/per-branch and loop-to-bound paths (SEV2 → drafted → resolved; three rediagnoses), drop unreachable `:reask` pairs, pin re-asks with a `forms` check, add `vars` checks for NEEDED crossings – lifts C2 and removes AMBIGUOUS.
3. `processes/Roles/prompts/Design.md`: require phase composites with outputs, and stand-ins keyed on inputs (with static.mjs writing per-path stand-in outputs) instead of `CHECK_PATH` – lifts C4.
