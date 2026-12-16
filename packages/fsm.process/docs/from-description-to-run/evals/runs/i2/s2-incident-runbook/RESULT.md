# RESULT — Incident runbook → `Incident`

Library: `processes/Incident/` (one process; composites `Page`, `Mitigate`, `Close`). Mapping: `MAPPING.md`.

## check.sh (final run, logs/06-check.txt)

```
validate: ok; build: ok
PASS       escalated-diagnosis-failed (escalated)
PASS       escalated-no-ack (escalated)
PASS       escalated-primary-declines-backup-silent (escalated)
PASS       false-alarm (falseAlarm)
PASS       not-back-loop-unchanged (resolved)
PASS       rediagnose-once-then-mitigate (resolved)
PASS       rediagnose-twice-same-reason (falseAlarm)
PASS       resolved-sev1-commander (resolved)
PASS       resolved-sev2-backup (resolved)
PASS       resolved-sev3-no-postmortem (resolved)
```

Routes were checked in the run histories, not only the ends (logs/04, 07–10): SEV1 → Commander + Postmortem; SEV2 via
backup (primary window expired) → SelfConfirm + Postmortem; SEV3 → no postmortem; the third Decide offers `decideFinal`
(no rediagnose); the rejection reason reaches the rediagnosis; the agent failure routes `failed` → Escalate.

## Effort

- `validate` runs: 3 standalone (1: P1 only, as step 2 expects; 2: valid; 3: valid after a fix) + 2 inside check.sh.
- `check.sh` runs: 2 (both 10/10 PASS). The second followed a fix that check.sh could not detect: parameter defaults
  from `process.json` are not applied, so the 15-minute deadline would never fire without `--params ackWindowMs`, and
  forms said "undefined". Fixed with code-side fallbacks.

## Where the source was ambiguous, and what I decided

1. **The alert** — "when monitoring raises an alert": the start parameter `alert` (text).
2. **Paging** — the page is an acknowledgement form addressed to the on-call (then the backup); a decline counts as no
   acknowledgement and moves on at once rather than waiting out the window.
3. **"escalated to the engineering manager"** — written as `escalation.md` (the process cannot send it); ends `escalated`.
4. **The assistant cannot diagnose** (silent) — escalate to the manager (`Diagnose failed → Escalate`).
5. **"at most twice"** — two rediagnoses allowed; the third decision form (`decideFinal`) offers only mitigate / false alarm.
6. **Confirmation refused** (silent: "must confirm the service is back") — back to `Record`; the engineer keeps
   mitigating and records again. Not bounded (the source sets no limit).
7. **Who confirms for SEV2/SEV3** — an approval form to the engineer who acknowledged (`SelfConfirm`).
8. **Postmortem drafting fails** (silent) — the incident is still resolved; `resolution.postmortem` says "missing".
9. **"Resolved"** — after confirmation and (SEV1/SEV2) the postmortem draft; the postmortem is not reviewed (the source
   asks only for a draft).
