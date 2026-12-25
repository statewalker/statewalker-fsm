# RESULT — Incident runbook as the FSM process `Incident`

## check.sh (scripted, every path) — logs/check/summary.txt

```
validate: ok; build: ok
PASS       decline-escalated (escalated)
PASS       diagnose-failed (failed)
PASS       diagnosis-checkfailed (checkFailed)
PASS       diagnosis-wrong-once (falseAlarm)
PASS       noack-escalated (escalated)
PASS       postmortem-bound (resolved)
PASS       rediagnose-limit (falseAlarm)
PASS       sev1-backup-commander (resolved)
PASS       sev2-rediagnose (resolved)
PASS       sev3-resolved (resolved)
```

No `AMBIGUOUS` line. 10/10 PASS.

## Real agent — logs/check/summary-claude-real-sev1-rediagnose.txt

```
validate: ok; build: ok
PASS       real-sev1-rediagnose (resolved)
  agent    agent.Diagnose.1.json: claude
  agent    agent.Diagnose.2.json: claude
  agent    agent.Postmortem.1.json: claude
```

- Path `real-sev1-rediagnose`: the alert is a plain SEV1 ("checkout is down for all customers…"). The on-call engineer rediagnoses once, with a reason that contradicts the first diagnosis (v42 was rolled back and the 500s continue; the logs show payments timeouts). The engineer then mitigates and the commander confirms. It ended `resolved`, and every agent state ran on the real CLI (none missed).
- Diagnose 1: the first diagnosis blamed deploy v42 ("Deploy v42 at 09:10 most likely introduced a fault in checkout-api … inferred from timing and is not confirmed"), Severity SEV1. The real agent followed the stand-in.
- Diagnose 2, the rediagnose loop: the real agent took the reason into account ("Calls from checkout-api to the payments provider are timing out … Deploy v42 is unlikely to be the ongoing cause, since it was rolled back at 09:20"). It kept SEV1 and marked its assumptions as the prompt asked. It listed only `checkout-api` as affected, where the stand-in also listed `payments-gateway`. The outcome still holds.
- Postmortem: the draft has `## Alert`, `## Diagnosis` and `## Mitigation` in order, plus open questions and follow-ups marked as suggestions. It states only what the inputs hold and marks the missing timeline and impact as open. It passed the check on the first draft, so the check loop was not taken by the real agent (the stand-in's paths test it).
- The diagnosis check loop (`retry` on a missing fact) guards a format no honest alert breaks. It is tested only with the stand-in (`diagnosis-wrong-once`, `diagnosis-checkfailed`).
- The SEV2/SEV3 branches (EngineerConfirm, no postmortem for SEV3) run with the stand-in only.

## Runs it took

- validate: 2 direct (`logs/01-validate.txt`: P1+A3 expected before the code; `logs/02-validate.txt`: valid), plus one inside each check.sh run.
- check.sh: 4 runs. All scripted, 1st try 10/10 (`logs/03-check.txt`). Real path with stand-ins: PASS (`logs/04`). Real path with claude: PASS (`logs/05`). Full scripted rerun after the stand-in table change: 10/10 (`logs/06-check.txt`).

## Outside resources and fakes

- Monitoring alert: the start parameter `alert` (text). Each path gives it; no fixture.
- Paging system: the `ackOnCall` / `ackBackup` approval forms with a clock window `ackWindowMs` (default 900000 = 15 min; paths shorten it to 1000 ms).
- Engineering manager channel: the output file `escalation.md`.
- No `fixtures/` folder was needed.

## Ambiguities and decisions

- "acknowledge within 15 minutes": an approved ack form in the window. A rejected or declined ack counts as not acknowledged (patterns.md: a responder who declines did not act).
- "the engineer who acknowledged": forms are addressed to roles `onCall` and `backup`, and the message names `responder` (patterns.md, a later step for the person who answered earlier).
- "rediagnose … at most twice": two rediagnoses, three diagnoses in all. A third rediagnose request is answered with `limit` back to the form, with the note "No rediagnosis left".
- "they say why": a rediagnose with a blank reason is re-asked (`unclear`).
- A diagnosis or postmortem file that did not change after a send-back counts as a failed check, counted in the same bound as missing facts (`tries`, `pmTries`).
- Diagnosis check bound: 3 failed checks end the root on `checkFailed`. The source has no end for "no usable diagnosis".
- Confirmation refused (the service is not back; the source is silent): back to `RecordMitigation` with the reason shown on the form. This loop is unbounded because a person drives it.
- Postmortem not drafted (`checkFailed`, or the agent `failed` / `timedOut`) goes to `resolved`, with `postmortemStatus` naming why. The service is already back, so the source's goal is met.
- Declines after acknowledgement (`decision`, `mitigation`, `commanderConfirm`, `engineerConfirm`) go to `escalated`, the non-success end that hands the work on, with `escalationReason` naming the form. One path (`decline-escalated`, on `decision`) covers that end. The declines of `mitigation`, `commanderConfirm` and `engineerConfirm` are listed here as untested.
- "close the incident" (false alarm): only the end. No outside tracker is named.

## Untested

- `Postmortem` `failed` → `Resolved`: no honest input makes the postmortem agent fail (alert, diagnosis and mitigation always exist). The route and Resolved's fallback `postmortemStatus` are untested.
- `Diagnose` / `Postmortem` `timedOut` (leaf timeout 30m): routed, but no path exercises it.
- The declines of `mitigation`, `commanderConfirm` and `engineerConfirm` (see above).
