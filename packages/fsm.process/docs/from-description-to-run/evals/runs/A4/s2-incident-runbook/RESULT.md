# RESULT: Incident runbook (on-call)

One process, `processes/Incident`, with no process code. The final full check validates, builds, proves
3 of 3 ends and passes all 19 scripted paths. The real agent's second run ended `resolved`; its first
ended `failed` and led to a prompt fix and a change of route (below).

**Not run:** the 15-minute timers. No path waits for them, so "nobody acknowledged in time" is proved
on the chart only.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `resolved` | `smoke` (SEV1), `gen-resolved-4` (SEV2), `own-sev3` (SEV3), `real-sev1` (real agent) |
| `falseAlarm` | `gen-falseAlarm-1` to `-5` |
| `escalated`, someone turns the page down or steps out | `gen-escalated-1` to `-5` |
| `escalated`, no usable diagnosis | `own-diagnosis-fails`: agent failure. By `checkFailed` (three bad drafts): chart only, the same transition target |
| `escalated`, nobody acknowledges in 15 minutes | `proof.md` only. The timer's event is the engine's; the same route from `PageBackup` to `Escalate` runs in `gen-escalated-2` and `-3` by `passedOn` |
| rediagnose, at most twice | `own-sev1-loops`: two rediagnoses, a third refused; `cases.json` pins the bound |
| commander says the service is not back | `own-sev1-loops`, `gen-resolved-2` |
| engineer's record asked again (SEV2, SEV3) | `own-postmortem-missing`, `gen-resolved-3` |
| diagnosis sent back by its check | `own-postmortem-missing` (`Diagnose:revise`) |
| postmortem sent back by its check | chart only (`Postmortem:revise`, `Postmortem:checkFailed`) |
| postmortem agent fails | `own-postmortem-missing`: still `resolved`, `postmortemStatus` "missing" |

## Real agent (step 5b)

`paths/real-sev1.json`: a SEV1 alert whose first obvious cause (a deploy) the engineer rejects, giving the
real one. Model: the `normal` tier, `claude-sonnet-5-6`.

- **Run 1: `failed`** (`logs/09-check-claude.txt`). The agent returned `diagnosed`, SEV1 and the services in one
  call and never wrote `diagnosis.md`. A missing required file is a failure of the call, so `rounds` did
  not send it back. Two fixes: both prompts now say to write the file first, and a failed diagnosis
  goes to `Escalate` instead of ending the run.
- **Run 2: `resolved`** (`logs/12-check-claude.txt`), on the expected route: diagnosed, sent back once,
  diagnosed, mitigated, confirmed by the commander, postmortem drafted. The revised diagnosis names
  `ledger-export`, says why the earlier cause no longer explains the failures, and marks the engineer's report
  as not verified. The postmortem has its three sections, takes the 14:25 and 14:27 times from the
  notes and lists what is not known.
- Differences from the stand-in: the diagnosis adds a "Suggested mitigation", which the source does not
  ask for. It is harmless and the prompt does not forbid it.
- One successful real run, on one alert. SEV2 and SEV3 were not run with the real agent.

## Owner's answers (`logs/owner-1.json`)

| question | answer |
| --- | --- |
| both rediagnoses used, still wrong | a third is refused; the engineer chooses mitigate or false alarm |
| the commander says the service is not back | back to the engineer, as often as needed |
| an engineer or the commander closes a form | escalated to the engineering manager (the owner marked this an assumption) |

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "acknowledge within 15 minutes" | turning the page down goes to the next person at once | waiting out the clock after a refusal helps nobody |
| "tries again, at most twice" | two rediagnoses, so three diagnoses in all; parameter `maxRediagnoses` | "again" counts the retries |
| ends "resolved, false alarm, or escalated" | an assistant that gives no usable diagnosis: `escalated` | no fourth end, and a live incident reaches a person. Not put to the owner |
| "the engineer's own confirmation is enough" | a yes/no field on the mitigation form, asked again until yes for SEV2 and SEV3 | one form records both |
| "SEV1 and SEV2 … postmortem" | a postmortem that cannot be drafted does not block `resolved`; `postmortemStatus` says "missing" | the service is back |
| "drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | one section per source | it makes the three sources checkable |
| "escalated to the engineering manager" | `escalation.md` is written for them | the source names no channel |
| SEV1 to SEV3 | SEV1 is the most severe | implied by the rules for each level |
| "Monitoring raises an alert" | monitoring starts the run; `alert` is required, without a default | a run must never start on a made-up alert |

"The engineer who acknowledged" may be either role, so `Decide` and `Mitigate` are addressed to both and
their message names the one who acknowledged. The form does not stop the other from answering.

## Outside resources, departures

- Monitoring: the `alert` parameter, no fake. The service: seen by people only. Paging: the form addressed
  to the role; no pager is connected.
- Departures: none.

## Contested findings

- `NO CASE` (one printed as `ERROR`) and `UNREACHED` on `PageOnCall` and `PageBackup`, `unacknowledged`:
  the event is sent by the `after` timer, whose rule must be `"when": "false"` (waits.md). No case can make it
  hold; the skill's own proof marks the step `engine`.
- `unproved` pairs: the two timers; `reask` on three approvals, which no allowed answer reaches; and
  `Diagnose:checkFailed`, `Postmortem:revise`, `Postmortem:checkFailed`, not run (table above).

## Paths taken over

`smoke`: the generator paired a SEV2 alert with the SEV1 route, so it failed (`logs/08-check.txt`). Its alert
and the engineer's text were corrected; the route is the generated one.

## Counts

`validate` runs: 2. `check.sh` runs: 12, two with the real agent (one more was refused by permissions and
never started). Two were cut short by stalled paths (`LOG.md`, Friction).

## Check summary

The final run in full: `logs/check/summary.txt`; the real run: `logs/check/summary-claude-real-sev1.txt`.

```
routes: ok (Incident 33 pairs, 15 covering routes)
cases: ok (10 table leaves, 3872 cases, 8 from cases.json)
shared static: 1 error(s), 3 warning(s)   (contested above)
dataflow: ok
proof: Incident 3/3 ends reached by events the rules send
PASS gen-escalated-1..5, gen-falseAlarm-1..5, gen-resolved-1..4 (14)
PASS own-diagnosis-fails, own-postmortem-missing, own-sev1-loops, own-sev3, smoke (5)
real: PASS real-sev1 (resolved)
```

## Sequence

From `logs/check/sequence.md`.

```mermaid
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  actor role_backup_engineer as backup engineer
  participant Incident_agent as Incident agent
  actor role_incident_commander as incident commander
  Note over Incident: Acknowledge
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Note over Incident: again: PageOnCall —passedOn→ PageBackup
  Note over Incident: Assess
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, feedback)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, affectedServices, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: Restore
  Incident->>role_on_call_engineer: Mitigate: asks record (or backup engineer)
  role_on_call_engineer-->>Incident: answers record
  Incident->>role_incident_commander: ConfirmService: asks confirmService
  role_incident_commander-->>Incident: answers confirmService
  Note over Incident: again: ConfirmService —stillDown→ Mitigate
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, postmortemDrafted
  Note over Incident: again: Acknowledge —passedOn→ Escalate
  Note over Incident: again: Assess —steppedOut→ Escalate
  Note over Incident: again: Assess —checkFailed→ Escalate
  Note over Incident: again: Assess —failed→ Escalate
  Note over Incident: again: Restore —sev2→ Postmortem
  Note over Incident: again: Restore —steppedOut→ Escalate
  Note over Incident: again: Postmortem —drafted→ Close
  Note over Incident: again: Postmortem —checkFailed→ Close
  Note over Incident: again: Postmortem —failed→ Close
```
