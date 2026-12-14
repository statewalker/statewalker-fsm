# RESULT — Incident runbook → `Incident`

Library: `processes/Incident` (one root process, two composites `Page` and `Mitigation`, 14 leaves, 2 agent states `Diagnose` and `Postmortem`).

## check.sh output (scripted stand-ins)

```
validate: ok; build: ok
PASS       cancelled (cancelled)
PASS       commander-rejects-unchanged (resolved)
PASS       engineer-rejects (resolved)
PASS       escalated-diagnose-failed (escalated)
PASS       escalated-nobody-acks (escalated)
PASS       false-alarm (falseAlarm)
PASS       postmortem-failed (resolved)
PASS       rediagnose-then-false-alarm (falseAlarm)
PASS       rediagnose-twice-unchanged (resolved)
PASS       resolved-sev1 (resolved)
PASS       resolved-sev2-backup (resolved)
PASS       resolved-sev3-declined-page (resolved)
```

12/12 PASS. Full output: `logs/04-check.txt`, per path `logs/check/<path>.txt` (route taken at the end of each).

## With the real agent (`check.sh agent-check claude`)

```
validate: ok; build: ok
PASS       agent-rediagnose-sev2 (resolved)
```

One path through both agent states and the rediagnose loop (`agent-check/paths/agent-rediagnose-sev2.json`, 47 s). The engineer sends the first diagnosis back with a real reason ("the errors come from the cache cluster … SEV2 stands"); the real agent returned `diagnosedRound` 0, then 1, severity SEV2 both times, and wrote a full `postmortem.md`. Log: `logs/06-check-claude.txt`, `agent-check/logs/check/`.

## Runs it took

- `validate`: 3 direct runs (1 chart-only with the expected P1 errors, 1 with a P2 error, 1 valid) + 1 inside each check.sh run.
- `check.sh`: 2 runs (1 scripted, all 12 PASS at the first attempt; 1 with the real agent on one path, PASS).

## Paths

| Path | End | What it covers |
| --- | --- | --- |
| resolved-sev1 | resolved | on-call acks, SEV1, commander confirms, postmortem |
| resolved-sev2-backup | resolved | on-call window expires (`ackWindowMs` 1000), backup acks, SEV2, engineer confirms, postmortem |
| resolved-sev3-declined-page | resolved | on-call declines the page → backup, SEV3, no postmortem |
| false-alarm | falseAlarm | false alarm at the first decision |
| escalated-nobody-acks | escalated | both windows expire |
| escalated-diagnose-failed | escalated | unreadable alert: Diagnose `failed` |
| rediagnose-twice-unchanged | resolved | rediagnose loop at its limit, same reason twice; third decision uses `decideLast` (no rediagnose) |
| rediagnose-then-false-alarm | falseAlarm | one rediagnosis (reason names SEV3), then false alarm |
| commander-rejects-unchanged | resolved | confirmation loop, SEV1, same mitigation notes resubmitted |
| engineer-rejects | resolved | confirmation loop, SEV2 |
| postmortem-failed | resolved | mitigation notes "n/a": Postmortem `failed`, still resolved (`resolution.postmortem: false`) |
| cancelled | cancelled | the engineer declines the decision form |

## Outside resources

| Resource | How a run gets it |
| --- | --- |
| The monitoring alert | start parameter `alert` (string); the agent reads it as an input variable |
| Paging the engineers | the forms `ack` / `ackBackup` (addressee roles `onCall`, `backup`); names optional parameters `oncall`, `backup` |
| Acknowledgement window | parameter `ackWindowMs`, 15 min fallback in code (parameter defaults are not applied); tests use 1000 ms |
| Incident commander | form `serviceBack`, addressee role `incidentCommander` |
| Engineering manager (escalation) | not callable: the process writes `escalation.md` and `escalation` for a person or a later system |
| Diagnosis / postmortem | agent states; the real agent needs only `read_data`, `Read`, `Write` (no repository or network) |

## Where the source was ambiguous, and what I decided

- **A declined page** counts as "not acknowledged": on-call → backup, backup → escalate.
- **The assistant cannot diagnose** (no readable alert): escalate to the engineering manager — the runbook's own "stop and hand over" end.
- **The assistant cannot draft the postmortem** (mitigation notes say nothing): the incident is still resolved; `resolution.postmortem` is `false`.
- **The confirmation is refused** (commander or engineer says the service is not back): back to Mitigate with the reason in the form's message; unbounded (a person drives it).
- **"At most twice"** read as at most two rediagnoses (three diagnoses in all); after the second, the form `decideLast` offers only mitigate / false alarm.
- **Declines** of the decision, mitigation and confirmation forms end the run as `cancelled` (the skill's default; the source names no cancel).
- **Engineer's own confirmation** is an explicit approval form, not implied by recording the mitigation.
- **Rediagnosis that names a severity**: the stand-in adopts it (as a real agent reading the reason would).
