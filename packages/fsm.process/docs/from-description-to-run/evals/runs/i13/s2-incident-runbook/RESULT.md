# RESULT — s2-incident-runbook (eval i13)

Library: `processes/Incident/` (one process). Mapping: `MAPPING.md`.

## check.sh (scripted), `logs/check/summary.txt`

```
PASS       checks-wrong-once (resolved)
PASS       diagnose-check-failed (checkFailed)
PASS       diagnose-failed (failed)
PASS       escalated-decide-declined (escalated)
PASS       escalated-no-ack (escalated)
PASS       escalated-pages-declined (escalated)
PASS       false-alarm (falseAlarm)
PASS       postmortem-bound (resolved)
PASS       rediagnose-bound (falseAlarm)
PASS       rediagnose-unclear (falseAlarm)
PASS       sev1-backup-commander (resolved)
PASS       sev2-resolved (resolved)
PASS       sev3-no-postmortem (resolved)
```

No `AMBIGUOUS` line. 13/13 PASS.

## Real agent, `logs/check/summary-claude-real-sev1-rediagnose.txt`

```
PASS       real-sev1-rediagnose (resolved)
  agent    agent.Diagnose.1.json: claude
  agent    agent.Diagnose.2.json: claude
  agent    agent.Postmortem.1.json: claude
```

Path `paths/real-sev1-rediagnose.json`: alert "checkout-api: HTTP 5xx rate 92% for 5 minutes", on-call acknowledges, the engineer sends the diagnosis back once ("errors started right after release 4.2 … load is normal"), then mitigates (rollback), the incident commander confirms, postmortem, resolved.

- Diagnose #1: real agent chose `Severity: SEV1` (as the stand-in), cause "not given by the alert", listing candidates as assumptions; services: checkout-api.
- Diagnose #2 (the person's loop): rewrote the cause as "a defect in release 4.2", saying it comes from the engineer's report, not the alert. The loop was driven by the engineer's reason; no check send-back happened (first draft met the format).
- Postmortem: `## Alert`, `## Diagnosis`, `## Mitigation` all present, plus Timeline and Follow-ups marked as assumptions. Content only from the inputs.
- Same route as the stand-in. Branches SEV2/SEV3 and the check send-backs ran with the stand-in only.

## Runs it took

- `validate`: 3 runs by hand (`logs/01..03-validate.txt`), plus one inside each check.sh.
- `check.sh`: 4 runs (2 full scripted, 1 scripted real path, 1 claude real path).

## Outside resources and fakes

- Monitoring alert → start parameter `alert` (text). No fixture: path files pass the text; the stand-ins key on it.
- Pager → the acknowledgement forms `ackOnCall` / `ackBackup` (roles `oncall`, `backup`), with a 15-minute window (`ackWindowMs`, 1000 ms in tests).
- Engineering manager → out of run; `incident.md` names the escalation.
- No repository, no tracker: no `fixtures/`.

## Where the source was ambiguous, and what I decided

1. **Declining or rejecting a page** — treated as "did not acknowledge": on-call → backup, backup → escalated (`escalationReason: "nobody acknowledged"`).
2. **"The engineer who acknowledged"** — forms `decide`, `mitigation`, `engineerConfirm` are addressed to roles `oncall` and `backup`; the message names `responder` (from the acknowledging form's `answeredBy`).
3. **"rediagnose … at most twice"** — 2 rediagnoses, so 3 diagnoses at most; a third rediagnose re-asks the form with "No rediagnoses left" (path `rediagnose-bound`). A rediagnose with no reason re-asks with "Say why the diagnosis is wrong" (path `rediagnose-unclear`).
4. **Service not back** (confirm rejected) — source silent; back to `RecordMitigation` with the comment (unbounded, a person drives it; path `sev1-backup-commander`, the same round 3 times).
5. **Declines of `decide`, `mitigation`, `commanderConfirm`, `engineerConfirm`** — to `escalated` (the non-success end that hands the work on), `escalationReason: "declined"`. Tested: `decide` (path `escalated-decide-declined`). Untested (same end, same variables): `mitigation`, `commanderConfirm`, `engineerConfirm`.
6. **A diagnosis that cannot be made** — `Diagnose` `failed` (path `diagnose-failed`, empty alert), `timedOut` (10 min; untested) and `checkFailed` (third incomplete diagnosis; path `diagnose-check-failed`) end the run on those engine events: none of the source's ends fits.
7. **A postmortem that cannot be made** — the goal (service back) is already met, so `Postmortem` `checkFailed` (path `postmortem-bound`), `failed` and `timedOut` (both untested, same route) go to `resolved` with "Postmortem: not drafted" in `incident.md`.
8. **Closing / escalating** are outside acts → `incident.md` written by code states `CloseFalseAlarm`, `Escalate`, `Resolve`.
9. **Severity source** — the agent's `Severity:` line in `diagnosis.md`, parsed by the Diagnose trigger into `severity`; it picks the confirmer and whether a postmortem is drafted. After a rediagnose, the new severity counts.
10. **Checks** — Diagnose: Probable cause, Affected services, Severity line; Postmortem: Alert, Diagnosis, Mitigation sections. Each tested wrong-once (`checks-wrong-once`) and to its bound (`diagnose-check-failed`, `postmortem-bound`). Not checked: that the cause / services are correct (only the real run's reading above).
