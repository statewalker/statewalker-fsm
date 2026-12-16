# RESULT — Incident runbook → process `Incident`

Library: `processes/Incident` (one process; composites `Page` and `Mitigation`; 12 leaves; 2 agent states `Diagnose`, `Postmortem`).
Final `validate`: `valid: Incident` (logs/25-validate.txt). All runs use the scripted stand-ins (`--agent scripted`, the default).

`FSM="node <repo>/packages/fsm-process.core/scripts/cli.mjs"`; every command is `(sleep 25; echo quit) | $FSM run Incident --library processes --param "alert=<alert>" [--param ackWindowMs=2000] --answers paths/<path>.json --home .home/<path>`.

The scripted `Diagnose` derives severity from the alert's wording: "outage" → SEV1, "degraded" → SEV2, anything else → SEV3.

| Path | alert / extra | Expected end | Actual end | Event sequence (from `inspect --history`) | Log |
|---|---|---|---|---|---|
| sev1-resolved | "API outage: 5xx on all endpoints" | resolved | ended (resolved) | acknowledged diagnosed mitigate recorded commanderNeeded restored postmortemNeeded drafted resolved | 26, 37 |
| sev2-resolved | "Checkout latency degraded" | resolved | ended (resolved) | acknowledged diagnosed mitigate recorded restored postmortemNeeded drafted resolved | 27, 38 |
| sev3-resolved | "Disk 80% on build agent" | resolved (no postmortem) | ended (resolved) | acknowledged diagnosed mitigate recorded restored postmortemSkipped resolved | 28, 39 |
| false-alarm | "Checkout latency degraded" | falseAlarm | ended (falseAlarm) | acknowledged diagnosed falseAlarm | 29, 40 |
| rediagnose-then-resolved (loop) | "Disk 80% on build agent" | resolved | ended (resolved) | acknowledged diagnosed rediagnose retryAllowed diagnosed mitigate recorded restored postmortemSkipped resolved | 30, 41 |
| rediagnose-limit-false-alarm (loop exit) | "Checkout latency degraded" | falseAlarm, 3rd rediagnose refused | ended (falseAlarm) | acknowledged diagnosed rediagnose retryAllowed diagnosed rediagnose retryAllowed diagnosed rediagnose retriesExhausted falseAlarm | 31, 42 |
| sev1-commander-rejects (loop) | "API outage: 5xx on all endpoints" | resolved | ended (resolved) | acknowledged diagnosed mitigate recorded commanderNeeded notRestored recorded commanderNeeded restored postmortemNeeded drafted resolved | 36, 43 |
| sev2-not-restored (loop) | "Checkout latency degraded" | resolved | ended (resolved) | acknowledged diagnosed mitigate recorded notRestored recorded restored postmortemNeeded drafted resolved | 33, 44 |
| backup-ack-resolved (primary times out) | "Disk 80% on build agent", ackWindowMs=2000 | resolved | ended (resolved) | ackExpired acknowledged diagnosed mitigate recorded restored postmortemSkipped resolved | 34, 45 |
| escalated (both time out) | "API outage: 5xx on all endpoints", ackWindowMs=2000 | escalated | ended (escalated) | ackExpired ackExpired escalated | 35, 46 |

There are no parallel paths: the source has no per-item or concurrent work, so no child processes.

## Attempts

- Validate: 8 (2 on the chart, expected P1 only after a P5 fix; 6 on code, all `valid` after the first code pass).
- Run: 24 (3 to get the first path green: 2 failures, an outputs check and a handler path; 4 in the first batch, 1 failure from an unchanged output; 6 in the second batch, 1 failure from an unchanged output; 10 final reruns after the last chart change, 1 of which produced no output in the parallel batch; 1 re-run of that one alone).

## Ambiguities in the source and decisions

1. **15-minute acknowledgement windows.** Modelled as a `clock` trigger on each paging leaf. The window is the root parameter `ackWindowMs` (default 900000 ms = 15 min), so tests can shorten it.
2. **"page the backup instead".** Once the backup is paged, a late acknowledgement from the primary is not accepted (their form belongs to the closed visit).
3. **"tries again, at most twice".** Read as at most two rediagnoses (three diagnoses in total). A third *rediagnose* request is refused (`retriesExhausted`) and the engineer is asked again; only mitigate or false alarm can follow. The source does not say what happens after the limit.
4. **"they say why".** The decision form has an optional `reason`. It is passed to the agent as `facts.reason` and `rediagnoseReason`. A missing reason is recorded as "(no reason given)" rather than blocking.
5. **"the engineer's own confirmation is enough".** A required boolean `serviceRestored` in the mitigation record. The source does not say what happens when the engineer or the incident commander does not confirm, so both cases loop back to `Mitigate` with the reason.
6. **"the engineer who acknowledged" / "the incident commander".** Expressed as addressee roles (`acknowledger`, `incident-commander`), and `responder` records primary or backup. There is no real identity routing in the CLI host.
7. **The three ends.** They are the root end events `resolved`, `falseAlarm` and `escalated`. `Escalate` and `Resolve` write `escalation.md` and `resolution.md`, so each end leaves a record.
8. **Notifying the engineering manager.** Represented by `escalation.md`; there is no real notification channel.
