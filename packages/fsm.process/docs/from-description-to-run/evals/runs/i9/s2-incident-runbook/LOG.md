# LOG: eval i9, s2-incident-runbook

Format: time | what | command | result

- 10:52:02 | Start; install dependencies | `pnpm install` | done in 3.9s (two bin-link warnings for apps, harmless)
- 10:52:10 | Read SKILL.md and the source | `cat SKILL.md source.md` | source: 5 steps, 3 ends (resolved, false alarm, escalated)
- 10:52:30 | Read reference/chart.md, patterns.md, code.md, testing.md, check.sh | `cat reference/*.md scripts/check.sh` | read
- 10:53:30 | Read the Summarize example (agent + send-back) | `cat examples/processes/Summarize/*` | layout of prompts/ and scripted/ understood
- 10:54:09 | Create work folder, .gitignore (.home/) | `mkdir -p $W/{logs,processes,paths}` | ok
- 10:54:47 | Step 1: wrote MAPPING.md (26 rows, ends, loops, people, resources, goals) | `Write MAPPING.md` | done
- 10:54:47 | FRICTION: SKILL.md step 3 (Goals) comes after step 2 but I wrote Goals together with the mapping since they share the analysis; no harm, noted.
- 10:55:55 | Step 2: wrote process.json + process.fsm.json; validate #1 (logs/01-validate.txt) | `node cli.mjs validate processes` | 14 P1 errors only (no triggers yet): step 2 done
- 10:55:55 | Step 3: Goals section already in MAPPING.md; checked every composite fact has a child and every child serves a fact | `(review)` | ok
- 10:57:10 | Step 4: wrote triggers, handlers, prompts (Diagnose, Postmortem), scripted stand-ins; validate #2 (logs/02-validate.txt) | `node cli.mjs validate processes` | valid: Incident, no warnings
- 10:57:10 | Simplified the Diagnose stand-in's revision keeping; validate #3 (logs/03-validate.txt) | `node cli.mjs validate processes` | valid: Incident
- 10:58:07 | Step 5: wrote 15 path files | `Write paths/*.json` | 15 paths
- 10:58:48 | check.sh #1 on all paths (logs/04-check.txt) | `CHECK_LIMIT=90 check.sh <work>` | 15/15 PASS, no AMBIGUOUS
- 10:58:59 | Step 5b: wrote paths/real-sev1-rediagnose.json (SEV1 alert, one rediagnosis, postmortem) | `Write` | ok
- 10:59:20 | FRICTION: Rule 1 says "a file rewritten with the same text counts as not written" but does not say whether a *variable* set again to the same value (severity SEV3 on a rediagnosis) counts as written. Did: declared an optional `summary` variable on Diagnose and made the stand-in change its file on each attempt (an attempt counter for the always-wrong case), so no visit can write "nothing".
- 10:59:20 | FRICTION: The skill says a no-person loop on an agent's output is bounded and "a check on a step with an outside effect fails at once", but is silent on a check of an agent with *no* outside effect that the source never loops (the postmortem). Did: Postmortem's check fails at once (`failed`), so one failing path (postmortem-failed) instead of a wrong-once + bound pair.
- 10:59:20 | FRICTION: Where a failed Postmortem goes is not in the source, and SKILL rule 5 only says "where the source, or common sense, says". Did: routed Postmortem failed/timedOut to the root's end (run ends failed/timedOut): the service is back but the postmortem the source requires is missing; escalating would misstate the incident. Recorded in RESULT.md.
- 10:59:20 | FRICTION: When an agent state fails (stand-in throws), the next state gets no reason (code.md: previousReason is absent after an agent fails), so Escalate cannot say *why* from data. Did: Escalate falls back to "The assistant could not diagnose the alert" when no escalationReason was assigned (only the agent-failure routes leave it unset).
- 10:59:20 | FRICTION: testing.md's real-agent section does not say what to do when a branch depends on the real agent's judgment (severity picks CommanderConfirm vs EngineerConfirm and Postmortem vs none) while the answers list cannot branch. Did: gave the real path an alert that is unambiguously SEV1 (checkout 100% failing, customers cannot pay) and answered only serviceBack.
- 10:59:20 | FRICTION: An approval form's "reject" for a page (acknowledgement) has no clear meaning; chart.md says approval doubles as acknowledgement with reject read as decline. Did: Page/PageBackup treat reject and a declined form both as `declined` (not acknowledged), routed like an expiry.
- 11:03:30 | check.sh #2: real agent (claude) on real-sev1-rediagnose (logs/05-run-real.txt), started ~10:59:05, ended 10:59:43 | `check.sh <work> claude real-sev1-rediagnose` | PASS (resolved); 3 agent visits (Diagnose x2, Postmortem); about 40 s
- 11:03:30 | Read the real agent's diagnosis.md, postmortem.md and job outputs | `cat .home/real-*/.../data/*.md` | diagnosis revised to the engineer's reason (expired DB credentials), SEV1 both times; postmortem has all 4 sections + Severity: SEV1
- 11:03:54 | Step 6: wrote RESULT.md | `Write RESULT.md` | done
- 11:04:05 | FRICTION: SKILL.md step 5 asks for "one per agent check that the stand-in gets wrong once", but the only honest input to key that on is the alert text. Did: alert ids ALERT-4711/4712/4713 in the alert key the stand-in's wrong answers. A real agent would never read anything into them, so the send-back paths test the trigger, not a real misjudgment (listed in RESULT.md).
- 11:04:05 | FRICTION: The task wants every check.sh output saved in logs/<nn>-<what>.txt, and check.sh also writes logs/check/. Both kept: logs/04-check.txt (full scripted run), logs/05-run-real.txt (real run), logs/check/* (check.sh's own).
- 11:04:05 | Commit and push the work folder | `git add <work>; git commit; git push` | (below)

## Totals

- validate attempts: 3 by hand (01, 02, 03), plus 2 inside check.sh. The first was the expected P1-only state after the chart; the second and third were valid with no warnings.
- check.sh attempts: 2 (1 scripted, all paths: 15/15 PASS on the first try; 1 real agent: 1/1 PASS).
- Wall time: 10:52:02 → 11:04:05, about 12 minutes.
