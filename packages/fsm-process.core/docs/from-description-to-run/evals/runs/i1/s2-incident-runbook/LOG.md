# LOG — eval i1 s2-incident-runbook

Start: 22:14:12

| time | action | command | result |
|---|---|---|---|
| 22:14:12 | Install deps | `pnpm install` | done in 3.7s; 2 WARN bin links to fsm-process.core dist missing (apps only) |
| 22:14:17 | Read skill | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps; refs patterns/chart/code/testing |
| 22:15:39 | Read references | `cat reference/{patterns,chart,code,testing}.md` | 4 files, 164 lines |
| 22:15:39 | Read source | `cat evals/scenarios/s2-incident-runbook/source.md` | 5 stages, 3 ends (resolved, false alarm, escalated) |
| 22:15:39 | Checked CLI help for clock control | `$FSM --help` | no fake clock / time-travel option |

FRICTION: The skill/testing.md say to run one path per end, but the source's escalation end needs two 15-minute acknowledgement windows to pass and the CLI has no clock control. Nothing in the skill says how to test a wait path. Instead: the window is a root parameter `ackWindowMs` (default 900000 = 15 min) read by a `clock` trigger; timeout paths pass `--param ackWindowMs=1500`.

FRICTION: patterns.md "A wait or a deadline" offers `after`/`timeout`/`at` with fixed durations only; a duration from a parameter is not covered. Used a hand-written `observe({watch:["clock","state:enteredAt",…]})` trigger from README §4 instead of chart timers.

| 22:15:39 | Read README timers/asks sections | `sed -n 195,220p; 296,372p README.md` | clock trigger pattern d.reached(enteredAt+ms); ask kinds |
| 22:16:36 | Wrote MAPPING.md (step 1) | `Write MAPPING.md` | 13 stage rows, 3 ends, 3 loops, goals for Page/Mitigation/root |
| 22:16:41 | Wrote chart process.json + process.fsm.json (step 2) | `Write processes/Incident/*` | 1 process, 2 composites, 12 leaves |
| 22:16:41 | Validate #1 (chart) | `$FSM validate processes > logs/01-validate-chart.txt` | invalid: 11 P1 (expected) + 11 P5 'path not relative' |

FRICTION: chart.md shows `files: [{ path }]` with no word on the form, and code.md uses `file:/draft.md` (leading slash) in triggers; the validator (P5) wants chart paths relative (`diagnosis.md`). Removed the leading slash in the chart, kept `file:/…` in watch keys.

| 22:16:57 | Validate #2 (chart) | `$FSM validate processes > logs/02-validate-chart.txt` | only the 12 expected P1 errors |
| 22:16:57 | Goals check (step 3) | `edit MAPPING.md` | every fact of Page/Mitigation/root has a producer; every child serves a fact; no chart change |
| 22:17:43 | Wrote triggers/handlers/prompts/scripted (step 4) | `Write processes/Incident/{triggers,handlers/main,prompts,scripted}` | 12 triggers, 8 handlers, 2 prompts, 2 stand-ins |
| 22:17:43 | Validate #3 (code) | `$FSM validate processes > logs/03-validate-code.txt` | valid: Incident |
| 22:17:43 | Simplified Decide message; dropped unused diagnosisAttempt output | `python3 edit` | chart/prompt/stand-in consistent |
| 22:17:43 | Validate #4 (code) | `$FSM validate processes > logs/04-validate-code.txt` | valid: Incident |

FRICTION: Run 1 ended `failed`: "declared outputs did not change: rediagnoseReason". Neither the skill nor its references say that every declared output (file or variable) must change during each visit unless marked `"required": false`, nor that variables assigned by the trigger count as changed. Found it in `src/core/outputs.ts` / `instance.ts checkOutputs`. Marked outputs written only on some branches (`Decide.rediagnoseReason`, `PagePrimary/PageBackup.responder`) and the loop-rewritten `CheckConfirmation` `mitigation.md` as `"required": false`.

| 22:20:15 | Wrote paths/sev1-resolved.json | `Write` | 4 answers |
| 22:20:15 | Run #1 sev1-resolved | `$FSM run Incident --library processes --param alert=… --answers paths/sev1-resolved.json --home .home/sev1-resolved > logs/05-run-sev1-resolved.txt` | ended (failed) — outputs check on Decide |
| 22:20:15 | Inspect run #1 | `$FSM inspect <run> --home .home/sev1-resolved --history > logs/06-inspect-sev1-resolved.txt` | failed check outputs: rediagnoseReason did not change |
| 22:20:15 | Read engine source for outputs rule | `sed src/core/outputs.ts, instance.ts:2160` | required!==false outputs must change; assigned vars count |
| 22:20:15 | Marked branch-only outputs required:false | `python3 edit process.fsm.json` | 4 outputs |

FRICTION: Run 2 failed: a handler's `ctx.files.write("/mitigation.md", …)` is refused ("not a path inside the instance"). code.md shows only a stand-in writing `"/draft.md"` (accepted) and triggers watching `file:/draft.md`; it never says handler paths must be relative. Changed handler writes to `mitigation.md`, `escalation.md`, `resolution.md`; kept `file:/…` watch keys.

FRICTION: testing.md suggests `(sleep 600; echo quit) | $FSM run …`; the run host does not exit after `ended`, so every run blocks until the sleep ends. Used `(sleep 25; echo quit)` instead (enough for these scripted runs; longer for the timeout paths).

| 22:22:36 | Validate #5 | `$FSM validate processes > logs/07-validate.txt` | valid: Incident |
| 22:22:36 | Run #2 sev1-resolved | `… --home .home/sev1-resolved-2 > logs/08-run-sev1-resolved.txt` | ended (failed) — handler path /mitigation.md refused |
| 22:22:36 | Inspect run #2 | `$FSM inspect … --history > logs/09-inspect-sev1-resolved.txt` | error: path not inside the instance |
| 22:22:36 | Handler writes made relative | `sed handlers/main/incident.ts` | 3 paths |
| 22:23:22 | Validate #6 | `$FSM validate processes > logs/10-validate.txt` | valid: Incident |
| 22:23:22 | Run #3 sev1-resolved | `$FSM run Incident --library processes --param alert='API outage…' --answers paths/sev1-resolved.json --home .home/sev1-resolved-3 > logs/11-run-sev1-resolved.txt` | ended (resolved) ✔ |
| 22:23:22 | Wrote 9 more answers files | `Write paths/*.json` | 10 paths total |
| 22:23:47 | Run false-alarm | `$FSM run Incident --library processes --param alert='Checkout latency degraded'  --answers paths/false-alarm.json --home .home/false-alarm > logs/14-run-false-alarm.txt` | ended (falseAlarm) |
| 22:23:47 | Run rediagnose-then-resolved | `$FSM run Incident --library processes --param alert='Disk 80% on build agent'  --answers paths/rediagnose-then-resolved.json --home .home/rediagnose-then-resolved > logs/15-run-rediagnose-then-resolved.txt` | ended (failed) |
| 22:23:47 | Run sev3-resolved | `$FSM run Incident --library processes --param alert='Disk 80% on build agent'  --answers paths/sev3-resolved.json --home .home/sev3-resolved > logs/13-run-sev3-resolved.txt` | ended (resolved) |
| 22:23:47 | Run sev2-resolved | `$FSM run Incident --library processes --param alert='Checkout latency degraded'  --answers paths/sev2-resolved.json --home .home/sev2-resolved > logs/12-run-sev2-resolved.txt` | ended (resolved) |

FRICTION: Run rediagnose-then-resolved failed: "declared outputs did not change: severity" on the 2nd visit of `Diagnose` — a rediagnosis may keep the same severity, but the engine requires every required output to change on every visit. The skill's loop pattern ("Sent back / retried") does not warn about this. Marked `Diagnose.severity` `"required": false` (the trigger still requires a valid SEV value, and `diagnosis.md` stays required, so a revisit must rewrite the file).

| 22:24:02 | Inspect rediagnose-then-resolved | `$FSM inspect … --history > logs/16-inspect-rediagnose-then-resolved.txt` | agent ran, then outputs check failed on unchanged severity |
| 22:24:02 | Diagnose.severity required:false | `python3 edit process.fsm.json` | done |
| 22:24:03 | Validate #7 | `$FSM validate processes > logs/17-validate.txt` | valid: Incident |
| 22:24:28 | Run sev1-commander-rejects | `$FSM run Incident --library processes --param alert='API outage: 5xx on all endpoints'  --answers paths/sev1-commander-rejects.json --home .home/sev1-commander-rejects > logs/20-run-sev1-commander-rejects.txt` | ended (resolved) |
| 22:24:28 | Run rediagnose-limit-false-alarm | `$FSM run Incident --library processes --param alert='Checkout latency degraded'  --answers paths/rediagnose-limit-false-alarm.json --home .home/rediagnose-limit-false-alarm > logs/19-run-rediagnose-limit-false-alarm.txt` | ended (failed) |
| 22:24:28 | Run sev2-not-restored | `$FSM run Incident --library processes --param alert='Checkout latency degraded'  --answers paths/sev2-not-restored.json --home .home/sev2-not-restored > logs/21-run-sev2-not-restored.txt` | ended (resolved) |
| 22:24:28 | Run rediagnose-then-resolved | `$FSM run Incident --library processes --param alert='Disk 80% on build agent'  --answers paths/rediagnose-then-resolved.json --home .home/rediagnose-then-resolved > logs/18-run-rediagnose-then-resolved.txt` | ended (resolved) |
| 22:24:33 | Run escalated | `$FSM run Incident --library processes --param alert='API outage: 5xx on all endpoints' --param ackWindowMs=2000 --answers paths/escalated.json --home .home/escalated > logs/23-run-escalated.txt` | ended (escalated) |
| 22:24:33 | Run backup-ack-resolved | `$FSM run Incident --library processes --param alert='Disk 80% on build agent' --param ackWindowMs=2000 --answers paths/backup-ack-resolved.json --home .home/backup-ack-resolved > logs/22-run-backup-ack-resolved.txt` | ended (resolved) |

FRICTION: Run rediagnose-limit-false-alarm failed: "declared outputs did not change: decision" on the 2nd `Decide` visit (rediagnose chosen again). The engine comment says "variables the proposal assigns count as changed", but `readOutputs` only merges the assignment and compares digests, so re-assigning the same value counts as unchanged. Every output of a state inside a loop that can legitimately repeat its value must be `"required": false`. Applied to `Decide.decision`, `CheckRediagnose.rediagnosesLeft`, `Mitigate.mitigation`, `CommanderConfirm.commanderConfirmation`. (Earlier runs passed only because the scripted answers happened to differ.)

| 22:24:51 | Inspect rediagnose-limit | `$FSM inspect … --history > logs/24-inspect-rediagnose-limit.txt` | outputs check: decision unchanged on Decide visit 2 |
| 22:24:51 | Read instance.ts readOutputs | `grep -n readOutputs src/core/instance.ts` | same-value assignment = unchanged |
| 22:24:51 | Loop outputs required:false | `python3 edit process.fsm.json` | 4 outputs |
| 22:24:52 | Validate #8 | `$FSM validate processes > logs/25-validate.txt` | valid: Incident |
| 22:25:21 | Run false-alarm | `$FSM run Incident --library processes --param alert='Checkout latency degraded'  --answers paths/false-alarm.json --home .home/false-alarm > logs/29-run-false-alarm.txt` | ended (falseAlarm) |
| 22:25:21 | Run sev2-not-restored | `$FSM run Incident --library processes --param alert='Checkout latency degraded'  --answers paths/sev2-not-restored.json --home .home/sev2-not-restored > logs/33-run-sev2-not-restored.txt` | ended (resolved) |
| 22:25:21 | Run rediagnose-limit-false-alarm | `$FSM run Incident --library processes --param alert='Checkout latency degraded'  --answers paths/rediagnose-limit-false-alarm.json --home .home/rediagnose-limit-false-alarm > logs/31-run-rediagnose-limit-false-alarm.txt` | ended (falseAlarm) |
| 22:25:21 | Run sev2-resolved | `$FSM run Incident --library processes --param alert='Checkout latency degraded'  --answers paths/sev2-resolved.json --home .home/sev2-resolved > logs/27-run-sev2-resolved.txt` | ended (resolved) |
| 22:25:21 | Run sev3-resolved | `$FSM run Incident --library processes --param alert='Disk 80% on build agent'  --answers paths/sev3-resolved.json --home .home/sev3-resolved > logs/28-run-sev3-resolved.txt` | ended (resolved) |
| 22:25:21 | Run sev1-resolved | `$FSM run Incident --library processes --param alert='API outage: 5xx on all endpoints'  --answers paths/sev1-resolved.json --home .home/sev1-resolved > logs/26-run-sev1-resolved.txt` | ended (resolved) |
| 22:25:21 | Run rediagnose-then-resolved | `$FSM run Incident --library processes --param alert='Disk 80% on build agent'  --answers paths/rediagnose-then-resolved.json --home .home/rediagnose-then-resolved > logs/30-run-rediagnose-then-resolved.txt` | ended (resolved) |
| 22:25:21 | Run sev1-commander-rejects | `$FSM run Incident --library processes --param alert='API outage: 5xx on all endpoints'  --answers paths/sev1-commander-rejects.json --home .home/sev1-commander-rejects > logs/32-run-sev1-commander-rejects.txt` | NOT ENDED |
| 22:25:26 | Run escalated | `$FSM run Incident --library processes --param alert='API outage: 5xx on all endpoints' --param ackWindowMs=2000 --answers paths/escalated.json --home .home/escalated > logs/35-run-escalated.txt` | ended (escalated) |
| 22:25:26 | Run backup-ack-resolved | `$FSM run Incident --library processes --param alert='Disk 80% on build agent' --param ackWindowMs=2000 --answers paths/backup-ack-resolved.json --home .home/backup-ack-resolved > logs/34-run-backup-ack-resolved.txt` | ended (resolved) |

FRICTION: In a batch of 10 parallel runs, `sev1-commander-rejects` (log 32) produced an empty output file and no `--home` folder, with no error text. Not a skill issue as such (parallel runs are not mentioned anywhere); re-ran it alone (log 36).

| 22:25:58 | Run sev1-commander-rejects | `$FSM run Incident --library processes --param alert='API outage: 5xx on all endpoints'  --answers paths/sev1-commander-rejects.json --home .home/sev1-commander-rejects > logs/36-run-sev1-commander-rejects.txt` | ended (resolved) |
| 22:26:04 | Inspect sev1-resolved | `$FSM inspect 3de8a243-0bed-43e2-9d8c-8658334cd3d9 --home .home/sev1-resolved --history > logs/37-inspect-sev1-resolved.txt` | events:  acknowledged diagnosed mitigate recorded commanderNeeded restored postmortemNeeded drafted resolved  |
| 22:26:05 | Inspect sev2-resolved | `$FSM inspect ff8f4de5-488d-4532-ae5c-fb358d9e3ee0 --home .home/sev2-resolved --history > logs/38-inspect-sev2-resolved.txt` | events:  acknowledged diagnosed mitigate recorded restored postmortemNeeded drafted resolved  |
| 22:26:06 | Inspect sev3-resolved | `$FSM inspect 9cbfa7a0-614e-48c8-9243-81a71448e5ee --home .home/sev3-resolved --history > logs/39-inspect-sev3-resolved.txt` | events:  acknowledged diagnosed mitigate recorded restored postmortemSkipped resolved  |
| 22:26:07 | Inspect false-alarm | `$FSM inspect 7b55a9aa-2b75-49f7-a52f-a2784e48bfdb --home .home/false-alarm --history > logs/40-inspect-false-alarm.txt` | events:  acknowledged diagnosed falseAlarm  |
| 22:26:07 | Inspect rediagnose-then-resolved | `$FSM inspect 195fba4a-04bf-4789-b3df-c33910356441 --home .home/rediagnose-then-resolved --history > logs/41-inspect-rediagnose-then-resolved.txt` | events:  acknowledged diagnosed rediagnose retryAllowed diagnosed mitigate recorded restored postmortemSkipped resolved  |
| 22:26:08 | Inspect rediagnose-limit-false-alarm | `$FSM inspect e3d6d8cb-a89f-49ac-9c55-57b42e094385 --home .home/rediagnose-limit-false-alarm --history > logs/42-inspect-rediagnose-limit-false-alarm.txt` | events:  acknowledged diagnosed rediagnose retryAllowed diagnosed rediagnose retryAllowed diagnosed rediagnose retriesExhausted falseAlarm  |
| 22:26:09 | Inspect sev1-commander-rejects | `$FSM inspect 1f3656d7-f165-4e94-9300-211f6c345479 --home .home/sev1-commander-rejects --history > logs/43-inspect-sev1-commander-rejects.txt` | events:  acknowledged diagnosed mitigate recorded commanderNeeded notRestored recorded commanderNeeded restored postmortemNeeded drafted resolved  |
| 22:26:10 | Inspect sev2-not-restored | `$FSM inspect c3e79fa7-eff8-432b-87bc-36a28530a303 --home .home/sev2-not-restored --history > logs/44-inspect-sev2-not-restored.txt` | events:  acknowledged diagnosed mitigate recorded notRestored recorded restored postmortemNeeded drafted resolved  |
| 22:26:11 | Inspect backup-ack-resolved | `$FSM inspect 33d332a7-d4c3-4e7c-8049-6fd46fde6fe7 --home .home/backup-ack-resolved --history > logs/45-inspect-backup-ack-resolved.txt` | events:  ackExpired acknowledged diagnosed mitigate recorded restored postmortemSkipped resolved  |
| 22:26:12 | Inspect escalated | `$FSM inspect d85b8edd-3b5f-4c1e-bdd3-5cfe418d72be --home .home/escalated --history > logs/46-inspect-escalated.txt` | events:  ackExpired ackExpired escalated  |
| 22:26:35 | Wrote RESULT.md (step 6) | `Write RESULT.md` | 10 paths, all expected ends |

## Totals

- Validate attempts: 8 (logs 01, 02, 03, 04, 07, 10, 17, 25)
- Run attempts: 24 (logs 05, 08, 11–15, 18–23, 26–36); 4 ended `failed` (05, 08, 15, 19) and 1 produced no output (32). In the final library, all 10 paths end as expected.
- Wall time: 22:14:12 → 22:26:35 (12 min 23 s)
