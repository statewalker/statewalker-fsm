# RESULT: s2-incident-runbook → process `Incident`

Library: `processes/Incident` (one process; composites `Paging`, `Mitigation`). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins), `logs/check/summary.txt`

```
PASS       alert-unreadable (escalated)
PASS       backup-sev2-resolved (resolved)
PASS       blank-answers (resolved)
PASS       commander-loop (resolved)
PASS       decide-declined (escalated)
PASS       diagnose-bound (escalated)
PASS       diagnose-wrong-once (falseAlarm)
PASS       engineer-not-back (resolved)
PASS       false-alarm (falseAlarm)
PASS       nobody-acknowledges (escalated)
PASS       page-declined-false-alarm (falseAlarm)
PASS       postmortem-failed (failed)
PASS       rediagnose-limit (resolved)
PASS       sev1-resolved (resolved)
PASS       sev3-resolved (resolved)
```

No `AMBIGUOUS` line. 15/15.

| Path | What it covers |
| --- | --- |
| sev1-resolved | SEV1: incident commander confirms, postmortem |
| sev3-resolved | SEV3: engineer confirms, no postmortem |
| backup-sev2-resolved | on-call window expires, backup acknowledges; SEV2: engineer confirms + postmortem; later forms name the backup |
| false-alarm | end `falseAlarm` |
| page-declined-false-alarm | on-call declines the page → backup (decline place: `PageBackup`) |
| nobody-acknowledges | both windows expire → `escalated` |
| rediagnose-limit | rediagnose loop, same reason twice, third rediagnose refused (`noRoundsLeft`) |
| blank-answers | asked-until-given: rediagnose without reason, blank mitigation |
| commander-loop | commander rejects twice with the same comment, then declines (decline place: `Mitigate`), then confirms |
| engineer-not-back | engineer rejects twice with the same comment, then confirms |
| diagnose-wrong-once | diagnosis check fails once (severity `P2`), sent back, fixed |
| diagnose-bound | diagnosis check fails three times → `failed` → `escalated` |
| alert-unreadable | agent fails (alert has no readable text) → `escalated` |
| decide-declined | decision form declined → `escalated` (decline place: `Escalate`) |
| postmortem-failed | postmortem misses the severity → run ends `failed` |

## Real agent (step 5b), `logs/check/summary-claude.txt`

```
PASS       real-sev1-rediagnose (resolved)
```

Path `paths/real-sev1-rediagnose.json`: a SEV1 checkout alert; the engineer sends the diagnosis back once ("The payment gateway is healthy; the checkout-api database credentials expired at 10:00 and every query is refused."), then mitigates; the incident commander confirms; the postmortem is drafted. End: `resolved`, route as pinned, `Diagnose` 2 visits.

- Loop driven by the person (rediagnose). The real agent's first diagnosis (summary): "checkout-api is fully down ... likely a bad deploy or config change, or a failed payment or database dependency." After the reason: "checkout-api is fully down because its database credentials expired at 10:00 and every query is refused; the payment gateway is healthy." So it took the reason into account and wrote a different file (the unchanged-file check did not trigger).
- `diagnosis.md` has the three sections in the fixed shape, severity `SEV1` (both visits).
- `postmortem.md` has `Severity: SEV1` and Summary, Cause, Impact, Mitigation, built from the alert, the diagnosis and the mitigation notes. It gives a duration (10:00–10:12) worked out from the notes. Its own summary says the start time should be checked against monitoring.
- Where the real agent differed from the stand-in: it did not get the severity wrong, so the diagnosis check's send-back is tested only by the stand-in paths (diagnose-wrong-once, diagnose-bound).

## Counts

- validate runs: 3 by hand (`logs/01..03-validate.txt`), plus the one each check.sh run does.
- check.sh runs: 2 (one full scripted run, 15/15 PASS on the first try; one real-agent run, PASS).

## Outside resources and fakes

| Resource | In the run | Fake |
| --- | --- | --- |
| monitoring (the alert) | start parameter `alert` (text) | the alert text in each path's `params` |
| paging system | the `page` / `backupPage` forms addressed to roles `oncall`, `backup` | none needed |
| the service being mitigated | outside the run; the engineer records what they did (`mitigation` form) | none: a person's report |
| engineering manager | out of run: the run stops at `escalated`, and `incident.md` names them with the reason | none |

No `fixtures/`: the agents read only the alert and the run's own files.

## Ambiguities in the source, and what I decided

1. **Who "the engineer who acknowledged" is.** Addressees are roles only. Decide, Mitigate and EngineerConfirm are addressed to both `oncall` and `backup`, and the message names which one acknowledged (`responder`).
2. **A declined or rejected page.** Read as "did not acknowledge", the same as the window expiring: on-call → backup, backup → escalated.
3. **Decline of the decision or mitigation form.** The source has no "abandoned" end. The form goes to `escalated`, the end that is not a success and hands the work on, and `escalationReason` says why.
4. **Incident commander or engineer declines the confirmation.** Read as "not confirmed back" and sent back to Mitigate with the reason. The person's way out of this loop is declining the mitigation form (→ escalated).
5. **"At most twice".** Two rediagnoses are allowed. A third request reopens the decision form with "No rediagnosis left" (`noRoundsLeft`). The counter resets when someone acknowledges.
6. **A rediagnose without a reason** ("they say why") is asked again (`unclear`), and so is a blank mitigation account.
7. **The diagnosis check** (three sections, severity SEV1–SEV3 named in the file, a changed file after a rediagnosis) sends the work back to the agent. It is bounded: on the third failed check, `failed` → escalated. The source says nothing about a diagnosis that cannot be made, so escalating to the manager seemed the only sensible route.
8. **Agent failure or timeout on Diagnose** (for example, an unreadable alert) → escalated.
9. **Postmortem failure or timeout.** The source is silent. The run ends `failed` (or `timedOut`): the service is back, but the postmortem the source requires is missing, and calling that "escalated" would misstate it. Its check fails at once (no send-back loop), because the postmortem is a draft with no outside effect and the source gives it no retry.
10. **"Close the incident"** (false alarm) and "resolved" are recorded in `incident.md` by code leaves (`Close`, `Resolve`), as `Escalate` does for escalation.
11. **Severity scale.** The source names SEV1–SEV3 but does not define them. The Diagnose prompt defines them: down or losing data / degraded / internal only.
12. **The 15-minute window** is the parameter `ackWindowMs` (default 900000). The tests pass 1000.

## Untested

- `Diagnose` and `Postmortem` `timedOut` routes (30 minute leaf timeout): listed, not run (testing.md: an agent state's `timedOut` needs no path).
- Declines covered by a shared path, not run separately: `backupPage` declined (→ Unanswered → escalated, the same place as nobody-acknowledges), `mitigation` declined (→ escalated, the same place as decide-declined), `engineerBack` declined (→ Mitigate, the same place as the commander's decline).
- The real agent never failed the diagnosis check, so that send-back runs only with the stand-in (an alert id keys the stand-in's wrong answer, standing in for an agent's misjudgment).
