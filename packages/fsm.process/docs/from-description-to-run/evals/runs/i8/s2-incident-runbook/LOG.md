# LOG — eval i8, s2-incident-runbook

Times are local container time (`date +%H:%M:%S`).

- 10:10:29 Start. `pnpm install` at repo root → Done in 4s (two WARN: fsm-process bin missing in apps/* because dist not built; harmless).
- 10:11:00 Read `.claude/skills/fsm-process-from-description/SKILL.md`, `reference/{chart,code,patterns,testing}.md`, `scripts/check.sh`, the skill's `example/` and `examples/processes/Summarize` → OK.
- 10:11:30 Read source `evals/scenarios/s2-incident-runbook/source.md` (5 numbered steps, 3 ends) → OK.
- 10:12:30 Wrote `MAPPING.md` (stages, ends, loops, engine rows, Goals) → OK.
- 10:13:01 Wrote `processes/Incident/process.json` + `process.fsm.json`; `node packages/fsm.process/scripts/cli.mjs validate processes` → only P1 errors (12 leaves without trigger), as step 2 expects. Log: `logs/01-validate-chart.txt`.
- 10:14:21 Wrote `triggers/incident.ts`, `handlers/main/incident.ts`, `prompts/Diagnose.md`, `prompts/Postmortem.md`.
- 10:14:38 Wrote `scripted/incident.ts`; added `severity`, `confirmBy` as Postmortem inputs (its prompt asks who confirmed); `validate processes` → `valid: Incident`, no warnings. Log: `logs/02-validate-code.txt`.
- 10:15:12 Wrote 14 path files in `paths/`.
- 10:15:48 `CHECK_LIMIT=90 check.sh .` → 12 PASS, 2 FAIL: `diagnose-wrong-once` (4th Diagnose visit lost the engineer's revision: the stand-in only looked at the latest reason), `sev1-commander-resolved` (Postmortem stand-in's "wrong once" key /payment/ also matched this alert). Log: `logs/03-check.txt`.
- 10:15:59 Fixed the two stand-ins (Diagnose keeps an engineer-requested revision when a later visit only fixes the format, reading its previous `diagnosis.md`; Postmortem's wrong-once key narrowed to "payment provider"). `validate processes` → `valid: Incident`. Log: `logs/04-validate.txt`.
- 10:16:37 `CHECK_LIMIT=90 check.sh .` → 14/14 PASS, no AMBIGUOUS. Log: `logs/05-check.txt` (+ `logs/check/`).
- 10:16:49 Wrote `paths/real-sev1-rediagnose.json` (SEV1 alert, engineer rediagnoses once with a reason naming an expired TLS certificate, then mitigate, commander approves, postmortem). `check.sh . claude real-sev1-rediagnose` → FAIL (ended `resolved`, route as expected, but `diagnosis.md` does not contain "certificate"). Log: `logs/06-check-real.txt`.
- 10:17:45 Read the job file `agent.Diagnose.2.json`: the real agent did revise the cause (expired certificate), but its `Write` of `diagnosis.md` failed twice with `File has not been read yet. Read it first before writing to it.` (the file existed from visit 1 and `Read` was not in `agent.tools`); it then submitted `severity: SEV1` and ended Done. The trigger saw the old, complete file and sent `diagnosed`.
- FRICTION: the skill says "`Write` for file outputs, `Read` for file inputs" (patterns.md, Agent work) and never says that an agent state that is re-visited (a send-back loop) and rewrites its own output file needs `Read` too: the Claude CLI's `Write` refuses to overwrite a file it has not read. `validate` does not warn, the scripted stand-in cannot show it, and the trigger cannot tell a stale file from a rewritten one, so the run ends on the expected event with the old content. Did instead: added `Read` to `Diagnose.agent.tools` (Postmortem already had it).
- 10:17:52 Added `Read` to Diagnose's tools; `validate processes` → `valid: Incident`. Log: `logs/07-validate.txt`. Then `check.sh . claude real-sev1-rediagnose` → PASS (resolved) at 10:18:29. Log: `logs/08-check-real.txt` (+ `logs/check/summary-claude.txt`).
- 10:18:40 Read the real agent's files: `diagnosis.md` revised to the expired certificate (SEV1, three sections); `postmortem.md` has Alert / Diagnosis / Mitigation / Follow-up, draws only on the three sources, marks missing facts "unknown". No tool errors in any job file.
- 10:18:38 Final full scripted `check.sh .` → 14/14 PASS, no AMBIGUOUS (10:19:13). Log: `logs/09-check.txt` (+ `logs/check/summary.txt`).
- 10:19:50 Wrote `RESULT.md`.

## FRICTION

- FRICTION (most important): re-visited agent state rewriting its own output file needs `Read` in `agent.tools` with the Claude CLI; the skill says `Read` is for file inputs only. `validate`, the stand-in and the trigger all miss it: the real run ended `resolved` with the stale `diagnosis.md`. Only the path's `files` check caught it. Did instead: added `Read` to Diagnose.
- FRICTION: no end for a declined form the source does not cover. patterns.md says such a decline goes to "the source's end that is not a success", but this source has two (`falseAlarm`, `escalated`). Did instead: chose `escalated` (the end that hands the incident on), with `escalationReason`, and listed it in RESULT.md.
- FRICTION: what a failed agent leads to when the source is silent. Rule 5 says "wherever the source, or common sense, says". For Postmortem (after the service is back), neither `resolved` nor `escalated` fits. Did instead: left it as the engine end `failed` and listed it in RESULT.md. Diagnose `failed` → `escalated`.
- FRICTION: an acknowledgement has no fitting ask kind. An `approval` brings a meaningless "reject"; `questions` needs a schema with at least one field. Did instead: used `approval` and mapped reject to `declined`, like a declined form.
- FRICTION: patterns.md says to test a bounded loop with no person "with a path that enters the loop a second time", which is unclear (a second round of the same loop, or a re-entry after the counter is reset?). Did instead: `diagnose-wrong-once` goes wrong once, then is rediagnosed by the engineer and goes wrong once more, which exercises the reset of `diagTries`.
- FRICTION (minor): a stand-in "table keyed by input" made it easy to collide with another path. The Postmortem key /payment/ also matched the SEV1 alert of another path (logs/03). Did instead: narrowed the key to "payment provider".

## Totals

- validate attempts: 4 explicit (01, 02, 04, 07), plus 5 more inside check.sh
- check.sh attempts: 5 (3 scripted: 03, 05, 09; 2 real agent: 06, 08)
- Wall time: 10:10:29 → 10:19:51 (9 min)
