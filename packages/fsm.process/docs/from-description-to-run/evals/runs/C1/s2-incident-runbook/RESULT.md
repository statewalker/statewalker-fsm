# RESULT: Incident runbook (on-call)

The Reviewer accepted the library. The Designer ran the check script five times (four while designing, one after the review's fix); each run includes `validate --strict`, and no other validate run was made. The last run has no hard fault and one advisory finding, contested below.

## Processes

- **`IncidentRunbook`** (the only process; it spawns none) takes one alert, its parameter `alert`, from the page to an end.
  - `PageOnCall`, `PageBackup`: page an engineer and wait 15 minutes for the acknowledgement.
  - `Escalate`: writes `escalation.md` for the engineering manager.
  - `Diagnose` (assistant): writes `diagnosis.md` and returns `severity`.
  - `Decide`: the engineer chooses mitigate, false alarm or rediagnose.
  - `Mitigate`: the engineer records what they did and whether the service is back, once per round.
  - `CheckSeverity`: routes on the severity and on the engineer's confirmation.
  - `ConfirmService`: the incident commander confirms a SEV1 service is back.
  - `DraftPostmortem` (assistant): drafts `postmortem.md` for SEV1 and SEV2.
- Ends in the source's words: `resolved`, `falseAlarm`, `escalated`. Engine ends: `failed` (the assistant could not work) and `checkFailed` (its output broke the check three times).

## Owner answers

| question | answer | honoured by |
| --- | --- | --- |
| q1 | After two rediagnoses the engineer must choose mitigate or false alarm: at most three diagnoses. A real problem still wrongly diagnosed is mitigated on their own judgement. | `Decide`: `rediagnose` counts in `rediagnoses`; with 2 used, `noneLeft` asks again; the form's message says so |
| q2 | When the service is not back, the same engineer mitigates again, with no limit on rounds; every round's notes are kept and feed the postmortem. | `notBack` from `CheckSeverity` (SEV2, SEV3) and `ConfirmService` (SEV1) to `Mitigate`; `recorded` adds a `### Round <n>` section to `mitigationNotes`; `DraftPostmortem`'s rule requires every round, with text. "The same engineer" is only named: see Departures |
| q3 | An explicit decline of a page moves on at once. | `declined` from `PageOnCall` to `PageBackup`, and from `PageBackup` to `Escalate` |
| q4 (accepted as an assumption) | After the acknowledgement there is no deadline, and a decline asks the same person again. | `declined` from `Decide`, `Mitigate` and `ConfirmService` back to the same state; no timer on them |

## Ambiguities and decisions

- **"If nobody acknowledges in time"**: "nobody" is the on-call engineer, the only person paged by then.
- **A late acknowledgement**: does not count once the backup is paged ("instead"); the first page has closed.
- **"The engineer" in step 4**: the one who acknowledged, as step 3 says.
- **Which severity rules**: that of the latest `diagnosis.md`. An engineer who disagrees asks for a rediagnosis.
- **What SEV1 to SEV3 mean**: the source gives no criteria. The prompt says only that SEV1 is the most severe (assumed from its stricter confirmation).
- **SEV1 and the engineer's own word**: never enough; the commander is asked whatever the engineer states.
- **When the incident is resolved**: for SEV1 and SEV2 only after the postmortem draft. Nobody reviews the draft, as the source asks for none.
- **A rediagnose without a reason, or blank notes**: asked again, as the source requires both.
- **The assistant fails**: the run ends `failed` or `checkFailed`, not `resolved`, even when only the postmortem is missing. The diagnosis and the notes are kept. The bound of three calls is the library's, not the source's.
- **How the manager is told, how a page is sent**: no channel is named. `escalation.md` is the handover, and the form is the page.

## Outside resources

None needs a fake, so there is no `fixtures/`. Monitoring only starts the run, with `alert` (a sample is in `processes/cases.json`). The engineer repairs the affected services outside the run. A real paging or notification channel is for the host to connect.

## Departures

- **Who may answer `Decide` and `Mitigate`**: a table cannot address a form to whoever answered an earlier one. Both forms are open to the on-call and the backup engineer, and the message names the one who acknowledged.
- **The 15 minutes**: the page form's own deadline, fixed in the chart, not a start parameter.
- **`rediagnose` after the second one**: stays in the form's list, as a form keeps its schema; it is refused with `noneLeft`.

## Findings left

- **Contested**: `smoke-IncidentRunbook-falseAlarm` fails its route check (`Decide:noneLeft: not found after Diagnose`). The generated route wants `noneLeft` on the first visit to `Decide`, but it needs two rediagnoses first. The run itself ends `falseAlarm`. The Reviewer agrees that it is no defect of the library.
- **Fixed after the review**: a postmortem with bare `### Round <n>` headings passed the check. `DraftPostmortem`'s `resolved` rule now refuses a round heading with no text under it. The Reviewer has not seen this change.
- **Note**: the check lists nine data crossings as `NEEDED` (no path checks the value where it is used). This run writes no hand paths, so they stay open; the data-flow layer passes.

## Untested

- **The real agent**: no `real-*` path was run. Whether a diagnosis is right, its severity fits, or a postmortem is faithful to the notes is not checked; the rules check form only.
- **Routes that no final smoke path runs**; the static layers cover them:
  - `ConfirmService` and the SEV1 route;
  - the `notBack` loops, so notes of several rounds;
  - `DraftPostmortem`: it ran to `resolved` once, for SEV2, on a temporary stand-in and before the rule changed after the review;
  - the rediagnose loop and its bound: the Reviewer reports running it on a throwaway copy, where a third rediagnose was refused.
- **The 15-minute expiry**: the escalation smoke path declines both pages; no run waited out a deadline.
- **Who answers**: smoke answers come from one generic user, so the roles on the forms are not exercised.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (IncidentRunbook 35 pairs, 18 covering routes)
cases: ok (9 table leaves, 2817 cases, 0 from cases.json)
paths-needed: 9 crossings, 9 no path checks
dataflow: ok (22 required reads checked on every route)
smoke: 4 path(s) generated: smoke-IncidentRunbook-resolved, smoke-IncidentRunbook-checkFailed, smoke-IncidentRunbook-escalated, smoke-IncidentRunbook-falseAlarm
  NEEDED      IncidentRunbook: var acknowledgedBy (PageOnCall, PageBackup → Decide, Mitigate): no path checks it where it is used
  NEEDED      IncidentRunbook: var rediagnoses (PageOnCall, PageBackup, Decide → Decide): no path checks it where it is used
  NEEDED      IncidentRunbook: var severity (Diagnose → Mitigate, CheckSeverity): no path checks it where it is used
  NEEDED      IncidentRunbook: var mitigationNotes (Decide, Mitigate → Mitigate, ConfirmService, DraftPostmortem): no path checks it where it is used
  NEEDED      IncidentRunbook: var mitigationRounds (Decide, Mitigate → Mitigate): no path checks it where it is used
  NEEDED      IncidentRunbook: var commanderNote (Decide, ConfirmService → Mitigate): no path checks it where it is used
  NEEDED      IncidentRunbook: var rediagnosisReason (Decide → Diagnose): no path checks it where it is used
  NEEDED      IncidentRunbook: var serviceBack (Mitigate → CheckSeverity): no path checks it where it is used
  NEEDED      IncidentRunbook: file diagnosis.md (Diagnose → Decide, Mitigate, ConfirmService, DraftPostmortem): no path checks it where it is used
PASS       smoke-IncidentRunbook-checkFailed (checkFailed)
PASS       smoke-IncidentRunbook-escalated (escalated)
FAIL       smoke-IncidentRunbook-falseAlarm (route Decide:noneLeft: not found after Diagnose)
PASS       smoke-IncidentRunbook-resolved (resolved)
mapping: ok
hard: 0
advisory: 1
  smoke: FAIL       smoke-IncidentRunbook-falseAlarm (route Decide:noneLeft: not found after Diagnose) (logs/check/smoke-IncidentRunbook-falseAlarm.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor Person
  participant IncidentRunbook_agent as IncidentRunbook agent
  IncidentRunbook->>Person: PageOnCall: asks page
  Person-->>IncidentRunbook: answers page
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, rediagnosisReason)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, severity
  IncidentRunbook->>Person: PageBackup: asks page
  Person-->>IncidentRunbook: answers page
  IncidentRunbook->>Person: Decide: asks decision
  Person-->>IncidentRunbook: answers decision
  IncidentRunbook->>Person: Mitigate: asks mitigation
  Person-->>IncidentRunbook: answers mitigation
  IncidentRunbook->>Person: ConfirmService: asks confirmation
  Person-->>IncidentRunbook: answers confirmation
  IncidentRunbook->>IncidentRunbook_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, DraftPostmortem_rounds
  Note over IncidentRunbook: again: PageOnCall —expired→ PageBackup
  Note over IncidentRunbook: again: PageBackup —acknowledged→ Diagnose
  Note over IncidentRunbook: again: PageBackup —expired→ Escalate
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: again: CheckSeverity —notBack→ Mitigate
  Note over IncidentRunbook: again: ConfirmService —confirmed→ DraftPostmortem
  Note over IncidentRunbook: again: ConfirmService —notBack→ Mitigate
```

## Review

Verdict: `accepted`.

- **design** Check advisory 'smoke FAIL smoke-IncidentRunbook-falseAlarm' is not a library defect, and the Designer's contest is fair. The generated path asks for Decide:noneLeft on the first visit, where rediagnoses is 0, but noneLeft needs 2 (q1). The Reviewer ran a hand-written path on a throwaway copy: after two rediagnoses, a third is refused and the run goes on to resolved. Fix: No change to the library. The smoke path generator should reach noneLeft only after two rediagnose answers. (minor)
- **design** processes/IncidentRunbook/process.fsm.json, DraftPostmortem, rule 'resolved': under ## Mitigation the check requires the '### Round <n>' headings but not the text of each round, so a draft with bare headings would pass, although the outcome asks for every round of mitigationNotes. Fix: Also require a non-blank, non-heading line after each '### Round <n>' heading in postmortem.md. The prompt already asks for that content. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 1 advisory finding(s).
