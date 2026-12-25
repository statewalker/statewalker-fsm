# LOG — eval i14 s2-incident-runbook

- 07:59:51 start; `pnpm install` at repo root → done in 16.5s (2 bin WARNs for the vscode app, harmless).
- 08:00:10 read SKILL.md, reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh, example/ (Talk), examples/processes/Summarize → read.
- 08:00:20 read source.md (only file under evals/scenarios read) → 5 steps, 3 ends.
- 08:01:00 created work folder, `.gitignore` (`.home/`), `logs/`, `paths/`, `processes/Incident/` → ok.
- 08:02:30 wrote MAPPING.md (stages, moved sentences, required contents, done-when, otherwise, ends, loops, people, Cast, outside resources, Goals) → ok.
- 08:03:37 wrote processes/Incident/process.json + process.fsm.json; `node packages/fsm.process/scripts/cli.mjs validate processes` → 14×P1 + 2×A3 (logs/01-validate.txt).
- FRICTION: SKILL.md step 2 says "Done when validate reports only P1 errors (no trigger yet)", but validate also reports A3 (agent block without prompt) at that point. Treated A3 as expected too (prompts are step 4).
- 08:04:00 step 3 (goals): Goals section drafted with the mapping; re-read descriptions/outcomes/events — no change.
- 08:04:20 wrote triggers/incident.ts, handlers/main/incident.ts; moved the `confirm` helper above the first export (code.md: a helper's strings count as the export above it).
- 08:04:47 wrote prompts/Diagnose.md, prompts/Postmortem.md, scripted/incident.ts; `cli.mjs validate processes` → `valid: Incident`, no warnings (logs/02-validate.txt).
- 08:05:29 wrote 10 path files; `CHECK_LIMIT=90 check.sh .` → 10/10 PASS, no AMBIGUOUS (logs/03-check.txt, logs/check/).
- 08:06:00 added the real alert to the stand-in table; wrote paths/real-sev1-rediagnose.json.
- 08:06:22 `check.sh . scripted real-sev1-rediagnose` → PASS (logs/04-check-real-scripted.txt).
- 08:06:40 `check.sh . claude real-sev1-rediagnose` started in the background (logs/05-check-real-claude.txt).
- FRICTION: code.md says "a helper's strings are checked as the export above it, or not at all". It is not clear whether a helper placed above every export is checked against nothing (no P2) or counts somewhere. My `confirm` helper sat between two exports and would have made ByConfirmer's events wrong. I moved it to the top of the file and returned the event names again in each export (`CommanderConfirm`, `EngineerConfirm`) so that P2 sees them.
- FRICTION: testing.md asks for a path that repeats a whole person-driven round exactly (the same rediagnose reason twice). code.md asks the trigger to treat an unchanged file after a revision request as no revision. With a deterministic stand-in, the same reason gives the same diagnosis, so the check would send it back until `checkFailed`. I made the stand-in write an `Attempt: n` line read from its previous output, so each revision differs. The skill does not mention this interaction.
- FRICTION: the source says nothing about a commander (or engineer) who will not confirm that the service is back. I chose `notBack` → back to `RecordMitigation` with the reason shown on the form, as an unbounded loop driven by a person. I recorded this in MAPPING.md and RESULT.md.
- FRICTION: patterns.md "Declines" sends a decline after acknowledgement (decision, mitigation, confirmation) to the non-success end that hands the work on, `escalated`. The source escalates only on no acknowledgement, so reusing `escalated` stretches its meaning. I followed the pattern and set `escalationReason` to say which form was declined.
- 08:06:34–08:07:03 real run: `check.sh . claude real-sev1-rediagnose` → PASS (resolved); Diagnose×2 and Postmortem×1 on the real CLI (logs/05-check-real-claude.txt).
- 08:10:00 read the real agent's diagnosis.md (both visits) and postmortem.md against the outcomes → all facts present; it followed the rediagnose reason.
- 08:11:18 full scripted rerun after the stand-in table change: `check.sh .` → 10/10 PASS, no AMBIGUOUS (logs/06-check.txt).
- 08:12:17 wrote RESULT.md.
- FRICTION: testing.md "Declines: one per place declines lead to". Four forms' declines lead to `escalated`. Only one path covers them, as the rule allows, and the rest are listed in RESULT.md. Engine-level `failed` on Postmortem has no honest input that triggers it, so it is untested and listed.

## Totals

- validate attempts: 2 direct (01 with the expected P1/A3, 02 valid), plus 4 inside check.sh.
- check.sh attempts: 4 (03 scripted all 10/10 PASS; 04 real path with stand-ins PASS; 05 real path with claude PASS; 06 scripted rerun 10/10 PASS).
- paths: 10/10 scripted PASS, 1/1 real PASS.
- wall time: 07:59:51 → 08:12:30, about 13 minutes.
