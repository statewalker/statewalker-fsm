# RESULT: Incident runbook → process `Incident`

Library: `processes/Incident` (one root process, no children). Mapping and goals: `MAPPING.md`.

## check.sh (scripted stand-ins), `logs/check/summary.txt`

```
validate: ok; build: ok
PASS       backup-acks (falseAlarm)
PASS       decline-backup (escalated)
PASS       decline-commander-confirm (resolved)
PASS       decline-decision (escalated)
PASS       decline-engineer-confirm (resolved)
PASS       decline-mitigation (escalated)
PASS       decline-oncall (falseAlarm)
PASS       escalated-no-ack (escalated)
PASS       failed-unreadable-alert (failed)
PASS       false-alarm (falseAlarm)
PASS       not-restored-commander (resolved)
PASS       not-restored-engineer (resolved)
PASS       rediagnose-limit (falseAlarm)
PASS       rediagnose-no-why (falseAlarm)
PASS       rediagnose-once (resolved)
PASS       resolved-sev1 (resolved)
PASS       resolved-sev2 (resolved)
PASS       resolved-sev3 (resolved)
```

18 paths: 18 PASS, no AMBIGUOUS, no VACUOUS.

| End | Paths |
| --- | --- |
| `resolved` | resolved-sev1, resolved-sev2, resolved-sev3, rediagnose-once, not-restored-engineer, not-restored-commander, decline-engineer-confirm, decline-commander-confirm |
| `falseAlarm` | false-alarm, backup-acks, decline-oncall, rediagnose-limit (loop at its bound, unchanged data), rediagnose-no-why |
| `escalated` | escalated-no-ack, decline-backup, decline-decision, decline-mitigation |
| `failed` | failed-unreadable-alert (Diagnose's agent cannot read the alert) |

## Real agent (claude), `logs/check/summary-claude.txt`

```
PASS       real-rediagnose (resolved)
```

Path `paths/real-rediagnose.json`: a disk alert on batch-worker. The real agent's first diagnosis was
**SEV3**; the engineer sent it back ("Customers report failed nightly exports since 02:00, so customers
notice it: this is SEV2, and the export service is affected too."); the second diagnosis was **SEV2**
with `Affected services: batch-worker, export service` and `diagnosedRound: 2`, so the route went
through `EngineerConfirm` and `DraftPostmortem`, as the stand-in would.

What the files showed, against the outcomes:
- `diagnosis.md`: the three required lines (Probable cause, Affected services, Severity) plus an
  evidence paragraph quoting the engineer's reason. Meets Diagnose's outcome.
- `postmortem.md`: all six sections in order (Summary, Alert, Cause, Impact, Mitigation, Follow-up),
  the alert quoted, cause/impact from diagnosis.md, mitigation from the notes, five follow-ups, and
  "unknown" where the inputs said nothing (times, numbers of customers). Meets DraftPostmortem's outcome.
  It added a "blameless" sentence and checkbox follow-ups the stand-in does not write: harmless.
- Where the real agent differed from the stand-in: only in wording (the stand-in's table would have said
  "log rotation not running"; the real agent blamed the export job writing to /var/log and named logrotate
  as a contributing factor from the notes).

## Counts

- `validate`: 3 standalone runs (logs/01-03), plus the one inside each check.sh run.
- `check.sh`: 2 runs (1 scripted, all paths; 1 with claude, one path). Every path passed on its first run.

## Outside resources and their fakes

| Resource | In the run | Fake |
| --- | --- | --- |
| monitoring (the alert) | start parameter `alert` (text) | the alert strings in the path files |
| paging (on-call, backup) | forms `ack`, `backupAck` addressed to roles `oncall`, `backup`, with a clock (`ackWindowMs`, fallback 15 min) | answers / no answer + `ackWindowMs: 1000` |
| incident commander | form `commander` (role `incidentCommander`) | answers |
| engineering manager | out of run: `escalation.md` and end `escalated` | none needed |

No `fixtures/`: the process touches no repository or tracker.

## Untested routes

- `Diagnose` → `timedOut` and `DraftPostmortem` → `timedOut` (agent timeouts, 10 min): routed to the
  same end as `failed`, no path (testing.md).
- `DraftPostmortem` → `failed`: no honest input makes it fail (diagnosis.md always exists when it is
  reached); it leads to the same end (`failed`) as the Diagnose path, which is tested.

## Where the source was ambiguous, and what I decided

1. **"must acknowledge"**: an acknowledgement is a form asking for the engineer's name (recorded in
   `responder`, used to address later forms). A declined page counts as not acknowledging, so the on-call's
   decline pages the backup and the backup's decline escalates; they are separate events (`declined` vs
   `expired`) so paths can tell them apart.
2. **The diagnosis cannot be made** (the source assumes it always can): `Diagnose` failing or timing out
   ends the run `failed`. A manual diagnosis would be the operational choice, but the source names no such step.
3. **"at most twice"** = two rediagnoses after the first diagnosis (three diagnoses). A third rediagnose
   request reopens the decision form with "No rediagnosis left"; the engineer then chooses mitigate or
   false alarm (or declines → escalated).
4. **"they say why"**: rediagnose without a reason reopens the form (`unusable`).
5. **Service not back**: the source names only the confirmation. A commander or engineer who does not
   confirm (rejects, or declines the form) sends the engineer back to record more mitigation, pre-filled;
   this loop is person-driven and unbounded.
6. **Declined decision or mitigation form**: the acknowledging engineer stops acting → `escalated`, with
   the reason in `escalation.md` (the source's own end for "nobody acts").
7. **Severity the routers cannot read** (agent returns something other than SEV1-3): treated as SEV1,
   the strictest (commander confirmation and a postmortem).
8. **Who decides / mitigates**: "the engineer who acknowledged" may be on-call or backup; the forms are
   addressed to both roles and name the person in the message (roles are static in the chart).
