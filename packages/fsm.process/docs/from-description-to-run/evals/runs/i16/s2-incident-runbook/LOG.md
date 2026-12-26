# LOG — eval i16 s2-incident-runbook

Start: 00:26:22

- 00:26:22 Ran `pnpm install` at repo root → Done in 12.4s (two bin-link WARNs for the vscode app, harmless).
- 00:26:30 Read SKILL.md → branches: people, agents, waits (15 min ack windows); outside? (monitoring alert) → read outside.md too.
- 00:26:50 Read reference/chart.md, code.md, testing.md, people.md, agents.md, waits.md, outside.md, shapes.md → ok.
- 00:27:30 Read example/ (MAPPING.md, Talk, Notes, Programme, paths, check.sh) → ok.
- 00:27:10 Read source.md → 5 steps, 3 ends (resolved, false alarm, escalated).
- 00:28:07 Created work folder, `.gitignore` (`.home/`), LOG.md.
- FRICTION: the Branches list has no line for "the source names who is addressed later by what an earlier answer said" (the engineer *who acknowledged* decides); people.md covers it only in one sentence ("addresses every role that person may hold … answeredBy"). Did: Decide/Mitigate addressed to roles `onCall` and `backup`, `responder` + `answeredBy` assigned by the ack triggers and named in the form messages.
- FRICTION: "monitoring raises an alert" — not clear whether the alert is an outside resource needing a fake (outside.md) or just a start parameter. Did: a start parameter `alert` (text), no fixture; recorded in MAPPING/RESULT.
- 00:29:19 Wrote processes/Incident/process.json + process.fsm.json (step 2: chart before mapping file, mapping held in head; MAPPING.md written next). `node packages/fsm.process/scripts/cli.mjs validate processes` → only P1 + A3, as step 2 expects (logs/01-validate.txt). Validate #1.
- 00:30:27 Wrote MAPPING.md (steps 1+3: stages, moved/left out, otherwise/ends/loops, Cast, Goals), triggers/incident.ts, handlers/main/incident.ts, prompts/Diagnose.md, prompts/Postmortem.md.
- 00:30:53 Wrote scripted/incident.ts + incident.json (stand-ins keyed by alert text). `validate processes` → `valid: Incident`, no warnings (logs/02-validate.txt). Validate #2.
- FRICTION: the skill orders "Map → Chart → Goals → Code" but MAPPING.md's Cast/Goals need every event name, which only exists once the chart is drawn; I drafted the chart first and wrote MAPPING.md after it in one go.
- 00:32:30 Wrote 8 paths: sev1-commander-rejects, sev3-backup, sev2-rediagnose, false-alarm, nobody-acks, declines, diagnosis-bound, postmortem-bound.
- 00:31:32 `check.sh .` → 6 PASS, 2 FAIL: false-alarm (`"!decide"` key: I put the `!` on the key, testing.md says it goes on the text — my error), sev1-commander-rejects (case mismatch in my files check: "Purged" vs "purged"). logs/03-check.txt. Check #1.
- 00:32:02 `check.sh .` → 8/8 PASS, no AMBIGUOUS, no "MAPPING.md lacks" (logs/04-check.txt, logs/check/summary.txt). Check #2.
- 00:32:44 Added alert row for real path; wrote paths/real-sev1.json; dry run `check.sh . scripted real-sev1` → PASS (logs/05-check-dry-real-sev1.txt). Check #3.
- 00:32:50 `check.sh . claude real-sev1` (background) → PASS real-sev1 (resolved), Diagnose ×2 and Postmortem ×1 run by claude (logs/06-check-claude-real-sev1.txt, logs/check/summary-claude-real-sev1.txt). Check #4. Ended 00:34:02.
- 00:34:10 Read real agent's diagnosis.md and postmortem.md against the outcomes → both meet them; rediagnose reason followed (cdn-edge listed).
- 00:34:30 Wrote RESULT.md.
- FRICTION: testing.md says the `!` "goes on the text, never the key", but for a form that opens several times there is no shown way to say "the *first* opening lacks X" except `decide#1`; I first wrote `"!decide"` (cost one check run). The example has no such case.
- FRICTION: the skill is silent on what to do when a person *rejects* a result whose rejection the source never mentions (commander says the service is not back; engineer's `serviceBack: false`). Did: loop back to Mitigate with the reason (agents.md "A person's feedback driving a revision" is the nearest pattern), listed in RESULT.md.
- FRICTION: people.md's decline rule ("with several non-success ends, to the one handing the work on (escalated)") fit well, but "a responder declining did not act" vs. an *acknowledgement* that is an approval form (reject = decline) needed both rules at once to decide that a declined page pages the backup; the skill does not join them for acknowledgements with a window.
- FRICTION: no single place says whether `check.sh`'s own validate counts as a "validate attempt"; I count standalone validates and check.sh runs separately.

## Totals

- validate attempts (standalone): 2 (plus one inside each check.sh run)
- check.sh attempts: 4 (scripted full ×2, scripted dry real-sev1 ×1, claude real-sev1 ×1)
- paths: 8/8 scripted PASS; real-sev1 PASS with claude
- wall time: 00:26:22 → 00:34:45, about 9 minutes
