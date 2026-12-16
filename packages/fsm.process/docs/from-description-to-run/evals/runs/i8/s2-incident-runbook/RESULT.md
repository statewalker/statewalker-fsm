# RESULT — Incident runbook (`Incident`)

One process, `processes/Incident/` (no children): `Page` → `PageBackup` → `Diagnose` (agent) → `Decide` → `Mitigation` (`Record`, `Check`, `Commander`, `Restored`) → `NeedPostmortem` → `Postmortem` (agent) → `Resolved`; `Escalate` for every escalation. Ends: `resolved`, `falseAlarm`, `escalated` (the source's three), plus engine `failed` (Postmortem only).

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       decide-unclear (falseAlarm)
PASS       diagnose-failed (escalated)
PASS       diagnose-wrong-once (falseAlarm)
PASS       escalated-declined (escalated)
PASS       escalated-no-ack (escalated)
PASS       false-alarm (falseAlarm)
PASS       postmortem-wrong-once (resolved)
PASS       record-unclear (resolved)
PASS       rediagnose-limit (falseAlarm)
PASS       sev1-commander-reject (resolved)
PASS       sev1-commander-resolved (resolved)
PASS       sev2-backup-resolved (resolved)
PASS       sev2-unconfirmed (resolved)
PASS       sev3-no-postmortem (resolved)
```

14/14 PASS, no AMBIGUOUS.

| Path | What it covers |
| --- | --- |
| sev1-commander-resolved | on-call acks, SEV1, commander confirms, postmortem |
| sev2-backup-resolved | on-call window expires (1 s), backup acks; SEV2 self-confirmed; postmortem; Decide addressed to the backup |
| sev3-no-postmortem | SEV3: no postmortem |
| false-alarm | false alarm end |
| escalated-no-ack | both windows expire → escalated |
| escalated-declined | both pages declined (Page decline → PageBackup; PageBackup decline → Escalate) |
| rediagnose-limit | rediagnose twice with the same reason, third → "No rediagnoses left" |
| decide-unclear | rediagnose with no reason, twice (same answer) |
| sev2-unconfirmed | engineer does not confirm, twice (same answer) |
| record-unclear | empty notes, twice (same answer) |
| sev1-commander-reject | commander rejects twice with the same comment, then approves |
| diagnose-wrong-once | Diagnose check loop (wrong severity scale once), entered a second time after a rediagnose (tries reset) |
| diagnose-failed | unreadable alert → Diagnose `failed` → escalated |
| postmortem-wrong-once | Postmortem check loop (missing Mitigation section once) |

## Real agent — `logs/check/summary-claude.txt`

```
PASS       real-sev1-rediagnose (resolved)
```

Path `paths/real-sev1-rediagnose.json`: SEV1 alert; the engineer rediagnoses once ("The TLS certificate of payments-api expired at 09:58; it is not a deploy or capacity problem"), then mitigates; commander approves; postmortem.
- First run (`logs/06-check-real.txt`) FAILED its file check: the agent wrote the revised diagnosis but the CLI's `Write` refused to overwrite `diagnosis.md` ("File has not been read yet") because `Read` was not in Diagnose's tools; the trigger saw the old, complete file and went on. Fixed by adding `Read`; second run PASS (`logs/08-check-real.txt`).
- Files: `diagnosis.md` revised to the expired certificate, the three sections, SEV1 (as the alert warrants). `postmortem.md` has Alert / Diagnosis / Mitigation / Follow-up, uses only the three sources, marks what they do not give as "unknown", names the commander's confirmation.
- The real agent took no check loop (its outputs were complete first time); the stand-ins' paths test both check loops.

## Runs it took

- `validate`: 4 explicit runs (`logs/01,02,04,07`), the first with only P1 errors as step 2 expects; plus one inside every `check.sh`.
- `check.sh`: 5 runs — 3 scripted (`logs/03` 12/14, `05` 14/14, `09` 14/14), 2 real (`06` FAIL, `08` PASS).

## Outside resources and their fakes

- The alert: start parameter `alert` (its text). No fake: the text is the resource; an unreadable alert (`"#### -- 0x00 --"`) is the failing input.
- The paging system: the `ack` / `backupAck` forms (roles `oncall`, `backup`); the 15-minute window is the `ackWindowMs` parameter (1000 ms in tests).
- The engineering manager: out of run; the run stops at `escalated` with `escalation.md`.
- No `fixtures/`: nothing outside the run is read or written.

## Ambiguities and decisions

- **Ack as an approval form**: approve = acknowledge; reject or decline = "did not act" → same as no acknowledgement (on-call: page the backup; backup: escalate). `ackAnswer` tells expired from declined.
- **"The engineer who acknowledged"**: addressees are roles only, so `decision` and `mitigation` are addressed to `oncall` and `backup`, and the message names who acknowledged (`responder`).
- **Declines with no end in the source** (`decision`, `mitigation`, `restored`): go to `escalated` (the non-success end that hands the incident to someone), with `escalationReason` saying who declined. Only the `backupAck` decline has a path; these three go the same way (Escalate) and are untested by their own path.
- **Diagnose `failed` / `timedOut`** (the source says nothing): → `escalated` with "the assistant could not diagnose". A complete diagnosis still missing after 3 tries also → `failed` → escalated.
- **"rediagnose … at most twice"**: two rediagnoses allowed; a third request reopens Decide with "No rediagnoses left" (mitigate or false alarm remain).
- **SEV2/SEV3 "engineer's own confirmation"**: a `confirmed` checkbox in the mitigation form; unticked → asked again. For SEV1 the commander's reject returns to Record with the comment (unbounded: the source gives no bound).
- **Postmortem `failed` / `timedOut`**: the source names no end for it (the service is already back); left as the engine end `failed`, not `resolved`, so a missing postmortem is not hidden. No honest input makes the Postmortem stand-in fail: no path; its check loop is tested by `postmortem-wrong-once`. Its 3-tries exhaustion is untested.
- **Diagnose and Postmortem `timedOut`** (30 m): routed like `failed`, untested.
- **Severity scale**: the source gives none; the Diagnose prompt defines SEV1 (customer-facing outage / data loss), SEV2 (degraded), SEV3 (minor, no customer impact).
- **Postmortem sections**: the source says "from the alert, the diagnosis and the mitigation notes"; the prompt fixes sections `## Alert`, `## Diagnosis`, `## Mitigation` (checked by the trigger) and `## Follow-up` (not checked).
