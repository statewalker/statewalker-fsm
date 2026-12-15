# RESULT — Incident runbook → process `Incident`

Library: `processes/Incident` (one root process, no children). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       commander-reject (resolved)
PASS       escalated-backup-declines (escalated)
PASS       escalated-commander-declined (escalated)
PASS       escalated-decision-declined (escalated)
PASS       escalated-diagnosis-failed (escalated)
PASS       escalated-mitigation-declined (escalated)
PASS       escalated-no-ack (escalated)
PASS       false-alarm (falseAlarm)
PASS       postmortem-failed (resolved)
PASS       rediagnose-limit (falseAlarm)
PASS       rediagnose-no-reason (resolved)
PASS       resolved-sev1 (resolved)
PASS       resolved-sev2-backup-after-decline (resolved)
PASS       resolved-sev3-backup-after-timeout (resolved)
```

14/14 PASS, no AMBIGUOUS, no VACUOUS.

## Real agent (step 5b) — `logs/check/summary-claude.txt`

```
PASS       real-rediagnose (resolved)
```

Path `paths/real-rediagnose.json`: a SEV2-looking alert ("Payments service error rate above 5% for some users in eu-west"); the engineer sends the diagnosis back with a real reason ("SEV1, not partial: every payment in every region fails …; the checkout service is also affected"). Route: `PagePrimary -acknowledged-> Diagnose -diagnosed-> Decide -rediagnose-> Diagnose -diagnosed-> Decide -mitigate-> Mitigate -recorded-> Confirmation -sev1-> Commander -approve-> Restored -> PostmortemCheck -needed-> Postmortem -drafted-> Resolve -resolved->`.

What the files showed (read against the outcomes):
- `diagnosis.md` (round 1): the exact shape the prompt fixes; `Severity: SEV1`; probable cause revised along the engineer's reason (global failure, shared change or provider); affected services `payments`, `checkout`. `severity` = `SEV1`, `diagnosedRound` = 1. Outcome met.
- `postmortem.md`: every required section (Summary, Timeline, Root cause, Impact with severity and services, Mitigation, Follow-ups); uses the alert, the diagnosis and the mitigation notes only; unknowns marked TBD as the prompt asks. Outcome met.
- `resolution.md`: SEV1, confirmed by commander, postmortem present.
- Where it went another way than the stand-in: nowhere on this path. The real agent also noted the mismatch between the alert ("some users in eu-west") and the engineer's reason ("every region") and left the true scope as TBD; the stand-in only copies the reason.

## Number of runs

- `validate`: 3 direct runs (1: only P1 as expected after the chart; 2: valid; 3: valid after the reason fix), plus one inside each check.sh.
- `check.sh`: 3 (2 scripted: 7/14 then 14/14; 1 with the real agent: 1/1).

## Outside resources and their fakes

| Resource | In the process | Fake |
| --- | --- | --- |
| Monitoring alert | start parameter `alert` (text) | the text in each path file's `params` |
| Pager (on-call, backup) | forms `ack`, `backupAck`, addressed to roles `on-call`, `backup`; window = `ackWindowMs` (15 min fallback in code) | answers in path files; `ackWindowMs: 1000` for timeouts |
| Incident commander | approval form `restored`, role `incident-commander` | answers in path files |
| Escalation to the engineering manager | output file `escalation.md` (To, Reason, Alert) + variable `escalation` | none needed: checked with `files` |

No `fixtures/` folder: nothing outside the run is read or written.

## Untested routes

- `Diagnose` `timedOut` → `Escalate` (leaf timeout 15m, agent timeout 10m): no path, per testing.md.

## Where the source was ambiguous, and what I decided

1. **Declined forms.** The source names every end (resolved, false alarm, escalated), so each decline goes to the branch for a person who does not act: `ack` declined = not acknowledged → page the backup; `backupAck`, `decision`, `mitigation`, commander's `restored` declined → escalated.
2. **The engineer's own confirmation (SEV2/SEV3).** No separate step: submitting the mitigation form is the engineer's confirmation that the service is back (the form's message says so).
3. **Commander does not confirm (says the service is not back).** Source silent; sent back to `Mitigate` with the commander's comment, form pre-filled (person-driven loop, unbounded).
4. **"rediagnose … at most twice".** Read as two rediagnoses (three diagnoses in total). A third rediagnose request re-opens the decision form with "No rediagnosis rounds left"; the decision form keeps its three options.
5. **"they say why".** A rediagnose without a reason re-opens the form ("Say why the diagnosis is wrong"), it does not use a round.
6. **Assistant cannot diagnose** (no readable alert text, failure, timeout): source silent; escalated to the engineering manager (no diagnosis → nobody can decide).
7. **Postmortem cannot be drafted** (mitigation notes say nothing: "n/a"): source silent; the incident still ends resolved (the service is back), and `resolution.md` says the postmortem is missing.
8. **Severity** is decided by the assistant only (the source gives the engineer no way to change it except through rediagnose); the engineer's rediagnosis reason can change it.
9. **"escalated to the engineering manager"**: an outside action with no system named; written as `escalation.md` for a person or a pager integration to send.
