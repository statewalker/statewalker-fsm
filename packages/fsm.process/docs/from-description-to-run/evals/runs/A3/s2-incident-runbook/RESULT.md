# RESULT: incident runbook

`processes/IncidentRunbook` is one process: 11 leaves, two agent states, no code. It validates strictly and builds. All 14 scripted paths pass, and the real-agent run ended `resolved`, as expected. The 15-minute timers were not run; only the static route layer shows them.

## Checks

| check | result |
| --- | --- |
| `validate --strict` | 2 runs: the first with only the missing prompts of step 2, the second `valid:` with no warnings |
| `check.sh` | 6 runs: `--mapping`, `--static`, full, three named paths, real agent, full |
| last full check (`logs/check/summary.txt`, `logs/08-check.txt`) | validate, build, routes, cases, dataflow ok; proof 3/3 ends; 14 of 14 paths PASS; 2 `NO CASE` lines contested below |
| real agent (`logs/check/summary-claude-real-main.txt`) | PASS `real-main` (`resolved`), three agent calls, all by claude |
| sequence diagram | `logs/check/sequence.md` (Mermaid) |

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `resolved`, SEV1, with a postmortem | `smoke`, `real-main` |
| `resolved`, SEV2, with a postmortem | `gen-resolved-2`; `unaided` (no diagnosis) |
| `resolved`, SEV3, no postmortem | `gen-resolved-1` |
| `falseAlarm` | `gen-falseAlarm-1` to `-5` (`-5`: without a diagnosis) |
| `escalated`: both engineers decline the page | `gen-escalated-2`, `-3` |
| `escalated`: declined after the acknowledgement | `gen-escalated-1`, `-4`, `-5` |
| loop: rediagnose | `smoke`, `real-main`, `gen-falseAlarm-2`; its bound by a rule case in `cases.json` (a third one is asked again) |
| loop: the commander says the service is not back | `smoke`, `real-main` |
| loop: SEV2/SEV3 without the engineer's confirmation is asked again | `gen-resolved-1`, `unaided` |
| **nobody acknowledges within 15 minutes** (`unanswered`, both pages) | **not run.** The route layer shows where the timer's event leads: the same targets as the declines, which are run |
| `Diagnose:failed`; `Postmortem:revise`, `failed`, `checkFailed`; `DecideUnaided:gaveUp` | not run: routes only. `failed` in `Diagnose` leads where `checkFailed` does, which `unaided` runs |

`proof.md` proves `escalated` through the two declines, not through the timers.

## The real run

`real-main` took the planned route: rediagnose once, the commander's refusal once, then the postmortem.

- **First diagnosis:** blamed the 13:58 release, on timing alone, SEV1. The path's engineer rejected it (the release was rolled back without effect; the database pool was full).
- **Second diagnosis:** named the full connection pool, ruled the release out, added the payments database to the affected services, and marked its inferences as assumptions.
- **Postmortem:** has the three sections, states who confirmed, and lists where the diagnosis and the notes disagree and what is not known.
- **Differences from the stand-in:** the agent's diagnosis also suggests actions, which the source does not ask for. It is harmless, and left as is.
- **A limit seen:** the postmortem does not mention that the commander first refused. The source names only the alert, the diagnosis and the mitigation notes as its inputs, so the comment is not passed to it.

## Owner's answers

| question | answer | in the process |
| --- | --- | --- |
| `rediagnose-limit` | after two rediagnoses, only mitigate or false alarm | `Decide` asks a third one again; the field says it is no longer available |
| `commander-refuses` | back to the engineer with the comment, no limit | `ConfirmService:notBack` to `Mitigate` |
| `engineer-gives-up` | escalate | `gaveUp` to `Escalate` |
| `assistant-fails` | the engineer decides without a diagnosis and sets the severity | `DecideUnaided` |

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "If nobody acknowledges in time" | declining the page counts as not acknowledging, at once | waiting out the 15 minutes would only lose time |
| "tries again, at most twice" | three diagnoses in all; the limit is the parameter `maxRediagnoses` (2) | "again" counts the retries |
| "chooses … *false alarm*" | the engineer's choice ends the run, with no file written | nothing more is asked |
| "the engineer's own confirmation is enough" | a tick box in the form that records the work; without it the form is asked again | one act of one person |
| nothing on a failed postmortem | the incident still ends `resolved`, with `postmortemStatus` = `missing` | the service is back; the gap stays visible |
| nothing on the postmortem's form | three sections: Alert, Diagnosis, Mitigation | its three named sources |
| nothing on checking the agent's files | three attempts for each agent state | a loop without a person must be bounded |
| "escalated to the engineering manager" | a file `escalation.md` with the cause, the alert and the severity if known | the manager needs something to act on |
| nothing on time limits after the acknowledgement | none | the source sets one only for the page |

"The engineer who acknowledged" is addressed as either role (on-call or backup), with the one meant named in the form's text: a form's roles are fixed in the chart.

## Outside resources

No fakes were needed. Monitoring is the start parameter `alert`. The page is the form itself: delivering it to a phone is the host's work. The broken service is handled by the engineer, who reports back in a form.

## Paths taken over or written

- `smoke.json`: taken over. The generated one confirmed the service at `Mitigate`, but its stand-in diagnosis was SEV1, which needs the commander.
- `unaided.json`: written by hand, against the skill's advice, because no generated path mitigates without a diagnosis.
- `real-main.json`: the smoke path with a fuller alert.

## Departures

None from the source: every rule is in a table.

## Contested

- `NO CASE` and `unreached` on `PageOnCall:unanswered` and `PageBackup:unanswered` (shared checker): the timer sends this event and its rule is `"when": "false"`, exactly as `reference/waits.md` prescribes. No case can make it hold.
- `unproved` pairs `PageOnCall:reask`, `PageBackup:reask`, `ConfirmService:reask`: these forms' rules take every answer the form allows, so the engine's re-ask never fires.
