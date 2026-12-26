# RESULT: Incident runbook (on-call)

One process library, checked with `validate --strict` (no errors, no warnings), the route and rule layers, and generated smoke paths: 13 of 15 pass, 2 do not end (see Findings left). The Designer ran the check four times, each including one validate. No real agent was run.

## Processes

- **`IncidentRunbook`** takes one alert from the page to its end. It spawns no other process, and every state's events are a CEL table. Start parameter: `alert`. Ends: `resolved`, `falseAlarm`, `escalated`, and `failed` when the assistant cannot produce a usable file.

| state | purpose |
| --- | --- |
| `PageOnCall` | page the on-call engineer; 15 minutes to acknowledge |
| `PageBackup` | page the backup engineer; their own 15 minutes |
| `Diagnose` | the assistant writes `diagnosis.md` and returns `severity` |
| `Decide` | the engineer chooses mitigate, false alarm or rediagnose |
| `Mitigate` | the engineer records the work and confirms the service is back |
| `CheckSeverity` | routes by the latest severity |
| `ConfirmService` | the incident commander confirms, SEV1 only |
| `DraftPostmortem` | the assistant drafts `postmortem.md`, SEV1 and SEV2 only |
| `Resolve`, `Escalate` | the leaves where the resolved and the escalated routes meet |

## Owner answers

| id | the answer that held | honoured by |
| --- | --- | --- |
| q1 | After two rediagnoses, rediagnose is no longer offered; the engineer chooses mitigate or false alarm. It does not escalate. (The owner's assumption.) | `Decide`: the `rediagnose` rule needs `rediagnoseCount` below `maxRediagnoses` (2). **Partly**: the choice stays in the list and is refused, see Departures |
| q2 | When the commander does not confirm, back to the same engineer with what is still wrong; no limit on rounds | `ConfirmService` `notBack` to `Mitigate`, whose form shows `stillWrong`; notes of every round are kept |
| q3 | A declined page moves on at once, as if not acknowledged | `PageOnCall` `declined` to `PageBackup`; `PageBackup` `declined` to `Escalate` |
| q4 | An engineer who declines to decide: the incident is escalated. (The owner's assumption.) | `Decide` `declined` to `Escalate`; `status` says why |

## Ambiguities and decisions

- **A postmortem for a SEV1 or SEV2 false alarm?** Step 5 says SEV1 and SEV2 get one, step 3 says a false alarm closes the incident. The more specific wins: no postmortem.
- **The engineer declines to mitigate.** Back to `Decide`. **For the owner to know:** a SEV1 that the commander has just said is not back can then be closed as a false alarm without the commander. If that is unwanted, `Decide` should offer only mitigate once notes exist, or the decline should escalate.
- **The engineer cannot confirm the service is back.** `Mitigate` asks again, keeping the notes (`stillDown`), without limit. For SEV1 the engineer confirms first, then the commander.
- **The commander declines the form.** Treated as not confirmed: back to `Mitigate`.
- **A rediagnosis changes the severity.** The latest diagnosis's severity rules.
- **"The engineer" in step 4.** The one who acknowledged.
- **A late acknowledgement.** Too late: the page has expired.
- **Review of the postmortem.** None: the source asks only for a draft, written before the incident ends as resolved.
- **Contents of `postmortem.md`.** The sections Alert, Diagnosis and Mitigation are ours, one per source the text names, so that a rule can check them.
- **Telling the engineering manager.** The `escalated` end is the handover; no form or message is sent.
- **An unusable file from the assistant.** Sent back with the reason; the third failed check ends the run as `failed`. The source sets no such limit.

## Outside resources

No fakes were needed, so there is no `fixtures/` folder.

- **Monitoring** only starts the run; its alert is the parameter `alert`.
- **Paging**: the source names no paging system. The page is the form addressed to the engineer's role; how it reaches a phone is left to the host.
- **The affected services** are fixed by the engineer outside the run, which holds only the notes and confirmations.

The assistant is played by stand-ins (`scripted/standins.json`). The SEV3 row of `Diagnose` is keyed on the path name `resolved-2`, because every generated path starts from the same alert; if the paths are renumbered, that key must follow.

## Departures

- **The rediagnose choice stays listed (q1).** A form's choices are fixed in the chart. After two rediagnoses the form says none is left, and choosing it anyway asks the form again. An exact match needs a second decision state offering two choices.
- **Two addressees for `Decide` and `Mitigate`.** A form's addressee is fixed in the chart, so both engineer roles can answer; the message names who acknowledged. An exact match needs each state split by `acknowledgedBy`.

## Findings left

- **Smoke `escalated-2` does not end** (contested): it takes `PageOnCall` `expired`, which needs the real 15 minutes, longer than the check waits.
- **Smoke `escalated-3` does not end** (contested): the same for `PageBackup` `expired`.
- **Reviewer, minor, open:** rediagnose still listed after the limit; two addressees (both under Departures).
- **Reviewer, minor, open:** a sent-back SEV1 can be closed as a false alarm (under Ambiguities, for the owner). Smoke path `falseAlarm-7` takes this route; the review names `falseAlarm-8`, which declines `Mitigate` twice and never reaches the commander.
- **Reviewer, minor, open:** no smoke path takes a SEV2 incident to a drafted postmortem and `resolved`.
- **Check note, open:** seven values passed between states (`acknowledgedBy`, `status`, `severity`, `rediagnoseReason`, `mitigationNotes`, `stillWrong`, `diagnosis.md`) have no path asserting them where they are used (`NEEDED`); the generated paths pin routes and visits only.

## Untested

- **Both 15-minute expiries have never been run**; only the route and rule checks cover them.
- SEV2 to its postmortem, an agent sent back by its check (`revise`), and the `failed` end: route and rule checks only.
- The refusal of a third rediagnosis: no path makes three; the smoke path with a rediagnosis makes one.
- What a real agent writes. The rules check that sections are filled and that the severity matches, not that the diagnosis is right, that it answers the engineer's reason, or that the postmortem is faithful to its sources.
- Real paging, and the host's check that an answer comes from the addressed role.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (IncidentRunbook 31 pairs, 15 covering routes)
cases: ok (10 table leaves, 1992 cases, 0 from cases.json)
paths-needed: 7 crossings, 7 no path checks
dataflow: ok (17 required reads checked on every route)
covering routes of IncidentRunbook (15; 15 smoke paths):
  PageOnCall:acknowledged → Diagnose:diagnosed → Decide:mitigate → Mitigate:mitigated → CheckSeverity:sev1 → ConfirmService:reask → ConfirmService:confirmed → DraftPostmortem:drafted → Resolve:resolved
  PageOnCall:declined → PageBackup:reask → PageBackup:declined → Escalate:escalated
  PageOnCall:acknowledged → Diagnose:diagnosed → Decide:mitigate → Mitigate:stillDown → Mitigate:declined → Decide:falseAlarm
  PageOnCall:acknowledged → Diagnose:diagnosed → Decide:mitigate → Mitigate:mitigated → CheckSeverity:sev2 → DraftPostmortem:revise → DraftPostmortem:revise → DraftPostmortem:failed
  PageOnCall:acknowledged → Diagnose:revise → Diagnose:revise → Diagnose:failed
  PageOnCall:expired → PageBackup:declined → Escalate:escalated
  PageOnCall:reask → PageOnCall:acknowledged → Diagnose:diagnosed → Decide:falseAlarm
  PageOnCall:declined → PageBackup:acknowledged → Diagnose:diagnosed → Decide:falseAlarm
  PageOnCall:declined → PageBackup:expired → Escalate:escalated
  PageOnCall:acknowledged → Diagnose:diagnosed → Decide:rediagnose → Diagnose:diagnosed → Decide:falseAlarm
  PageOnCall:acknowledged → Diagnose:diagnosed → Decide:declined → Escalate:escalated
  PageOnCall:acknowledged → Diagnose:diagnosed → Decide:reask → Decide:falseAlarm
  PageOnCall:acknowledged → Diagnose:diagnosed → Decide:mitigate → Mitigate:mitigated → CheckSeverity:sev3 → Resolve:resolved
  PageOnCall:acknowledged → Diagnose:diagnosed → Decide:mitigate → Mitigate:reask → Mitigate:declined → Decide:falseAlarm
  PageOnCall:acknowledged → Diagnose:diagnosed → Decide:mitigate → Mitigate:mitigated → CheckSeverity:sev1 → ConfirmService:notBack → Mitigate:declined → Decide:falseAlarm
rule cases (one per leaf and event):
  IncidentRunbook/PageOnCall:acknowledged ← pageOnCall answered {"answer":"acknowledge"}
  IncidentRunbook/PageOnCall:declined ← pageOnCall declined
  IncidentRunbook/PageOnCall:expired ← pageOnCall expired
  IncidentRunbook/PageBackup:acknowledged ← pageBackup answered {"answer":"acknowledge"}
  IncidentRunbook/PageBackup:declined ← pageBackup declined
  IncidentRunbook/PageBackup:expired ← pageBackup expired
  IncidentRunbook/Diagnose:revise ← {"alert":"checkout-api: 38% of requests answer 5xx since 10:42, pool timeouts in the log","acknowledgedBy":"on-call engineer","event":"diagnosed","status":"The on-call engineer declined to decide on t
  IncidentRunbook/Diagnose:diagnosed ← {"alert":"checkout-api: 38% of requests answer 5xx since 10:42, pool timeouts in the log","acknowledgedBy":"on-call engineer","event":"diagnosed","severity":"SEV2","status":"The on-call engineer decli
  IncidentRunbook/Decide:mitigate ← decide answered {"choice":"mitigate","reason":""}
  IncidentRunbook/Decide:declined ← decide declined
  IncidentRunbook/Decide:falseAlarm ← decide answered {"choice":"falseAlarm","reason":""}
  IncidentRunbook/Decide:reask ← decide answered {"choice":"rediagnose","reason":""}
  IncidentRunbook/Decide:rediagnose ← decide answered {"choice":"rediagnose","reason":"x"}
  IncidentRunbook/Mitigate:mitigated ← mitigation answered {"notes":"x","serviceBack":true}
  IncidentRunbook/Mitigate:declined ← mitigation declined
  IncidentRunbook/Mitigate:reask ← mitigation answered {"notes":"  ","serviceBack":true}
  IncidentRunbook/Mitigate:stillDown ← mitigation answered {"notes":"x","serviceBack":false}
  IncidentRunbook/CheckSeverity:sev1 ← {"alert":"checkout-api: 38% of requests answer 5xx since 10:42, pool timeouts in the log","acknowledgedBy":"on-call engineer","event":"diagnosed","severity":"SEV1","status":"The on-call engineer decli
  IncidentRunbook/CheckSeverity:sev3 ← {"alert":"checkout-api: 38% of requests answer 5xx since 10:42, pool timeouts in the log","acknowledgedBy":"on-call engineer","event":"diagnosed","severity":"SEV1~","status":"The on-call engineer decl
  IncidentRunbook/CheckSeverity:sev2 ← {"alert":"checkout-api: 38% of requests answer 5xx since 10:42, pool timeouts in the log","acknowledgedBy":"on-call engineer","event":"diagnosed","severity":"SEV2","status":"The on-call engineer decli
  IncidentRunbook/ConfirmService:confirmed ← confirmService answered {"service":"back","stillWrong":""}
  IncidentRunbook/ConfirmService:notBack ← confirmService declined
  IncidentRunbook/ConfirmService:reask ← confirmService answered {"service":"notBack","stillWrong":""}
  IncidentRunbook/DraftPostmortem:revise ← {"alert":"checkout-api: 38% of requests answer 5xx since 10:42, pool timeouts in the log","acknowledgedBy":"on-call engineer","event":"drafted","severity":"SEV1","status":"The on-call engineer decline
  IncidentRunbook/DraftPostmortem:drafted ← {"alert":"checkout-api: 38% of requests answer 5xx since 10:42, pool timeouts in the log","acknowledgedBy":"on-call engineer","event":"drafted","severity":"SEV1","status":"The on-call engineer decline
  IncidentRunbook/Resolve:resolved ← {"alert":"checkout-api: 38% of requests answer 5xx since 10:42, pool timeouts in the log","acknowledgedBy":"on-call engineer","event":"diagnosed","severity":"SEV1","status":"The on-call engineer decli
  IncidentRunbook/Escalate:escalated ← {"alert":"checkout-api: 38% of requests answer 5xx since 10:42, pool timeouts in the log","acknowledgedBy":"on-call engineer","event":"diagnosed","severity":"SEV1","status":"The on-call engineer decli
smoke: 15 path(s) generated: smoke-IncidentRunbook-resolved, smoke-IncidentRunbook-escalated, smoke-IncidentRunbook-falseAlarm, smoke-IncidentRunbook-escalated-2, smoke-IncidentRunbook-falseAlarm-2, smoke-IncidentRunbook-falseAlarm-3, smoke-IncidentRunbook-escalated-3, smoke-IncidentRunbook-falseAlarm-4, smoke-IncidentRunbook-escalated-4, smoke-IncidentRunbook-falseAlarm-5, smoke-IncidentRunbook-resolved-2, smoke-IncidentRunbook-falseAlarm-6, smoke-IncidentRunbook-falseAlarm-7, smoke-IncidentRunbook-resolved-3, smoke-IncidentRunbook-falseAlarm-8
  NEEDED      IncidentRunbook: var acknowledgedBy (PageOnCall, PageBackup → Decide, Mitigate): no path checks it where it is used
  NEEDED      IncidentRunbook: var status (PageBackup, Decide → Escalate): no path checks it where it is used
  NEEDED      IncidentRunbook: var severity (Diagnose → Decide, CheckSeverity): no path checks it where it is used
  NEEDED      IncidentRunbook: var rediagnoseReason (Decide → Diagnose): no path checks it where it is used
  NEEDED      IncidentRunbook: var mitigationNotes (Mitigate → ConfirmService, DraftPostmortem): no path checks it where it is used
  NEEDED      IncidentRunbook: var stillWrong (ConfirmService → Mitigate): no path checks it where it is used
  NEEDED      IncidentRunbook: file diagnosis.md (Diagnose → Decide, Mitigate, ConfirmService, DraftPostmortem): no path checks it where it is used
NOT ENDED  smoke-IncidentRunbook-escalated-2 (expected escalated; waits on nothing: IncidentRunbook/PageOnCall)
NOT ENDED  smoke-IncidentRunbook-escalated-3 (expected escalated; waits on nothing: IncidentRunbook/PageBackup)
PASS       smoke-IncidentRunbook-escalated-4 (escalated)
PASS       smoke-IncidentRunbook-escalated (escalated)
PASS       smoke-IncidentRunbook-falseAlarm-2 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-3 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-4 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-5 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-6 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-7 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm-8 (falseAlarm)
PASS       smoke-IncidentRunbook-falseAlarm (falseAlarm)
PASS       smoke-IncidentRunbook-resolved-2 (resolved)
PASS       smoke-IncidentRunbook-resolved-3 (resolved)
PASS       smoke-IncidentRunbook-resolved (resolved)
mapping: ok
hard: 0
advisory: 2
  smoke: NOT ENDED  smoke-IncidentRunbook-escalated-2 (expected escalated; waits on nothing: IncidentRunbook/PageOnCall) (logs/check/smoke-IncidentRunbook-escalated-2.txt)
  smoke: NOT ENDED  smoke-IncidentRunbook-escalated-3 (expected escalated; waits on nothing: IncidentRunbook/PageBackup) (logs/check/smoke-IncidentRunbook-escalated-3.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor Person
  participant IncidentRunbook_agent as IncidentRunbook agent
  IncidentRunbook->>Person: PageOnCall: asks pageOnCall
  Person-->>IncidentRunbook: answers pageOnCall
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, rediagnoseReason)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, severity
  IncidentRunbook->>Person: PageBackup: asks pageBackup
  Person-->>IncidentRunbook: answers pageBackup
  IncidentRunbook->>Person: Decide: asks decide
  Person-->>IncidentRunbook: answers decide
  IncidentRunbook->>Person: Mitigate: asks mitigation
  Person-->>IncidentRunbook: answers mitigation
  IncidentRunbook->>Person: ConfirmService: asks confirmService
  Person-->>IncidentRunbook: answers confirmService
  IncidentRunbook->>IncidentRunbook_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, DraftPostmortem_rounds
  Note over IncidentRunbook: again: PageOnCall —expired→ PageBackup
  Note over IncidentRunbook: again: PageBackup —acknowledged→ Diagnose
  Note over IncidentRunbook: again: PageBackup —expired→ Escalate
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: again: Decide —declined→ Escalate
  Note over IncidentRunbook: again: Mitigate —declined→ Decide
  Note over IncidentRunbook: again: ConfirmService —confirmed→ DraftPostmortem
  Note over IncidentRunbook: again: ConfirmService —notBack→ Mitigate
  Note over IncidentRunbook: again: DraftPostmortem —drafted→ Resolve
```

## Review

Verdict: `accepted`.

- **design** The two advisory findings (smoke NOT ENDED escalated-2 and escalated-3) are real gaps in run coverage, not chart defects. PageOnCall:expired and PageBackup:expired have the source's 15m deadline with onExpiry expire and are routed correctly. The Designer's reason is fair: no run has exercised either expiry; only the route and rule checks cover them. Fix: No chart change. The report should say that both 15-minute expiry routes have not been run. (minor)
- **design** IncidentRunbook/Decide: after two rediagnoses the form still lists rediagnose in its choice enum, although the owner's answer q1 says it is no longer offered. The message says none is left and the rule refuses it (the form is asked again), so the limit holds. Fix: If an exact match with q1 is wanted, route the third visit to a second decision state whose choice enum is only mitigate and falseAlarm. Otherwise name this departure in the report. (minor)
- **design** IncidentRunbook/Decide and Mitigate address both the on-call and backup engineer, so the one who did not acknowledge could answer. The source gives these steps to the engineer who acknowledged. MAPPING.md records this departure, and the form message names who acknowledged. Fix: Keep it and name it in the report, or split the two states by acknowledgedBy so that each form has one addressee. (minor)
- **analysis** Mitigate:declined goes to Decide (the analysis's own reading of a gap). From there a SEV1 the commander has just sent back (notBack) can be closed as falseAlarm without the commander. Smoke path falseAlarm-8 takes this route. Fix: Tell the owner in the report. If it is unwanted, offer only mitigate at Decide once mitigation notes exist, or escalate from there. (minor)
- **design** No smoke path runs a SEV2 incident through to a drafted postmortem and resolved: the only SEV2 route ends at DraftPostmortem:failed. MAPPING.md says so. Fix: Optionally add a path: Diagnose returns SEV2, then mitigate, mitigated, DraftPostmortem:drafted and resolved, with !ConfirmService. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 2 advisory finding(s).
