# RESULT

**Not every path passed (`verified` = false).** Four paths fail on one defect in `processes/IncidentResponse/process.fsm.json`: when the on-call engineer is not reached, the backup branch fails instead of running, so the run ends `failed` instead of `escalated`. Do not use the library until this is fixed.

## Check

`logs/check/summary.txt`:

```text
MAPPING.md: ok
routes: ok (IncidentResponse 52 pairs, 22 covering routes; 12 ms)
cases: ok (12 table leaves, 11394 cases, 0 from cases.json; 699 ms)
  paths-needed: 12 crossings, 12 covered, 0 no path checks; keep 3 of 15 paths: happy, real-happy, real-rediagnose
PASS       commander-declines (resolved)
PASS       commander-repeat (resolved)
PASS       decide-declined (escalated)
PASS       diagnosis-unusable (checkFailed)
FAIL       engineers-unreached (expected escalated, got failed)
PASS       false-alarm (falseAlarm)
PASS       happy (resolved)
FAIL       manager-unreached (root/PageBackup failed on a code error (outputs): declared outputs did not change: event;route PageBackup:unreached: not found;route Escalate:notSent: not found)
PASS       mitigate-declined (escalated)
FAIL       pages-declined (expected escalated, got failed)
PASS       postmortem-unusable (checkFailed)
PASS       rediagnose-repeat (resolved)
FAIL       windows-expire (expected escalated, got failed)
AMBIGUOUS  happy: its checks also pass on commander-declines, commander-repeat (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  IncidentResponse: 26 of 52 pair(s) no path's trace takes, each on a covering route: PageOnCall:revise, PageOnCall:failed, PageOnCall:timedOut, PageBackup:sent, PageBackup:notSent, PageBackup:unreached, PageBackup:revise, PageBackup:timedOut, Diagnose:failed, Diagnose:timedOut, AcknowledgeBackup:acknowledged, AcknowledgeBackup:expired …
```

## Failing paths

| path | result | cause |
| --- | --- | --- |
| `engineers-unreached` | `FAIL engineers-unreached (expected escalated, got failed)` | PageBackup's first visit returns event notSent, the value PageOnCall left, so the outputs check fails it: declared outputs did not change: event |
| `manager-unreached` | `FAIL manager-unreached (root/PageBackup failed on a code error (outputs): declared outputs did not change: event;route PageBackup:unreached: not found;route Escalate:notSent: not found)` | PageBackup's first visit returns event notSent, the value PageOnCall left, so it fails before Escalate is reached |
| `pages-declined` | `FAIL pages-declined (expected escalated, got failed)` | PageBackup's first visit returns event sent, the value PageOnCall left: declared outputs did not change: event |
| `windows-expire` | `FAIL windows-expire (expected escalated, got failed)` | PageBackup's first visit returns event sent, the value PageOnCall left: declared outputs did not change: event |
| `happy` | `AMBIGUOUS happy: its checks also pass on commander-declines, commander-repeat` | A paths fault, after the chart fix: out/paths/happy.json has no visits or negated step ruling out the extra ConfirmService/Mitigate loop |

Verify's diagnosis (fault: chart), not applied:

> Defect in processes/IncidentResponse/process.fsm.json: PageBackup and Escalate declare the output variable `event` as required, so a first visit that returns the value an earlier state left (PageBackup after PageOnCall, Escalate after PageBackup) fails the engine's outputs check. Edit both states: change the entry {"name": "event", ...} under outputs.variables to include "required": false. After that, add "visits": {"Mitigate": 1, "ConfirmService": 1} to out/paths/happy.json to clear the AMBIGUOUS line.

## Paths and ends

| path | end |
| --- | --- |
| `commander-declines` | `resolved` |
| `commander-repeat` | `resolved` |
| `decide-declined` | `escalated` |
| `diagnosis-unusable` | `checkFailed` |
| `engineers-unreached` | FAIL: `failed` (expected `escalated`) |
| `false-alarm` | `falseAlarm` |
| `happy` | `resolved` |
| `manager-unreached` | FAIL: `PageBackup` failed on the outputs check; its routes were not found |
| `mitigate-declined` | `escalated` |
| `pages-declined` | FAIL: `failed` (expected `escalated`) |
| `postmortem-unusable` | `checkFailed` |
| `rediagnose-repeat` | `resolved` |
| `windows-expire` | FAIL: `failed` (expected `escalated`) |
| `real-happy` | not run (needs a real agent) |
| `real-rediagnose` | not run (needs a real agent) |

`happy` passes but is ambiguous: its checks also match `commander-declines` and `commander-repeat`.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| cast:who-pages | Who pages the on-call engineer and the backup, and escalates to the engineering manager: an automated paging service, the AI assistant, or a person? | An automated paging service. This is practice, not text: the text only says "Page the on-call engineer", but alert paging, the 15-minute timeout and escalation are normally automated. The text gives the AI assistant only the diagnosis and the postmortem draft. | fact | expert |
| outside:monitoring-alert | How does the run get the alert from monitoring: is it handed to the run at start, or does the run fetch it from monitoring? | Handed to the run as an input file at start. The text says only "When monitoring raises an alert", so the alert already exists when the runbook begins, and this is the simplest choice. | assume | expert |
| outside:paging-access | How are pages sent, and how does an acknowledgement reach the run? | An agent sends each page with a paging command named by a parameter; the acknowledgement arrives as an event to the run. The text does not name a paging system, and this lets pages go out at once and the 15-minute limit be applied without a person relaying them. | assume | expert |
| outside:escalation-notice | Does escalating send the engineering manager a message from the run, and how? | Page the manager through the same paging command, without waiting for an acknowledgement. The paging is practice, not text: an escalation nobody is told about is not an escalation. Not waiting follows from the text: "the incident is escalated to the engineering manager and the runbook stops there". | fact | expert |
| states:bound:PageOnCall | How many times may the run try to send a page (to the on-call engineer, the backup engineer or the engineering manager) that does not go out, until the work ends as failed? | 3. The text sets no limit; a few quick retries are enough, and more would only delay reaching someone. If the choice is available, a page to the on-call engineer or the backup that still does not go out should count as not acknowledged and move to the next person, because the text says "If nobody acknowledges in time, page the backup engineer instead". | assume | expert |
| states:decline:PageOnCall | When a paged engineer answers that they cannot take the incident, does the runbook move on at once or wait out the 15 minutes? | Move on at once, as if the page was not acknowledged. This is practice, not text: the 15 minutes is a limit on waiting for an answer, and once the engineer has said no, waiting longer only prolongs the incident. | fact | expert |
| states:bound:Diagnose | How many times may the assistant try to write a complete diagnosis.md, before the engineer sees it, until the work ends as failed? | 3. The text sets no limit on attempts before the engineer sees the diagnosis; 3 is sensible when time matters. These attempts are separate from the two rediagnoses the engineer may ask for. | assume | expert |
| states:rediagnose-exhausted:Decide | What can the engineer do when the diagnosis is still wrong after the assistant has tried again twice? | Choose only mitigate or false alarm. The text allows rediagnose "at most twice", which leaves the other two of the three choices, and it describes escalation only for unacknowledged pages. The engineer can still mitigate from their own understanding of the problem. | fact | expert |
| states:decline-after:Decide | How does the incident end when the engineer who acknowledged steps back later, while deciding or mitigating? | Escalated, to the engineering manager. The text does not describe an engineer stepping back, but it settles the possible ends: "The incident ends as resolved, false alarm, or escalated." Abandoned is not one of them, and of the three only escalated fits an unresolved incident with nobody working on it. | fact | expert |
| states:decline-after:ConfirmService | What happens when the incident commander does not confirm that the service is back? | The incident goes back to the engineer to mitigate again, and the commander is then asked to confirm again. This is practice, not text: the text says "the incident commander must confirm the service is back", so without that the mitigation is not finished, and notConfirmed is not one of the ends the text lists. | fact | expert |
| states:bound:Postmortem | How many times may the assistant try to write a complete postmortem.md until the work ends as failed? | 3. The text sets no limit; this is a draft from material that already exists, so 3 attempts are enough. | assume | expert |

No question is left open.

Every `assume` row above is an assumption of the result; its reason is in its answer.

## Outside resources and fakes

- Paging (the pages to the on-call engineer, the backup and the manager; the command is the `pageCommand` parameter): fake `fixtures/bin/page`, with variants `fixtures/bin/page-all-down` and `fixtures/bin/page-engineers-down`. Acknowledgements, refusals and timeouts are supplied by the paths.
- Monitoring: no call is made; the alert is the run's `alert` input. `fixtures/` holds no alert files.

## Ambiguities of the source and decisions

- Who pages: an automated paging service, driven by an agent running a command.
- A page that does not go out: 3 tries, then the next person (engineers) or `failed` (manager). The text sets no limit.
- A paged engineer who says no: treated at once as not acknowledged.
- A third rediagnosis: not offered; only mitigate or false alarm.
- An engineer stepping back after acknowledging: escalated.
- The commander not confirming: back to mitigation, with no bound on how often.
- Attempts at `diagnosis.md` and `postmortem.md`: 3 each, then `checkFailed`.
- How the manager is told: a page, with no acknowledgement awaited.

## Verification layers

- Routes: `routes: ok (IncidentResponse 52 pairs, 22 covering routes; 13 traces replayed; 22 ms)` Findings: `unproved  IncidentResponse: 26 pair(s) no path's trace takes (on the covering routes): PageOnCall:revise, PageOnCall:failed, PageOnCall:timedOut, PageBackup:sent, PageBackup:notSent, PageBackup:unreached, PageBackup:revise, PageBackup:timedOut, Diagnose:failed, Diagnose:timedOut, AcknowledgeBackup:acknowledged, AcknowledgeBackup:expired …`
- Rules: `cases: ok (12 table leaves, 11394 cases, 0 from cases.json; 675 ms)` No findings.
- Data-flow crossings: `paths-needed: 12 crossings, 12 covered, 0 no path checks; keep 3 of 15 paths: happy, real-happy, real-rediagnose` No `NEEDED` crossing is left.

Agents: measured only by real-* runs.

## Sequence

```mermaid
%% IncidentResponse
sequenceDiagram
  participant IncidentResponse as IncidentResponse
  participant IncidentResponse_agent as IncidentResponse agent
  actor Person
  IncidentResponse->>IncidentResponse_agent: PageOnCall (alert, onCallPageFailures, pageCommand)
  IncidentResponse_agent-->>IncidentResponse: PageOnCall_rounds, ackDeadline, onCallPageExit, onCallPageFailures, onCallPagedAt
  IncidentResponse->>Person: AcknowledgeOnCall: asks acknowledgeOnCall
  Person-->>IncidentResponse: answers acknowledgeOnCall
  IncidentResponse->>IncidentResponse_agent: PageBackup (alert, backupPageFailures, pageCommand)
  IncidentResponse_agent-->>IncidentResponse: PageBackup_rounds, ackDeadline, backupPageExit, backupPageFailures, backupPagedAt
  IncidentResponse->>IncidentResponse_agent: Diagnose (alert, rediagnoseReason)
  IncidentResponse_agent-->>IncidentResponse: Diagnose_rounds, affectedServices, probableCause, severity
  IncidentResponse->>Person: AcknowledgeBackup: asks acknowledgeBackup
  Person-->>IncidentResponse: answers acknowledgeBackup
  IncidentResponse->>IncidentResponse_agent: Escalate (acknowledgedBy, alert, managerPageFailures, pageCommand)
  IncidentResponse_agent-->>IncidentResponse: Escalate_rounds, escalatedTo, managerPageExit, managerPageFailures, status
  IncidentResponse->>Person: Decide: asks decide
  Person-->>IncidentResponse: answers decide
  IncidentResponse->>Person: Mitigate: asks mitigate
  Person-->>IncidentResponse: answers mitigate
  IncidentResponse->>Person: ConfirmService: asks confirmService
  Person-->>IncidentResponse: answers confirmService
  IncidentResponse->>IncidentResponse_agent: Postmortem (diagnosis.md, alert, mitigationNotes, severity)
  IncidentResponse_agent-->>IncidentResponse: Postmortem_rounds, alertSection, diagnosisSection, mitigationSection
  Note over IncidentResponse: again: AcknowledgeOnCall —expired→ PageBackup
  Note over IncidentResponse: again: AcknowledgeOnCall —declined→ PageBackup
  Note over IncidentResponse: again: AcknowledgeBackup —acknowledged→ Diagnose
  Note over IncidentResponse: again: AcknowledgeBackup —expired→ Escalate
  Note over IncidentResponse: again: AcknowledgeBackup —declined→ Escalate
  Note over IncidentResponse: again: Decide —rediagnose→ Diagnose
  Note over IncidentResponse: again: Decide —declined→ Escalate
  Note over IncidentResponse: again: Mitigate —declined→ Escalate
  Note over IncidentResponse: again: ConfirmService —confirmed→ Postmortem
  Note over IncidentResponse: again: ConfirmService —sendBack→ Mitigate
  Note over IncidentResponse: again: ConfirmService —declined→ Mitigate
```

## Coverage

Pairs that `logs/coverage.json` lists as `untaken` (`IncidentResponse/` omitted). It gives no reasons of its own; those below are read from the path results.

| pair | why |
| --- | --- |
| `PageOnCall:unreached` | a failure of the paging system; the paths meant to give it fail on the defect |
| `PageOnCall:notSent` | same as above |
| `AcknowledgeOnCall:expired` | blocked: what follows is `PageBackup`, which fails on the defect |
| `AcknowledgeOnCall:declined` | blocked: what follows is `PageBackup`, which fails on the defect |
| `PageBackup:sent` | blocked by the defect |
| `PageBackup:unreached` | blocked by the defect |
| `PageBackup:notSent` | blocked by the defect |
| `AcknowledgeBackup:expired` | blocked: needs `PageBackup` to succeed |
| `AcknowledgeBackup:acknowledged` | blocked: needs `PageBackup` to succeed |
| `AcknowledgeBackup:declined` | blocked: needs `PageBackup` to succeed |
| `RouteBySeverity:resolved` | gap to fill: no path takes the SEV3 route |
| `Escalate:failed` | manager paging failing three times (a failure of the paging system); no passing path takes it |
| `Escalate:notSent` | same; `manager-unreached` expects it but fails earlier |

The summary counts 26 of 52 pairs as `unproved`: it also includes pairs such as `revise`, `failed` and `timedOut` that `coverage.json` does not list.

## Library

Tables only: 12 table leaves, 30 rules, no code.

- `IncidentResponse`: 12 table leaves, 30 rules; `${}` 13, `spawn` 0, `write` 2; agent states by tier: small 3, normal 2; by effort: low 3, medium 2.

## Departures

None: the tables express the whole source.

## Untested

- The whole backup-engineer branch (paging, acknowledgement, escalation from it), manager-paging failures and the SEV3 route.
- How real agents behave: neither `real-happy` nor `real-rediagnose` was run.
- A real paging system and real monitoring.

## Next step

1. Fix the defect (`"required": false` on the `event` output variable of `PageBackup` and `Escalate`), add the `visits` to `paths/happy.json`, and run the check again.
2. Then run with the real agent: `check.sh <work> claude real-happy` (and `real-rediagnose`).

## Files

- `MAPPING.md`
- `RESULT.md`
- `fixtures/.server/page-all-down.sh`
- `fixtures/.server/page-engineers-down.sh`
- `fixtures/.server/page.sh`
- `fixtures/bin/page`
- `fixtures/bin/page-all-down`
- `fixtures/bin/page-engineers-down`
- `logs/chart-texts.json`
- `logs/check/build.txt`
- `logs/check/commander-declines.trace.json`
- `logs/check/commander-declines.txt`
- `logs/check/commander-repeat.trace.json`
- `logs/check/commander-repeat.txt`
- `logs/check/decide-declined.trace.json`
- `logs/check/decide-declined.txt`
- `logs/check/diagnosis-unusable.trace.json`
- `logs/check/diagnosis-unusable.txt`
- `logs/check/engineers-unreached.trace.json`
- `logs/check/engineers-unreached.txt`
- `logs/check/exit.txt`
- `logs/check/false-alarm.trace.json`
- `logs/check/false-alarm.txt`
- `logs/check/happy.trace.json`
- `logs/check/happy.txt`
- `logs/check/manager-unreached.trace.json`
- `logs/check/manager-unreached.txt`
- `logs/check/mitigate-declined.trace.json`
- `logs/check/mitigate-declined.txt`
- `logs/check/pages-declined.trace.json`
- `logs/check/pages-declined.txt`
- `logs/check/paths-needed.json`
- `logs/check/postmortem-unusable.trace.json`
- `logs/check/postmortem-unusable.txt`
- `logs/check/rediagnose-repeat.trace.json`
- `logs/check/rediagnose-repeat.txt`
- `logs/check/routes.json`
- `logs/check/run.txt`
- `logs/check/summary.txt`
- `logs/check/validate.txt`
- `logs/check/windows-expire.trace.json`
- `logs/check/windows-expire.txt`
- `logs/coverage.json`
- `logs/layers.txt`
- `logs/mapping.txt`
- `logs/merge.json`
- `logs/residue.json`
- `logs/size.json`
- `logs/validate.txt`
- `paths/commander-declines.json`
- `paths/commander-repeat.json`
- `paths/decide-declined.json`
- `paths/diagnosis-unusable.json`
- `paths/engineers-unreached.json`
- `paths/false-alarm.json`
- `paths/happy.json`
- `paths/manager-unreached.json`
- `paths/mitigate-declined.json`
- `paths/pages-declined.json`
- `paths/postmortem-unusable.json`
- `paths/real-happy.json`
- `paths/real-rediagnose.json`
- `paths/rediagnose-repeat.json`
- `paths/windows-expire.json`
- `processes/IncidentResponse/lib/standins.ts`
- `processes/IncidentResponse/process.fsm.json`
- `processes/IncidentResponse/process.json`
- `processes/IncidentResponse/prompts/Diagnose.md`
- `processes/IncidentResponse/prompts/Escalate.md`
- `processes/IncidentResponse/prompts/PageBackup.md`
- `processes/IncidentResponse/prompts/PageOnCall.md`
- `processes/IncidentResponse/prompts/Postmortem.md`
- `processes/IncidentResponse/scripted/index.ts`
- `processes/IncidentResponse/scripted/standins.json`
