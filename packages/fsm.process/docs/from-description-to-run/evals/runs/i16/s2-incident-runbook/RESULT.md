# RESULT — Incident runbook (on-call)

## Runs

`logs/check/summary.txt` (scripted, every path):

```
PASS       declines (escalated)
PASS       diagnosis-bound (checkFailed)
PASS       false-alarm (falseAlarm)
PASS       nobody-acks (escalated)
PASS       postmortem-bound (resolved)
PASS       sev1-commander-rejects (resolved)
PASS       sev2-rediagnose (resolved)
PASS       sev3-backup (resolved)
```

No `AMBIGUOUS`, no `MAPPING.md lacks`.

`logs/check/summary-claude-real-sev1.txt` (real agent):

```
PASS       real-sev1 (resolved)
  agent    agent.Diagnose.1.json: claude
  agent    agent.Diagnose.2.json: claude
  agent    agent.Postmortem.1.json: claude
```

Counts: `validate` run on its own 2 times (1: P1/A3 only, as step 2 expects; 2: `valid: Incident`); `check.sh` run 4 times (2 full scripted — the first with 2 FAILs from my own path-file mistakes —, 1 scripted dry run of `real-sev1`, 1 with `claude`). Each `check.sh` also validates.

## Paths and what each shows

| path | end | shows |
| --- | --- | --- |
| sev1-commander-rejects | resolved | SEV1: commander rejects once (loop `notRestored` → `Mitigate`, reason shown in the re-opened form), then confirms; postmortem check fails once (`revise`) |
| sev3-backup | resolved | on-call window passes (`ackWindowMs: 1000`), backup acknowledges and is named in later forms; SEV3: no commander, no postmortem |
| sev2-rediagnose | resolved | diagnosis check wrong once; rediagnose twice with the same reason (round twice), the third refused (`noRoundsLeft`, bound); engineer says "not back" once (`notBack`); SEV2: no commander, postmortem |
| false-alarm | falseAlarm | rediagnose without a reason twice (`noReason`, asked until given), then false alarm |
| nobody-acks | escalated | both windows pass; escalation.md says why |
| declines | escalated | on-call declines the page (→ backup), backup declines Decide → escalated, `status: "declined"` |
| diagnosis-bound | checkFailed | diagnosis check bound: three invalid severities |
| postmortem-bound | resolved | postmortem check bound → `PostmortemMissing`, `notDone: "postmortem"` |
| real-sev1 (claude) | resolved | real agent, rediagnose loop driven by the engineer's reason |

Declines not given a path of their own (all go to `Escalate`, as `declines` shows): backup declining the page (`PageBackup:declined` → `Unacknowledged`), `Mitigate` declined, `Commander` declined. Engine `failed`/`timedOut` of `Diagnose` and `Postmortem`: no path (nothing honest makes the agent fail: the alert is a required text parameter); `timedOut` routes listed, untested.

## Real agent (step 5b)

`paths/real-sev1.json`, ended `resolved` as expected, route as the stand-in's. Loop taken: the engineer's `rediagnose` ("checkout-api pods are healthy; the CDN edge … List cdn-edge as an affected service."). The second `diagnosis.md` names cdn-edge as cause and affected service, keeps SEV1 (`severity: "SEV1"`), and marks the edge fault as coming from the engineer's feedback and its root cause as an assumption — as the prompt asks. `postmortem.md` has Alert, Diagnosis, Mitigation sections drawn from the three inputs, with assumptions marked. Differences from the stand-in: richer text, a title line of its own; no format send-back needed (the diagnosis/postmortem format checks are rules no honest input breaks, so their loops — `diagnosis-bound`, `postmortem-bound`, the wrong-once revisions — are stand-in-only, untested by the real agent). No fake mechanics to leak: no fixture.

## Outside resources

| resource | how | fake |
| --- | --- | --- |
| the monitoring alert | start parameter `alert` (text) | none needed (the text is the input) |
| the engineering manager | `Escalate` writes `escalation.md` (what would be sent) | none |
| the engineer's fix | done outside the run, recorded by the `Mitigate` form | none |

## Ambiguities and decisions

- "at most twice" (rediagnose): two retries, three diagnoses in all; a third request gets `noRoundsLeft` and the same form with a note.
- "they say why": a rediagnose without a reason is re-asked (`noReason`).
- An engineer declining a page = not acknowledging (pages the backup / escalates). Declines of Decide, Mitigate, Commander go to `escalated` (the non-success end handing work on), `status: "declined"` (assumed; the source is silent).
- The engineer's "own confirmation" is a `serviceBack` field of the Mitigate form for every severity; `serviceBack: false` re-asks the form (assumed: the engineer goes on working).
- The commander rejecting = service not back: back to `Mitigate` with the commander's comment (the source is silent on this case).
- The engineer who acknowledged: `Decide`, `Mitigate` are addressed to both roles `onCall`, `backup`; `responder`/`answeredBy` from the acknowledging trigger name who in the form messages.
- Diagnosis fails its format check three times, or the agent fails/times out: the run ends on `checkFailed`/`failed`/`timedOut` (the source gives no end for it).
- Postmortem failing after the service is back: the goal is met, so on to `resolved` with `notDone: "postmortem"`.
- Severity scale (SEV1 outage/data loss, SEV2 degraded user-facing, SEV3 internal/minor) is my reading for the prompt; the source only names the range.
- Postmortem sections (Alert, Diagnosis, Mitigation) follow the three inputs the source names.
- Senders `(assumed)`: none beyond the Cast; clock/check/decision events are the engine's.
