# RESULT: s2-incident-runbook → process `Incident`

## Scripted run (`logs/check/summary.txt`)

```
PASS       diagnose-check-failed (checkFailed)
PASS       diagnose-failed (failed)
PASS       diagnose-wrong-once (falseAlarm)
PASS       escalated-decide-declined (escalated)
PASS       escalated-no-ack (escalated)
PASS       false-alarm (falseAlarm)
PASS       rediagnose-limit (falseAlarm)
PASS       rediagnose-unclear (resolved)
PASS       sev1-commander-rejects (resolved)
PASS       sev1-commander-resolved (resolved)
PASS       sev2-backup-resolved (resolved)
PASS       sev3-no-postmortem (resolved)
```

12/12 PASS, no AMBIGUOUS.

## Real agent (`logs/check/summary-claude-real-sev1-rediagnose.txt`)

```
PASS       real-sev1-rediagnose (resolved)
  agent    agent.Diagnose.1.json: claude
  agent    agent.Diagnose.2.json: claude
  agent    agent.Postmortem.1.json: claude
```

Path `real-sev1-rediagnose`: a site-wide checkout outage alert; the engineer rediagnoses once with a cause
the alert does not suggest ("payments-gateway's TLS certificate expired at 09:00"), then mitigates; the
incident commander confirms; the postmortem is drafted. End: `resolved`, as expected.

- Diagnose #1 (real agent): blamed an outage of payments-gateway or the network path to it, `Severity: SEV1`.
- Diagnose #2 after the rediagnose reason: "payments-gateway's TLS certificate expired at 09:00. The network is
  healthy, as the acknowledging engineer confirmed." Sections and severity line as the prompt fixes; it added a
  remediation paragraph under `## Probable cause` (allowed).
- Postmortem: `# Postmortem …`, a `Severity: SEV1` line, `## Alert`, `## Diagnosis`, `## Mitigation`, and
  `## Follow-up actions` taken from the diagnosis. Every fact traceable to the three sources.
- The agent took no check loop (its first diagnosis passed the check): the `incomplete` / `checkFailed` loop is
  tested by the stand-in only (`diagnose-wrong-once`, `diagnose-check-failed`).
- The severity branch SEV2/SEV3 (engineer confirms) and the SEV3 no-postmortem branch run with the stand-in only.

## Attempts

- validate: 2 runs (1: only P1 as step 2 expects; 2: `valid: Incident`), plus the validate inside each check.sh.
- check.sh: 3 runs (scripted 11/12 then 12/12; real agent 1/1).

## Outside resources and fakes

- The monitoring alert: start parameter `alert` (its text). No fixture: the text is the whole resource; the
  stand-in keys on phrases of it (`checkout-api … 5xx`, `search … latency`, `disk usage`, `queue backlog`,
  `cache flapping`; empty → fails).
- The 15-minute acknowledgement window: parameter `ackWindowMs` (default 900000), 1000 ms in timer paths.
- People as roles: `onCall`, `backup`, `incidentCommander`; the engineering manager is out of run (end
  `escalated`, `escalation.md` written for them).

## Ambiguities and decisions

- **"The engineer who acknowledged"**: forms address roles only, so `Decide`, `RecordMitigation` and
  `EngineerConfirm` address `onCall` and `backup`, the message naming `responder` (the ack form's `answeredBy`;
  in CLI runs it is `user`).
- **Acknowledgement form**: an `approval`; its reject is read as a decline. A declined page counts as not
  acknowledged: on-call → backup; backup → escalated.
- **"rediagnose … at most twice"**: two rediagnoses, three diagnoses in all. A third rediagnose re-asks the form
  with "No rediagnoses left" (`limitReached`), pinned by `rediagnose-limit` (Decide 4 visits).
- **Rediagnose without a reason** ("they say why"): asked again (`unclear`), path `rediagnose-unclear`.
- **The service not back** (source silent): a commander's or engineer's reject sends the work back to
  `RecordMitigation` with the comment as reason (person-driven, unbounded). Paths `sev1-commander-rejects`,
  `sev3-no-postmortem` (the latter resubmits the same mitigation unchanged).
- **Declines after acknowledgement** (`Decide`, `RecordMitigation`, `CommanderConfirm`, `EngineerConfirm`) go to
  `escalated` (the non-success end that hands the work on), with `escalationReason` in `escalation.md`. One path
  (`escalated-decide-declined`); the declines of `RecordMitigation`, `CommanderConfirm`, `EngineerConfirm` and
  `PageBackup` go the same way and are not run separately. `PageOnCall`'s decline (to `PageBackup`) runs in
  `sev3-no-postmortem`.
- **Diagnosis check**: two headings and a severity line, a format the prompt fixes; a miss sends it back,
  bounded at three attempts, then the root ends on `checkFailed` (the source names no end for it).
- **Postmortem**: the trigger checks only that `postmortem.md` is written; its three sections are asked by the
  prompt (nothing later reads them). A failed or timed-out Postmortem agent goes to `Resolved` with
  `postmortemStatus: "missing"` (the service is back; common sense). Untested: no honest input makes it fail.
- **Diagnose `failed`**: an empty alert (`diagnose-failed`) → root ends `failed`. `timedOut` of Diagnose and
  Postmortem (leaf timeout 10m) untested.
- **Severity definitions**: the source gives none; the prompt says only SEV1 most severe, SEV3 least.
