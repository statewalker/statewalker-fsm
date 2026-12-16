# RESULT: Incident runbook → `Incident`

Library: `processes/Incident` (one process, 13 leaves, 2 composites `Page` and `Mitigate`, 2 agent states `Diagnose` and `Postmortem`). Mapping: `MAPPING.md`.

## check.sh (scripted stand-ins), `logs/check/summary.txt`

```
PASS       diagnose-bound (checkFailed)
PASS       diagnose-failed (failed)
PASS       diagnose-wrong-once (resolved)
PASS       escalated-decide-declined (escalated)
PASS       escalated-no-ack (escalated)
PASS       escalated-pages-declined (escalated)
PASS       false-alarm (falseAlarm)
PASS       postmortem-bound (resolved)
PASS       postmortem-wrong-once (resolved)
PASS       rediagnose-bound (falseAlarm)
PASS       rediagnose-unchanged-once (resolved)
PASS       resolved-sev1-backup-commander (resolved)
PASS       resolved-sev2 (resolved)
PASS       resolved-sev3-incomplete-record (resolved)
```

## Real agent (step 5b), `logs/check/summary-claude.txt`

```
PASS       real-sev2-rediagnose (resolved)
  agent    agent.Diagnose.1.json: claude
  agent    agent.Diagnose.2.json: claude
  agent    agent.Postmortem.1.json: claude
```

Path `real-sev2-rediagnose`, end `resolved`, route `PageOnCall -acknowledged-> Diagnose -diagnosed-> Decide -rediagnose-> Diagnose -diagnosed-> Decide -mitigate-> RecordMitigation -recorded-> SeverityRoute -selfConfirmed-> PostmortemRoute -postmortemNeeded-> Postmortem -drafted-> Resolve`. Every agent state ran with the real Claude CLI (none missed).

- **Diagnose, visit 1**: the real agent blamed the deploy ("Deploy v412 of checkout-api most likely introduced a regression"), SEV2, as the stand-in would.
- **Rediagnose loop (person-driven)**: the engineer's reason ("v412 was rolled back 10 minutes ago and the errors continue; the 5xx responses all come from calls to the payment-gateway service in eu-west") is a change the first diagnosis did not suggest. The agent read the previous `diagnosis.md` (Read before Write, as rule 3 asks) and rewrote it: "The payment-gateway service in eu-west is failing or unreachable from checkout-api … Deploy v412 is not the cause". Affected services: payment-gateway, checkout-api (eu-west). The path checks `payment-gateway` in the second diagnosis.
- **Postmortem**: `Severity: SEV2` copied from the diagnosis; Alert, Cause, Mitigation sections filled from the three sources only; it added a `## Follow-ups` section (allowed by the prompt). No invented times or people.
- The real agent took no diagnosis or postmortem **check** loop (it got the format right first time): those loops are tested by the stand-ins only (`diagnose-wrong-once`, `diagnose-bound`, `rediagnose-unchanged-once`, `postmortem-wrong-once`, `postmortem-bound`).
- Severity is the real agent's judgment: the real path uses an alert whose answer is plain (one region of four, partial errors → SEV2). The SEV1 (incident commander) and SEV3 (no postmortem) branches run with the stand-in only.

## Effort

- `validate` runs: 3 by hand (`logs/01..03-validate.txt`) + 5 inside `check.sh` = 8.
- `check.sh` runs: 4 scripted full runs (`logs/04..07-check.txt`) + 1 real-agent run (`logs/08-real.txt`) = 5.

## Outside resources and fakes

| Resource | In the run | Fake |
| --- | --- | --- |
| monitoring alert | start parameter `alert` (text) | test alerts in the path files; the stand-in keys its judgment on the alert text (table in `scripted/incident.ts`) |
| paging system | approval forms `ackOnCall` (role `onCall`), `ackBackup` (role `backup`) | none needed: answers in path files |
| incident commander | approval form `serviceBack` (role `incidentCommander`) | answers |
| engineering manager | out of run: end `escalated`, hand-off in `escalation.md` | none |
| incident record (close) | the run's end (`falseAlarm`, `closedAs`) | none: no tracker named, nothing posted |

No `fixtures/` folder: no outside system is read or changed by an agent.

## Where the source was ambiguous, and what I decided

1. **"rediagnose … at most twice"**: read as 2 rediagnoses (3 diagnoses in all). A third request is answered with `noRoundsLeft` back to the same form with a note ("choose mitigate or false alarm"); path `rediagnose-bound` pins `Diagnose: 3`, `Decide: 6`.
2. **Rediagnose without a reason**: "they say why" makes the reason required: asked until given (`unclear`), shown as a note in the next form.
3. **Engineer's own confirmation (SEV2/SEV3)**: a `restored` boolean in the mitigation form; `restored: false` or blank actions is asked again (`incomplete`).
4. **Incident commander rejects / declines**: the service is not back; work goes back to `RecordMitigation` with the commander's comment (an approver who declines rejects). Unbounded: a person drives it.
5. **Declines**: a page refused or declined = not acknowledged (goes to the backup, then escalation). `Decide` and `RecordMitigation` declined → `escalated` (the end that hands the work on), with `escalationReason` saying why. Paths: `escalated-pages-declined` (on-call rejects, backup declines), `escalated-decide-declined`. `RecordMitigation`'s decline goes the same way as `Decide`'s and shares its path (not run on its own). `ConfirmByCommander`'s decline goes the same way as its reject (tested by reject).
6. **"the engineer who acknowledged"**: forms are addressed to both roles `onCall` and `backup`; the message names who acknowledged (`responder`).
7. **Severity scale**: the source names SEV1–SEV3 without meanings; the Diagnose prompt gives short definitions (critical down / degraded / minor).
8. **Diagnose agent fails or times out**: the source is silent; nothing to decide on, so the run ends `failed` / `timedOut` (engine ends). Path `diagnose-failed` (an alert with no readable text). `timedOut` untested.
9. **Diagnosis check fails three times**: ends `checkFailed` (the root's failure; see LOG FRICTION). Path `diagnose-bound`.
10. **Postmortem cannot be drafted** (agent failed, timed out, or check failed three times): the service is already back (the goal is met), so the run ends `resolved` with `postmortemStatus: "missing"`. Path `postmortem-bound`; Postmortem `failed`/`timedOut` reach the same leaf (`PostmortemMissing`), so no separate path.
11. **Postmortem format**: the source says only "from the alert, the diagnosis and the mitigation notes"; the outcome requires one section per source and the diagnosis's severity line.

## Untested

- `Diagnose` and `Postmortem` `timedOut` routes (30m timeout).
- `Postmortem` agent `failed` (no honest input makes it fail; it goes to the same leaf as the tested `checkFailed`).
- `RecordMitigation` decline (same route as `Decide` decline) and `ConfirmByCommander` decline (same as reject).
