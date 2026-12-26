# RESULT: incident runbook

The library models the source as one process, and the Reviewer accepted it. `validate --strict` reports no error and no warning, and there is no hard finding. 15 of the 21 generated smoke paths pass; the other 6 follow routes that cannot happen (Findings left). The Designer ran the check script 6 times: 4 on the first visit, 2 after the Reviewer's send-back.

## Processes

`IncidentRunbook` (a top process, spawns none) handles an incident from the alert to its end. Start parameters: `alert` (required) and `ackWindowMs` (default 900000, 15 minutes).

| phase | states | what it does |
| --- | --- | --- |
| `Paging` | `StartOnCallWindow`, `PageOnCall`, `StartBackupWindow`, `PageBackup`, `Escalate` | pages the on-call engineer, then the backup, each with their own window |
| `Diagnosis` | `Diagnose` (agent), `CheckRediagnoses`, `Decide`, `DecideLast` | the assistant diagnoses; the engineer who acknowledged decides, with at most two rediagnoses |
| `Resolution` | `Mitigate`, `CheckSeverity`, `ConfirmService`, `DraftPostmortem` (agent), `Close` | mitigation, confirmation by severity, postmortem for SEV1 and SEV2 |

Ends: `resolved`, `falseAlarm` and `escalated` from the source, and the engine's `failed` when the assistant breaks or its document fails the check three times.

## Owner answers

| id | answer that held | where it is honoured |
| --- | --- | --- |
| q1 | After the second retry rediagnose is no longer offered; the engineer mitigates, by their own judgement if the diagnosis is still wrong, or closes a false alarm. | `CheckRediagnoses` compares `rediagnoses` with `maxRediagnoses` (2) and routes to `DecideLast`, whose form has only mitigate and false alarm |
| q2 | When the commander says the service is not back, or declines, the engineer mitigates again with what is still wrong, without a limit. | `ConfirmService` `notBack` and `declined` to `Mitigate`; `stillWrong` is shown in its form |
| q3 | A declined page counts as no acknowledgement and moves on at once. | `PageOnCall` `declined` to `StartBackupWindow`; `PageBackup` `declined` to `Escalate` |
| q4 | A dismissed decision is asked again; a declined mitigation goes back to the decision; the count of rediagnoses is not reset. | `dismissed` loops on `Decide` and `DecideLast`; `Mitigate` `declined` to `CheckRediagnoses`; no rule resets `rediagnoses` |

## Ambiguities and decisions

- **"at most twice"**: two rediagnoses, so three diagnoses in all, counted over the whole incident.
- **"within 15 minutes either"**: the backup's 15 minutes start with the backup's own page.
- **"The engineer" in step 4**: the one who acknowledged. The forms are addressed to both roles, and the message names the one who acknowledged; the engine does not stop the other from answering.
- **"the engineer's own confirmation is enough"**: it is still required for SEV2 and SEV3. Until it is given, `Mitigate` asks again and keeps the notes.
- **Rediagnose without a reason, blank notes, "not back" without what is wrong**: asked again.
- **Severity**: the latest diagnosis's. An engineer who disagrees asks for a rediagnosis, while one is left.
- **"escalated to the engineering manager"**: the end `escalated` is the hand-over. The process sends the manager no message.
- **"drafts `postmortem.md`"**: nobody approves the draft; the run ends once it passes its check.
- **The assistant fails after the service is confirmed back**: the run ends `failed`, not `resolved`, because the source asks for a postmortem for SEV1 and SEV2.
- **No deadline after the acknowledgement**: the source gives none, so those forms wait until answered.
- **Checks added to the source**: `diagnosis.md` has fixed headings with the severity alone on a line, and `postmortem.md` quotes the alert and the notes word for word, so that a rule can check them.

## Outside resources

None is modelled, so there is no `fixtures/` folder.

- **Monitoring** starts the run with `alert`; the process never calls it.
- **Paging**: the source names no product. A page is a form addressed to the role, so delivering it (phone, SMS) is up to the host.
- **The affected service** is fixed by the engineer outside the run.

## Departures

- The source's rules: none. Every one is expressed in a table.
- The timer: a table timer with a parameter as its length needs an absolute time, so two small states (`StartOnCallWindow`, `StartBackupWindow`) set it before each page.

## Findings left

- **`RULE IMPURE`, `StartOnCallWindow` and `StartBackupWindow`**: contested, accepted by the Reviewer. The deadline has to be counted from the time of the page.
- **`RULE CASE FAILS`, `_shortParams`**: contested, accepted by the Reviewer. The brief asks for this key in `processes/cases.json`; the rule layer takes it for a state.
- **Effect of these three lines**: the skill's own `check.sh` stops with `LAYERS FAILED` before it runs any path. To pass it, the Reviewer suggests a clock trigger in code and moving `ackWindowMs` to `_params`, which departs from the tables-only brief.
- **Smoke `resolved-4`, `resolved-5`**: contested, accepted. They need the severity to go from SEV1 to SEV3 without a rediagnosis. Both runs go back to `Mitigate` and reach the commander's second form.
- **Smoke `falseAlarm`, `falseAlarm-7`, `falseAlarm-8`, `resolved-6`**: contested, accepted. They need no rediagnosis to be left after the first diagnosis; the counter gets there only after two rediagnoses.
- **Two real routes are not among the kept paths** (minor, open): two rediagnoses into `DecideLast`, and the commander's "not back", a second mitigation, then confirmed to `resolved`. The brief rules out hand-written paths. The Reviewer reports that both passed on a throwaway copy, altered with a fixed deadline and without `_shortParams`; they have not been run on this library as it stands.
- **`postmortem.md` at the root**: declared in the root's `outputs`, not its `cells` as first suggested, because only one state uses it.

## Untested

- **The real assistant**: no run used one (the skill's step 5b). Whether a diagnosis is right, a severity is fair or a postmortem is useful is not checked; the tables check only headings, the severity, the named services and the quotes.
- **Stand-ins**: every path starts with the same alert, so two rows of `Diagnose` are keyed on the path's name to play SEV1 and SEV3 on a first diagnosis.
- **Agent send-backs and `failed`**: `revise` and the `failed` end are proved by the static layers only; no smoke path runs them.
- **The 15-minute default**: the timer paths run with 2 seconds.
- **Delivery and addressing**: that a page reaches the engineer, and that only the addressed role answers, depends on the host.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (IncidentRunbook 40 pairs, 18 covering routes)
cases: 3 finding(s) (14 table leaves, 4218 cases, 24 from cases.json)
paths-needed: 8 crossings, 3 no path checks
dataflow: ok (27 required reads checked on every route)
covering routes of IncidentRunbook (18; 21 smoke paths):
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:mitigate → Resolution/Mitigate:recorded → Resolution/CheckSeverity:sev1 → Resolution/ConfirmService:reask → Resolution/ConfirmService:confirmed → Resolution/DraftPostmortem:drafted → Resolution/Close:resolved
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:declined → Paging/StartBackupWindow:backupWindowSet → Paging/PageBackup:reask → Paging/PageBackup:declined → Paging/Escalate:escalated
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:noRediagnosisLeft → Diagnosis/DecideLast:mitigate → Resolution/Mitigate:declined → Diagnosis/CheckRediagnoses:noRediagnosisLeft → Diagnosis/DecideLast:falseAlarm
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:mitigate → Resolution/Mitigate:recorded → Resolution/CheckSeverity:sev2 → Resolution/DraftPostmortem:revise → Resolution/DraftPostmortem:revise → Resolution/DraftPostmortem:failed
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:reask → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:falseAlarm
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:revise → Diagnosis/Diagnose:revise → Diagnosis/Diagnose:failed
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:mitigate → Resolution/Mitigate:notYetBack → Resolution/Mitigate:recorded → Resolution/CheckSeverity:sev3 → Resolution/Close:resolved
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:expired → Paging/StartBackupWindow:backupWindowSet → Paging/PageBackup:declined → Paging/Escalate:escalated
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:declined → Paging/StartBackupWindow:backupWindowSet → Paging/PageBackup:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:falseAlarm
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:declined → Paging/StartBackupWindow:backupWindowSet → Paging/PageBackup:expired → Paging/Escalate:escalated
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:rediagnose → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:falseAlarm
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:dismissed → Diagnosis/Decide:falseAlarm
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:reask → Diagnosis/Decide:falseAlarm
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:noRediagnosisLeft → Diagnosis/DecideLast:dismissed → Diagnosis/DecideLast:falseAlarm
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:noRediagnosisLeft → Diagnosis/DecideLast:reask → Diagnosis/DecideLast:falseAlarm
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:mitigate → Resolution/Mitigate:reask → Resolution/Mitigate:recorded → Resolution/CheckSeverity:sev3 → Resolution/Close:resolved
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:mitigate → Resolution/Mitigate:recorded → Resolution/CheckSeverity:sev1 → Resolution/ConfirmService:notBack → Resolution/Mitigate:recorded → Resolution/CheckSeverity:sev3 → Resolution/Close:resolved
  Paging/StartOnCallWindow:onCallWindowSet → Paging/PageOnCall:acknowledged → Diagnosis/Diagnose:diagnosed → Diagnosis/CheckRediagnoses:rediagnosisLeft → Diagnosis/Decide:mitigate → Resolution/Mitigate:recorded → Resolution/CheckSeverity:sev1 → Resolution/ConfirmService:declined → Resolution/Mitigate:recorded → Resolution/CheckSeverity:sev3 → Resolution/Close:resolved
rule cases (one per leaf and event):
  IncidentRunbook/StartOnCallWindow:onCallWindowSet ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142}
  IncidentRunbook/PageOnCall:declined ← pageOnCall answered {"decision":"reject","comment":"I am on a flight."}
  IncidentRunbook/PageOnCall:expired ← pageOnCall expired
  IncidentRunbook/PageOnCall:acknowledged ← pageOnCall answered {"decision":"approve"}
  IncidentRunbook/StartBackupWindow:backupWindowSet ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142}
  IncidentRunbook/PageBackup:declined ← pageBackup answered {"decision":"reject","comment":"I have no laptop with me."}
  IncidentRunbook/PageBackup:expired ← pageBackup expired
  IncidentRunbook/PageBackup:acknowledged ← pageBackup answered {"decision":"approve"}
  IncidentRunbook/Escalate:escalated ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142}
  IncidentRunbook/Diagnose:revise ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142,"event":"diagnosed"}
  IncidentRunbook/Diagnose:diagnosed ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142,"correction":"x","event":"diag
  IncidentRunbook/CheckRediagnoses:rediagnosisLeft ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142,"rediagnoses":0}
  IncidentRunbook/CheckRediagnoses:noRediagnosisLeft ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142,"rediagnoses":2}
  IncidentRunbook/Decide:mitigate ← decide answered {"choice":"mitigate"}
  IncidentRunbook/Decide:dismissed ← decide declined
  IncidentRunbook/Decide:falseAlarm ← decide answered {"choice":"falseAlarm"}
  IncidentRunbook/Decide:reask ← decide answered {"choice":"rediagnose"}
  IncidentRunbook/Decide:rediagnose ← decide answered {"choice":"rediagnose","reason":"The pool is healthy: every customer fails at the card processor, whose certificate expired this morning."}
  IncidentRunbook/DecideLast:mitigate ← decideLast answered {"choice":"mitigate"}
  IncidentRunbook/DecideLast:dismissed ← decideLast declined
  IncidentRunbook/DecideLast:falseAlarm ← decideLast answered {"choice":"falseAlarm"}
  IncidentRunbook/Mitigate:recorded ← mitigation answered {"notes":"Renewed the card processor's certificate and restarted the payments workers at 14:20.","serviceBack":true}
  IncidentRunbook/Mitigate:declined ← mitigation declined
  IncidentRunbook/Mitigate:reask ← mitigation answered {"notes":"  ","serviceBack":true}
  IncidentRunbook/Mitigate:notYetBack ← mitigation answered {"notes":"Restarted the checkout workers; errors are still at 10%.","serviceBack":false}
  IncidentRunbook/CheckSeverity:sev1 ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142,"severity":"SEV1"}
  IncidentRunbook/CheckSeverity:sev3 ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142,"severity":"SEV1~"}
  IncidentRunbook/CheckSeverity:sev2 ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142,"severity":"SEV2"}
  IncidentRunbook/ConfirmService:confirmed ← confirmService answered {"service":"back"}
  IncidentRunbook/ConfirmService:declined ← confirmService declined
  IncidentRunbook/ConfirmService:reask ← confirmService answered {"service":"notBack"}
  IncidentRunbook/ConfirmService:notBack ← confirmService answered {"service":"notBack","stillWrong":"Card payments pass again, but refunds still time out in eu-west."}
  IncidentRunbook/DraftPostmortem:revise ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142,"event":"drafted","severity":"
  IncidentRunbook/DraftPostmortem:drafted ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142,"event":"drafted","severity":"
  IncidentRunbook/Close:resolved ← {"ackWindowMs":2000,"alert":"checkout: 38% of requests answered 5xx over the last 5 minutes (threshold 2%), p99 latency 14 s, region eu-west","ackDeadline":1798311699142}
smoke: 21 path(s) generated: smoke-IncidentRunbook-resolved, smoke-IncidentRunbook-escalated, smoke-IncidentRunbook-falseAlarm, smoke-IncidentRunbook-falseAlarm-2, smoke-IncidentRunbook-resolved-2, smoke-IncidentRunbook-escalated-2, smoke-IncidentRunbook-falseAlarm-3, smoke-IncidentRunbook-escalated-3, smoke-IncidentRunbook-falseAlarm-4, smoke-IncidentRunbook-falseAlarm-5, smoke-IncidentRunbook-falseAlarm-6, smoke-IncidentRunbook-falseAlarm-7, smoke-IncidentRunbook-falseAlarm-8, smoke-IncidentRunbook-resolved-3, smoke-IncidentRunbook-resolved-4, smoke-IncidentRunbook-resolved-5, smoke-IncidentRunbook-resolved-6, smoke-IncidentRunbook-falseAlarm-9, smoke-IncidentRunbook-resolved-7, smoke-IncidentRunbook-resolved-8, smoke-IncidentRunbook-resolved-9
  NEEDED      IncidentRunbook: var ackDeadline (StartOnCallWindow, StartBackupWindow → PageOnCall, PageBackup): no path checks it where it is used
  NEEDED      IncidentRunbook: var engineer (PageOnCall, PageBackup → Decide, DecideLast, Mitigate): no path checks it where it is used
  NEEDED      IncidentRunbook: var stillWrong (ConfirmService → Mitigate): no path checks it where it is used
PASS       smoke-IncidentRunbook-escalated-2 (escalated)
PASS       smoke-IncidentRunbook-escalated-3 (escalated)
PASS       smoke-IncidentRunbook-escalated (escalated)
PASS       smoke-IncidentRunbook-falseAlarm-2 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-3 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-4 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-5 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-6 (falseAlarm)
NOT ENDED  smoke-IncidentRunbook-falseAlarm-7 (expected falseAlarm; waits on nothing: IncidentRunbook/Diagnosis/Decide)
NOT ENDED  smoke-IncidentRunbook-falseAlarm-8 (expected falseAlarm; waits on nothing: IncidentRunbook/Diagnosis/Decide)
PASS       smoke-IncidentRunbook-falseAlarm-9 (falseAlarm)
NOT ENDED  smoke-IncidentRunbook-falseAlarm (expected falseAlarm; waits on nothing: IncidentRunbook/Diagnosis/Decide)
PASS       smoke-IncidentRunbook-resolved-2 (resolved)
PASS       smoke-IncidentRunbook-resolved-3 (resolved)
NOT ENDED  smoke-IncidentRunbook-resolved-4 (expected resolved; it waits on a form: form confirmService (root/ConfirmService/confirmService) is open and the path has no answer left for it)
NOT ENDED  smoke-IncidentRunbook-resolved-5 (expected resolved; it waits on a form: form confirmService (root/ConfirmService/confirmService) is open and the path has no answer left for it)
NOT ENDED  smoke-IncidentRunbook-resolved-6 (expected resolved; waits on nothing: IncidentRunbook/Diagnosis/Decide)
PASS       smoke-IncidentRunbook-resolved-7 (resolved)
PASS       smoke-IncidentRunbook-resolved-8 (resolved)
PASS       smoke-IncidentRunbook-resolved-9 (resolved)
PASS       smoke-IncidentRunbook-resolved (resolved)
smoke kept: 15 path(s); unreproduced: 6 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 9
  RULE/IMPURE: RULE  IMPURE      IncidentRunbook/Paging/StartOnCallWindow: a rule reads the clock: int(state.enteredAt) + int(params.ackWindowMs)
  RULE/IMPURE: RULE  IMPURE      IncidentRunbook/Paging/StartBackupWindow: a rule reads the clock: int(state.enteredAt) + int(params.ackWindowMs)
  RULE/CASE: RULE  CASE FAILS  processes/cases.json: _shortParams is no table leaf of the library
  smoke: NOT ENDED  smoke-IncidentRunbook-falseAlarm-7 (expected falseAlarm; waits on nothing: IncidentRunbook/Diagnosis/Decide) (logs/check/smoke-IncidentRunbook-falseAlarm-7.txt)
  smoke: NOT ENDED  smoke-IncidentRunbook-falseAlarm-8 (expected falseAlarm; waits on nothing: IncidentRunbook/Diagnosis/Decide) (logs/check/smoke-IncidentRunbook-falseAlarm-8.txt)
  smoke: NOT ENDED  smoke-IncidentRunbook-falseAlarm (expected falseAlarm; waits on nothing: IncidentRunbook/Diagnosis/Decide) (logs/check/smoke-IncidentRunbook-falseAlarm.txt)
  smoke: NOT ENDED  smoke-IncidentRunbook-resolved-4 (expected resolved; it waits on a form: form confirmService (root/ConfirmService/confirmService) is open and the path has no answer left for it) (logs/check/smoke-IncidentRunbook-resolved-4.txt)
  smoke: NOT ENDED  smoke-IncidentRunbook-resolved-5 (expected resolved; it waits on a form: form confirmService (root/ConfirmService/confirmService) is open and the path has no answer left for it) (logs/check/smoke-IncidentRunbook-resolved-5.txt)
  smoke: NOT ENDED  smoke-IncidentRunbook-resolved-6 (expected resolved; waits on nothing: IncidentRunbook/Diagnosis/Decide) (logs/check/smoke-IncidentRunbook-resolved-6.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor Person
  participant IncidentRunbook_agent as IncidentRunbook agent
  Note over IncidentRunbook: Paging
  IncidentRunbook->>Person: PageOnCall: asks pageOnCall
  Person-->>IncidentRunbook: answers pageOnCall
  IncidentRunbook->>Person: PageBackup: asks pageBackup
  Person-->>IncidentRunbook: answers pageBackup
  Note over IncidentRunbook: again: PageOnCall —expired→ StartBackupWindow
  Note over IncidentRunbook: again: PageBackup —expired→ Escalate
  Note over IncidentRunbook: Diagnosis
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, correction, rediagnoses)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, rediagnoses, services, severity
  IncidentRunbook->>Person: Decide: asks decide
  Person-->>IncidentRunbook: answers decide
  IncidentRunbook->>Person: DecideLast: asks decideLast
  Person-->>IncidentRunbook: answers decideLast
  Note over IncidentRunbook: again: Diagnose —diagnosed→ CheckRediagnoses
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: Resolution
  IncidentRunbook->>Person: Mitigate: asks mitigation
  Person-->>IncidentRunbook: answers mitigation
  IncidentRunbook->>Person: ConfirmService: asks confirmService
  Person-->>IncidentRunbook: answers confirmService
  IncidentRunbook->>IncidentRunbook_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, DraftPostmortem_rounds
  Note over IncidentRunbook: again: ConfirmService —confirmed→ DraftPostmortem
  Note over IncidentRunbook: again: ConfirmService —notBack→ Mitigate
  Note over IncidentRunbook: again: ConfirmService —declined→ Mitigate
  Note over IncidentRunbook: again: DraftPostmortem —drafted→ Close
  Note over IncidentRunbook: again: Resolution —declined→ Diagnosis
```

## Review

Verdict: `accepted`.

- **design** The skill's check.sh stops with LAYERS FAILED before running any path, on three contested lines: RULE IMPURE on StartOnCallWindow and StartBackupWindow, and RULE CASE FAILS on _shortParams in processes/cases.json. The reasons are accepted under the design brief's tables-only rule: a parameter-length window needs an absolute time from state.enteredAt. The skill's own Talk example does the same wait with a code trigger, which the brief forbids. Fix: If the library has to pass check.sh: replace the two window-setting decisions and the page tables with a clock trigger on state:enteredAt plus ackWindowMs (example/processes/Talk, Confirm), and move ackWindowMs from _shortParams to _params. This departs from the brief. (minor)
- **design** No kept path runs two rediagnoses into DecideLast, or the q2 loop (commander says not back, second mitigation, confirmed) to resolved. The six NOT ENDED smoke paths follow routes that cannot happen, so their reasons are fair. The Reviewer ran both missing routes on a throwaway copy, with the deadline rule replaced by a fixed time and _shortParams removed; both passed and ended resolved. The first also returned from a declined mitigation to DecideLast with the count kept. Fix: No library change needed. RESULT.md should say these two routes are not among the kept paths and were run only on the Reviewer's altered copy. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 9 advisory finding(s).
