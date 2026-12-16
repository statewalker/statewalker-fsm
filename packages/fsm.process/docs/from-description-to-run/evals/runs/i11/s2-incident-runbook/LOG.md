# LOG: eval i11 s2-incident-runbook

- 12:09:01 start. `pnpm install` at repo root. Result: done in 4.9s (two bin-link warnings for unbuilt apps).
- 12:09:30 read SKILL.md, reference/chart.md, code.md, patterns.md, testing.md, example/, scripts/check.sh. Result: read.
- 12:10:30 read source.md (`cat .../s2-incident-runbook/source.md`). Result: 5 steps, 3 ends.
- 12:11:10 read examples/processes/Summarize (agent + send-back) for shapes. Result: read.
- 12:11:10 created work folder, `.gitignore` (.home/), logs/. Result: ok.
- 12:11:30 wrote MAPPING.md (step 1: stages, engine rows, done-when, ends, loops, people, resources, goals). Result: 22 stage rows, 6 loops, 3 source ends + engine ends.
- 12:12:20 wrote processes/Incident/process.json + process.fsm.json (step 2) with a python generator. Result: written.
- 12:12:24 validate #1: `node packages/fsm.process/scripts/cli.mjs validate processes` → logs/01-validate.txt. Result: only P1 (13 leaves without trigger), as step 2 requires.
- FRICTION: SKILL.md says "a Diagnose that fails its bounded check sends checkFailed ... routed to the root's `failed`" (patterns.md) but not how: a transition to "" ends the root on `checkFailed`, not `failed`. I let the root end on `checkFailed` (expect "checkFailed") rather than add a leaf that re-emits `failed`.
- FRICTION: source gives no meaning for SEV1..SEV3 nor what happens when the diagnosis agent fails; patterns.md says an engine failed at the root may end the run on an event the source does not name, so Diagnose failed/timedOut end the root. Recorded in RESULT.md.
- 12:13:15 step 3: Goals section written in MAPPING.md (every root/composite fact has a child). Result: done.
- 12:15:09 step 4: wrote triggers/incident.ts, handlers/main/incident.ts, prompts/Diagnose.md, prompts/Postmortem.md, scripted/incident.ts; validate #2 (logs/02-validate.txt) and #3 (logs/03-validate.txt): `valid: Incident`, no warnings.
- FRICTION: validate printed `valid` before prompts existed (step 4 says it does not check prompts); a leaf with no handler and no prompt is silently a pass-through, so an agent state without its prompt would not be flagged.
- 12:15:09 step 5: wrote 13 scripted paths + paths/real-sev2-rediagnose.json. Result: written.
- 12:15:52 check.sh #1: `CHECK_LIMIT=90 check.sh <work>` → logs/04-check.txt. Result: 12 PASS, 1 FAIL (escalated-pages-declined: my path expected wording the handler does not write; path file fixed, not the code). No AMBIGUOUS.
- 12:16:43 check.sh #2: full run → logs/05-check.txt. Result: 13/13 PASS, no AMBIGUOUS.
- 12:17:00 review of paths: rediagnose-bound's form check 'say why the diagnosis is wrong' also matched the base message (would pass without the note): changed to the note's own text. The 'unchanged after rediagnose' check had no path: added stand-in case billing-api (unchangedOnce) and paths/rediagnose-unchanged-once.json.
- FRICTION: step 5 asks for a path per check "only a later visit can fail" but the forms check gives no warning when the text also appears in the base message; caught only by reading the log.
- 12:17:47 check.sh #3 → logs/06-check.txt. Result: 13/14 PASS; rediagnose-bound FAIL: `forms` does not take a `!` (absent) text, unlike `files`. Dropped that check.
- FRICTION: testing.md documents `!` negation for `files` only; I assumed `forms` had it too. A form check cannot assert a note is cleared.
- 12:18:38 check.sh #4 → logs/07-check.txt. Result: 14/14 PASS, no AMBIGUOUS.
- 12:18:41 step 5b: `CHECK_LIMIT=1500 check.sh <work> claude real-sev2-rediagnose` (real Claude CLI on Diagnose x2 + Postmortem).
- 12:19:17 real-agent run → logs/08-real.txt, logs/check/summary-claude.txt. Result: PASS real-sev2-rediagnose (resolved), all 3 agent jobs by claude, none missed.
- 12:19:40 read the real agent's job files and diagnosis.md / postmortem.md: first diagnosis blamed deploy v412; after the rediagnose reason it read the old file and moved to payment-gateway eu-west; postmortem has the three sections + Follow-ups. Result: outcomes met.
- FRICTION: testing.md points to `outcome.call.outputs` in the job file for the real agent's reason; for file-only agents there is none: the text is in `outcome.call.events[].text` / `outcome.files[]`. Also the job path is relative and `require` needs an absolute one.
- FRICTION: SKILL.md rule 3 says an agent that writes files has `Read` and `Write`; the step-4 checklist does not say whether a prompt must tell the agent to Read before rewriting; I said so in Diagnose.md and the real agent did Read first.
- FRICTION: check.sh summary lines give no count; the "number of validate runs" for RESULT.md has to be counted by hand, and validate inside check.sh is not logged per run (logs/check/validate.txt is overwritten).
- 12:20:01 wrote RESULT.md (step 6). Result: done.

## Totals

- validate attempts: 3 by hand + 5 inside check.sh = 8 (first `valid:` at the first code attempt).
- check.sh (or run) attempts: 5 (4 scripted full runs, 1 real-agent run); 2 failed, both on my own path files, not the code.
- wall time: 12:09:01 → 12:20:01 (about 11 minutes).
