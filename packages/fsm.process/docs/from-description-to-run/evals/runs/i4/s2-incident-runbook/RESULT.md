# RESULT — Incident runbook (eval i4, s2-incident-runbook)

Library: `processes/Incident` (one process; composites `Paging` and `Mitigate`). Mapping: `MAPPING.md`.

## check.sh, all paths, scripted stand-ins (logs/06-check.txt)

```
validate: ok; build: ok
PASS       commander-rejects (resolved)
PASS       decline-backup (escalated)
PASS       decline-commander (escalated)
PASS       decline-confirm (escalated)
PASS       decline-decide (escalated)
PASS       decline-primary (falseAlarm)
PASS       decline-record (escalated)
PASS       diagnose-failed (escalated)
PASS       engineer-rejects (resolved)
PASS       escalated-no-ack (escalated)
PASS       false-alarm (falseAlarm)
PASS       postmortem-failed (resolved)
PASS       rediagnose-limit (falseAlarm)
PASS       rediagnose-no-reason (falseAlarm)
PASS       rediagnose-once (resolved)
PASS       resolved-sev1 (resolved)
PASS       resolved-sev2-backup (resolved)
PASS       resolved-sev3 (resolved)
```

18/18 PASS, no AMBIGUOUS. (`logs/check/summary.txt` was overwritten by the later one-path real-agent run; the full-run output is `logs/06-check.txt`.)

## Real agent (step 5b): `check.sh . claude rediagnose-once`

Path: SEV2 alert "search-service latency degraded: p99 at 4s"; primary acknowledges; the engineer sends the diagnosis back ("No deploy happened today; check config."), then mitigates; engineer confirms; postmortem.

- Run 1 (`logs/05-…`): ended `resolved` on the same route and visits as the stand-in (Diagnose ×2, Decide ×2), `diagnosedRound: 1`, `severity: SEV2`. It FAILED only my `files` check, which had copied the stand-in's wording ("Second look (round 1)"). Fixed the path to check the prompt's fixed format instead.
- Run 2 (`logs/07-…`): PASS (resolved).
- Files (copied to `real-agent/first-run/`, `real-agent/second-run/`):
  - `diagnosis.md` has the three required sections, severity SEV2, and the rediagnosis moved the cause from "a deploy" to "a configuration change", citing the engineer's reason — meets Diagnose's outcome.
  - `postmortem.md` has every required section, uses only the inputs (says times and people are not recorded rather than inventing them), the mitigation as given, four follow-ups — meets Postmortem's outcome. It adds a `# Postmortem: …` title (not asked, harmless).
  - `resolution.md` (code) records SEV2, Ana (on-call), confirmed by engineer, postmortem present.
- The real agent did not go another way than the stand-in on this path.

## Effort

- validate runs: 2 direct (`logs/01`, `logs/02`) + 1 inside every check.sh call (5) = 7; the first was the expected P1-only state of step 2.
- check.sh runs: 5 (3 scripted all-paths, 2 real-agent one-path).
- Wall time: 23:27:02 → 23:34:24 (about 7.5 minutes).

## Outside resources and their fakes

| Resource | In the process | Fake |
| --- | --- | --- |
| Monitoring alert | start parameter `alert` (text) | the alert text in each path's `params` |
| Pager (on-call, backup) | forms `ack` / `backupAck` to roles `on-call` / `backup-on-call`, with a window from `ackWindowMs` (fallback 15 min in code) | answers in path files; `ackWindowMs: 1000` on expiry paths |
| Engineering manager (escalation) | output file `escalation.md` written by `Escalate` | — (the file is the result) |
| Incident commander | approval form `commander` to role `incident-commander` | answers in path files |

No `fixtures/` folder was needed.

## Where the source was ambiguous, and what I decided

1. **Declined forms** (the source names no cancel and only three ends): a declined primary page = not acknowledged → page the backup; a declined backup page → escalated; a declined decision, mitigation record or confirmation → escalated (the manager takes over).
2. **"rediagnose … at most twice"**: two rediagnoses allowed; a third is answered `unusable` and Decide is asked again (the form cannot drop the option); a rediagnose without a reason ("they say why") is also `unusable`.
3. **Confirmation that the service is NOT back**: not in the source. A rejecting commander/engineer sends the work back to `Record` with the reason; notes accumulate across rounds (`mitigation`, one line per round).
4. **Diagnosis fails** (unreadable alert, agent failure or 20-minute timeout): escalated — no diagnosis means the engineer has nothing to decide on. The `timedOut` route is not tested (the chart timeout is fixed at 20m).
5. **Postmortem fails** (mitigation notes describe no action): the incident still ends `resolved` (the service is confirmed back) and `resolution.md` says the postmortem is MISSING and must be written by hand.
6. **Who decides**: "the engineer who acknowledged" — the forms are addressed to roles only, so the message names the person (`responder.name`).
7. **Severity is not re-asked after mitigation**: the diagnosed severity routes both the confirmation and the postmortem.
