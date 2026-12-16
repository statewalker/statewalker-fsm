# RESULT — Incident runbook as process `Incident`

Library: `processes/Incident` (one process, 12 leaves, flat). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins) — `logs/check/summary.txt`

```
PASS       diagnose-bound (escalated)
PASS       diagnose-failed (escalated)
PASS       diagnose-wrong-once (falseAlarm)
PASS       escalated-decide-declined (escalated)
PASS       escalated-no-ack (escalated)
PASS       false-alarm (falseAlarm)
PASS       postmortem-bound (resolved)
PASS       postmortem-wrong-once (resolved)
PASS       rediagnose-limit (falseAlarm)
PASS       rediagnose-once (falseAlarm)
PASS       sev1-commander (resolved)
PASS       sev1-not-restored-twice (resolved)
PASS       sev2-backup-engineer (resolved)
PASS       sev3-no-postmortem (resolved)
```

14/14 PASS, no AMBIGUOUS.

| Path | What it covers |
| --- | --- |
| sev1-commander | on-call acks, SEV1, incident commander confirms, postmortem → resolved |
| sev1-not-restored-twice | commander refuses twice with the same comment (person loop, same answer twice) → Mitigate ×3 |
| sev2-backup-engineer | on-call declines the page → backup acks; SEV2, engineer declines the confirmation once (→ Mitigate), postmortem |
| sev3-no-postmortem | SEV3: blank mitigation asked again; engineer confirms; no postmortem |
| false-alarm | false alarm end |
| escalated-no-ack | neither acknowledges within `ackWindowMs` (1 s in the path) → escalated |
| escalated-decide-declined | the engineer declines the decision form → escalated (the decline place shared with `mitigation`, `ackBackup`) |
| rediagnose-once | rediagnose with a reason → new diagnosis (Revision 1) |
| rediagnose-limit | rediagnose without reason (unclear) + same reason twice + a 3rd rediagnose refused (limitReached) |
| diagnose-wrong-once | Diagnose check fails once (no affected services) → sent back → fixed |
| diagnose-bound | Diagnose check fails 3× → checkFailed → escalated |
| diagnose-failed | unreadable alert → agent fails → escalated |
| postmortem-wrong-once | Postmortem check fails once (no follow-up actions) → fixed |
| postmortem-bound | Postmortem check fails 3× → resolved with `resolution.postmortem = "missing"` |

## Real agent — `logs/check/summary-claude.txt`

```
PASS       real-sev1-rediagnose (resolved)
```

Path `paths/real-sev1-rediagnose.json`: on-call acks, real `Diagnose`, the engineer rediagnoses ("No deploy ran today; the payment provider's status page shows a major outage."), real `Diagnose` again, mitigate, incident commander confirms, real `Postmortem` → **resolved** (route and visits as pinned: Diagnose ×2, ConfirmBy:sev1).

What the files showed (`.home/real-sev1-rediagnose/runs/*/instances/root/data/`):
- `diagnosis.md` (visit 2): `Severity: SEV1`, a `## Probable cause` naming the external payment provider outage and citing the engineer's reason ("no deploy ran today, which rules out a bad release"), `## Affected services` listing the payment provider, checkout-api and order placement. Variable `severity` = `SEV1` on both visits. Meets the outcome.
- `postmortem.md`: `Severity: SEV1`, `## Summary`, `## Root cause`, `## Mitigation` (the engineer's notes, not invented), `## Follow-up actions` (5 items). Meets the outcome; no invented times or names.
- The loop it drove was the person's rediagnose: its reason, quoted from diagnosis.md: "The engineer confirmed that no deploy ran today, which rules out a bad release, and the provider's status page reports a major outage." It took no check send-back (neither Diagnose nor Postmortem failed a check); those loops run with the stand-in only.
- Where it differs from the stand-in: much longer prose; it rewrote the cause entirely instead of appending a revision note. Severity routing (SEV2/SEV3 branches) runs with the stand-in only.

## Runs it took

- `validate`: 2 (chart only: P1 errors only; then `valid:` with no warnings) — plus the one inside every `check.sh`.
- `check.sh`: 1 scripted (all PASS) + 1 real-agent run(s).

## Outside resources and their fakes

| Resource | In the run |
| --- | --- |
| monitoring (the alert) | start parameter `alert` (text); no fake folder needed |
| paging system | the forms `ackOnCall` (role `onCall`), `ackBackup` (role `backup`) with a clock window `ackWindowMs` (default 900000 = 15 min; 1000 in `escalated-no-ack`) |
| notifying the engineering manager | output file `escalation.md` written by the code state `Escalate` (manager is out of run) |
| incident commander | form `commanderOk` (role `incidentCommander`) |

No `fixtures/`: nothing outside the run is read or changed by an agent.

## Ambiguities in the source and what I decided

1. **"the assistant tries again, at most twice"**: at most two rediagnoses (three Diagnose visits by the engineer's choice); a third rediagnose re-opens the decision form with "No rediagnoses left" (`limitReached`).
2. **"they say why"**: a rediagnose without a reason re-opens the form (`unclear`, asked until given).
3. **The assistant cannot diagnose** (agent failed, timed out, or its output failed its check three times): the source is silent; routed to `escalated` (the not-success end that hands the work on), with the reason in `escalation.md`.
4. **The postmortem cannot be drafted** (failed, timed out, 3 failed checks): the service is already back, so the incident still ends `resolved`, with `resolution.postmortem = "missing"` and what was missing.
5. **A refused confirmation** ("must confirm the service is back"): a reject or a decline of `commanderOk`/`engineerOk` means the service is not confirmed back → back to `Mitigate` with the reason in the form's message (person-driven loop, unbounded).
6. **"the engineer who acknowledged"**: forms `decision`, `mitigation`, `engineerOk` are addressed to roles `onCall` and `backup`, the message naming who acknowledged (`responder`).
7. **Declines**: `ackOnCall` (and its reject) → page the backup (the one who did not act); `ackBackup`, `decision`, `mitigation` → `escalated`; `commanderOk`, `engineerOk` → not restored. Tested: `ackOnCall`, `decision`, `engineerOk` declines. Untested declines, going where a tested one goes: `ackBackup` (as `escalated-no-ack`'s expiry and `decision`'s decline), `mitigation` (as `decision`'s), `commanderOk` (as its reject, tested in `sev1-not-restored-twice`).
8. **"SEV3 needs no postmortem"**: SEV3 goes straight to `Resolve`; `resolution.postmortem = "notNeeded"`.
9. **Escalation is the end**: "the runbook stops there" — the run ends `escalated` right after writing `escalation.md`; the engineering manager is out of run.

## Untested

- `Diagnose` and `Postmortem` `timedOut` (30 min leaf timeout): routed like `failed`; no path.
- The `Diagnose` check "unchanged after a rediagnose" (diagnosis.md identical to the one accepted before): no honest stand-in input repeats itself after a reason; the check stays, untested.
- The check "file severity ≠ variable severity" is tested only through the bound path's `SEV?` (both wrong).
