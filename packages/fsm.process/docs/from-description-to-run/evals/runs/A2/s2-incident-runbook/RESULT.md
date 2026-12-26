# RESULT: incident runbook as the FSM process `Incident`

One process, 10 states, no children, no code beyond the skill's stand-in player. It validates strictly, builds, every end is proved, and the smoke run and the real-agent run both end `resolved`.

## Summary of the last scripted check (`logs/check/summary.txt`, `logs/10-check.txt`)

```text
validate: ok; build: ok
routes: ok (Incident 34 pairs, 17 covering routes)
cases: ok (10 table leaves, 5957 cases, 8 from cases.json)
dataflow: ok
proof: Incident 3/3 ends reached by events the rules send
PASS  gen-escalated (escalated)
PASS  smoke (resolved)
PASS  walk-falseAlarm (falseAlarm)
PASS  walk-resolved (resolved)
```

`validate --strict` runs: 3. `check.sh` runs: 9 (2 `--mapping`, 1 `--static`, 3 full, 1 dry run, 2 real).

## Ends and loops

| end or loop | how it is shown |
| --- | --- |
| `resolved` after SEV1, with a postmortem | `smoke`, `real-rediagnose` |
| `resolved` after SEV3, no postmortem | `walk-resolved` |
| `resolved` after SEV2 | rules only: SEV2 takes `Mitigate:confirmed` (as SEV3 in `walk-resolved`) and `PostmortemRoute:due` (as SEV1 in `smoke`) |
| `resolved` with the postmortem missing | routes and rules only: no run makes the assistant fail there |
| `falseAlarm` | `walk-falseAlarm` |
| `escalated`, nobody acknowledges | `gen-escalated`, by two refusals |
| the 15-minute timers (`expired`) | **not run**: layer 1 proves the routes, which are the same as the refusals'; no path waits on a clock |
| `escalated` after an acknowledgement (`handedOver`, `checkFailed`, `failed`) | routes and rules; the first generated smoke path ran `Mitigate:handedOver` to `escalated` (`logs/05-check.txt`) |
| backup engineer acknowledges | `smoke` |
| `rediagnose`, twice, then refused (`noneLeft`) | `walk-resolved`; `rediagnose` once in `real-rediagnose`; 3 cases |
| the commander says the service is not back | `smoke`; 1 case |
| an incomplete diagnosis sent back (`revise`) | `smoke` |

Paths taken over from the generator: `smoke.json` (it ended `escalated`, not a success) and `walk-resolved.json` (it assumed a severity the stand-in does not give).

## Real agent (`logs/check/summary-claude-real-rediagnose.txt`)

`paths/real-rediagnose.json` passed its scripted dry run, then ran with `claude` twice, ending `resolved` on the expected route both times. The second run repeats the first after `severity` and `affectedServices` became required outputs.

- The loop: the engineer's objection (an unindexed query in 4.18.0, not the pool settings) went to the assistant, and the new `diagnosis.md` names that query as the cause.
- The first run's files, read against the outcomes: `diagnosis.md` has the cause, three services and SEV1, and lists its assumptions; `postmortem.md` tells the alert, the diagnosis and the mitigation, and marks what is open.
- Differences from the stand-in: the assistant also lists `orders-db` as affected, and passed the check at the first call, so `revise` ran only with the stand-in.

## Sequence

`logs/check/sequence.md` (Mermaid).

## Outside resources

| resource | in the process |
| --- | --- |
| monitoring | the start parameter `alert`, with an example as default; no fake |
| the pager | the forms of `PageOnCall` and `PageBackup`; sending a page to a phone is the host's work |
| the engineering manager | `escalation.md`, with the cause and the alert; the process does not send it |

## Owner answers (`logs/owner-1.json`)

| question | answer | where |
| --- | --- | --- |
| the commander says the service is not back | back to the engineer, then asked again | `ConfirmBack:notBack` |
| a third rediagnosis | refused; mitigate or false alarm remain | `Decide:noneLeft` |
| someone declines after the acknowledgement | escalate (the owner marks it as an assumption) | `handedOver` |
| no usable diagnosis | escalate (the owner marks it as an assumption) | `Diagnose:checkFailed`, `failed` |

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "If nobody acknowledges in time" | a refusal pages the next person at once | waiting out the 15 minutes gains nothing |
| "tries again, at most twice" | two rediagnoses after the first diagnosis, three diagnoses in all; parameter `maxRediagnoses` | the words count the further tries |
| "The engineer who acknowledged" | later forms address both engineer roles and name the one who acknowledged | an addressee is fixed in the chart; the form does not stop the other engineer from answering |
| "the engineer's own confirmation is enough" | a field `serviceBack` in the mitigation form; asked again until it is true | the incident is not resolved while the service is down |
| "a severity from SEV1 to SEV3" | SEV1 is the most severe | step 4 asks most of SEV1; the source defines no levels |
| "the assistant drafts `postmortem.md`" | if it cannot, the incident still ends `resolved`, with `postmortem` = `missing` | the service is back; the variable keeps the debt visible |
| "the incident is escalated to the engineering manager" | `escalation.md` is composed | the manager needs the alert and the cause |

## Departures

None changes a route. Paging and telling the manager are outside actions the engine does not take (see Outside resources).

## Contested findings

- `logs/check/shared-static.txt`: `NO CASE` and `UNREACHED` for `PageOnCall.expired` and `PageBackup.expired`. The rule is `"when": "false"` because the `after` timer sends the event, as the skill's `waits.md` prescribes.
- "not generated" lines of the shared generator: its limit (it cannot build a diagnosis passing the check), not a fault of the chart.
- Pairs listed as `unproved`: each is on a covering route, and its event is sent by a rule case or the engine.
