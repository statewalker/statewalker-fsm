# RESULT: Incident runbook → `Incident`

Library: `processes/Incident` (one process; the chart comes from `gen-chart.py`, the paths from `gen-paths.py`).

## check.sh (scripted stand-ins): `logs/check/summary.txt`

```
PASS       commander-declines (resolved)
PASS       diagnose-incomplete-once (falseAlarm)
PASS       engineer-confirm-declined (resolved)
PASS       escalated-decide-declined (escalated)
PASS       escalated-diagnosis-failed (escalated)
PASS       escalated-mitigation-declined (escalated)
PASS       escalated-no-ack (escalated)
PASS       escalated-pages-declined (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigation-loop-unchanged (resolved)
PASS       postmortem-failed (failed)
PASS       rediagnose-no-reason (falseAlarm)
PASS       rediagnose-twice-limit (falseAlarm)
PASS       resolved-sev1 (resolved)
PASS       resolved-sev2-backup (resolved)
PASS       resolved-sev3 (resolved)
NOTE       mitigation-loop-unchanged: vars confirmAnswer holds on every path ending resolved: it records the end's result, it does not tell this path apart
```

16/16 PASS, no AMBIGUOUS. The NOTE is accepted: the path is told apart by its `forms` (`mitigation#2` shows "Still 500s") and `visits`.

What each path covers:

| Path | Covers |
| --- | --- |
| resolved-sev1 | end `resolved`, SEV1: incident commander confirms, postmortem drafted |
| resolved-sev2-backup | on-call page expires (1 s window) → backup acknowledges; SEV2: engineer confirms; postmortem |
| resolved-sev3 | SEV3: engineer confirms, no postmortem |
| false-alarm | end `falseAlarm` |
| rediagnose-twice-limit | rediagnose loop twice with the same reason (unchanged data), third rediagnose refused ("No rediagnoses left") |
| rediagnose-no-reason | rediagnose without a reason asked again (asked until given) |
| diagnose-incomplete-once | the agent check: the stand-in forgets the Severity line once, sent back, then diagnosed |
| mitigation-loop-unchanged | commander refuses, the engineer resubmits unchanged notes, commander confirms |
| commander-declines | decline of `commander` (= not confirmed) |
| engineer-confirm-declined | decline of `engineerConfirm` |
| escalated-no-ack | end `escalated`: both pages expire |
| escalated-pages-declined | declines of `ack` and `backupAck` |
| escalated-decide-declined | decline of `decide` |
| escalated-mitigation-declined | decline of `mitigation` |
| escalated-diagnosis-failed | the assistant cannot read the alert (`failed`) → escalated |
| postmortem-failed | the postmortem check fails → end `failed` |

## Real agent (step 5b): `logs/check/summary-claude.txt`

```
PASS       real-rediagnose-sev1 (resolved)
```

Path `paths/real-rediagnose-sev1.json`: a SEV1 alert ("checkout-service is down: 100% of requests fail since 14:02 and customers cannot pay"); the engineer rediagnoses once with the reason "The cause is wrong: the checkout-service pods are healthy; its database checkout-db ran out of connections at 14:01.", then mitigates; the incident commander confirms. End `resolved`, route as the stand-in's (Diagnose ×2, Decide ×2, CommanderConfirm, DraftPostmortem).

- The loop was driven by the person, not the agent. The agent's prompt on visit 2 carried "## Your previous attempt was rejected … The cause is wrong: … checkout-db ran out of connections at 14:01. Fix exactly this."
- `diagnosis.md`, visit 1: `Severity: SEV1`, a cause (bad deploy/config or a lost dependency around 14:02), services `checkout-service`, `payment processing (customers cannot pay)`. Meets the outcome; the second "service" is a capability rather than a service name (the outcome does not forbid it).
- `diagnosis.md`, visit 2: `Severity: SEV1`, the cause rewritten around checkout-db connection exhaustion, services `checkout-db`, `checkout-service`. It follows the reason.
- `postmortem.md`: `## Alert` (the alert verbatim), `## Diagnosis` (cause, services, severity SEV1), `## Mitigation` (the engineer's notes). Meets the outcome.
- Where it differed from the stand-in: only wording (richer causes). The severity, route and end are the same.

## Counts

- `validate`: 2 standalone runs (`logs/01-validate.txt`: only P1 as step 2 wants; `logs/02-validate.txt`: valid), plus the one inside each check.sh run.
- `check.sh`: 2 runs (1 scripted over all paths, 1 real agent). Both passed the first time.

## Outside resources and their fakes

| Resource | Model | Fake |
| --- | --- | --- |
| monitoring alert | start parameter `alert` (text) | none needed: the paths give the text |
| paging system | forms `ack` / `backupAck` to roles `onCall` / `backup`, clock deadline `ackWindowMs` (15 min fallback in code) | none: test paths shorten the window to 1 s |
| engineering manager | `out of run`: `Escalate` writes `escalation.md` and the run ends `escalated` | none |
| the services | out of run: the engineer acts and reports in `RecordMitigation` | none |

No `fixtures/` folder: nothing outside the run is read or changed by an agent.

## Where the source was ambiguous, and what I decided

1. **Severity scale**: the source names SEV1–SEV3 without defining them. The Diagnose prompt says "SEV1 the most severe (a service down for its users), SEV3 the least".
2. **"The engineer who acknowledged"**: forms are addressed to roles only, so `Decide`, `RecordMitigation` and `EngineerConfirm` go to roles `onCall` and `backup`, and the message names the person and role (`acknowledgedBy`).
3. **A declined page** counts as not acknowledging ("the one who did not act"), so it goes to the backup and then to escalation (`onCallPage`/`backupPage` = `declined` tells it apart from `expired`).
4. **`Decide` or `RecordMitigation` declined**: no named end fits. They go to `escalated`, the end that is not a success, with `why` in `escalation.md`.
5. **A confirmation refused or declined** (incident commander or engineer): the service is not back, so the work goes back to `RecordMitigation`, pre-filled with the earlier notes and showing the reason. This loop is driven by a person and has no bound.
6. **"Rediagnose … at most twice"**: the first diagnosis plus two rediagnoses (`round` 1 to 3). A third rediagnose is answered `unusable` ("No rediagnoses left") and the same form is asked again.
7. **Rediagnose with no reason** ("they say why"): asked again until a reason is given.
8. **Diagnosis check**: the source implies a severity SEV1–SEV3, a cause and the services. A diagnosis missing any of them is sent back to the assistant up to 3 tries, then `failed`.
9. **The assistant fails to diagnose** (`failed`, or `timedOut` after 30 min): the source is silent. It goes to `escalated` (a person has to take over).
10. **The postmortem fails** (`failed`/`timedOut`): the incident is mitigated, but SEV1/SEV2 requires a postmortem, so it does not fit `resolved`, and escalation is for unhandled incidents. It ends on the engine's `failed`.
11. **False alarm** ends with no closing step: the end itself is "close the incident".

## Untested or covered by a contrived input

- `Diagnose` → `failed` after 3 incomplete tries: same destination (`Escalate`) as `escalated-diagnosis-failed`, so it has no path of its own ("one path per place they lead to").
- `Diagnose` and `DraftPostmortem` `timedOut` (30 min leaf timeout): not tested (testing.md).
- `postmortem-failed`: no honest input makes a real agent skip the Mitigation section. The stand-in leaves it out when the mitigation notes start with "Nothing" (a stand-in judgment). A real agent would probably never take this route.
- `diagnose-incomplete-once`: the stand-in forgets the Severity line for an "intermittent" alert on its first try. A real agent may never take this loop.
