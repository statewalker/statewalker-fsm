# Analysis: Incident runbook (on-call)

One run handles one alert. Points marked (qN) rest on the owner's answer, listed in `## Answers`.

## Cast

| role | what it does | source |
| --- | --- | --- |
| monitoring | **starts the run**, giving the alert; no later part | "When monitoring raises an alert" |
| on-call engineer | is paged first and acknowledges | "Page the on-call engineer. They must acknowledge within 15 minutes" |
| backup engineer | is paged when the on-call engineer did not acknowledge in time | "page the backup engineer instead" |
| engineer who acknowledged | not a third person: whichever of the two above acknowledged. Decides, mitigates, records, confirms for SEV2 and SEV3 | "The engineer who acknowledged reads the diagnosis and chooses"; "The engineer records what they did" |
| assistant | AI agent: writes the diagnosis, repeats it on request, drafts the postmortem | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`"; "the assistant drafts `postmortem.md`" |
| incident commander | SEV1 only: confirms the service is back | "For SEV1 the incident commander must confirm the service is back" |
| engineering manager | **out of run**: is handed the incident at the end `escalated`; does no step in the run | "the incident is escalated to the engineering manager and the runbook stops there" |

## Data

| value | content | written by | read by | source |
| --- | --- | --- | --- | --- |
| alert | the alert as raised (start parameter; text) | monitoring | both paged engineers, Diagnose, Decide, DraftPostmortem | "reads the alert"; "from the alert, the diagnosis and the mitigation notes" |
| acknowledgedBy | which role acknowledged: on-call engineer or backup engineer | PageOnCall, PageBackup | Decide, Mitigate (who gets the form) | "The engineer who acknowledged" |
| `diagnosis.md` | three required facts: probable cause, affected services, severity | assistant (Diagnose) | Decide, Mitigate, ConfirmService, DraftPostmortem | "the probable cause, the affected services, and a severity from SEV1 to SEV3" |
| severity | exactly one of SEV1, SEV2, SEV3; the same value as in `diagnosis.md`; the latest diagnosis counts | assistant (Diagnose) | CheckSeverity, Decide (shown) | "a severity from SEV1 to SEV3" |
| choice | mitigate, false alarm or rediagnose | engineer who acknowledged (Decide) | routing of Decide | "chooses one of: *mitigate* … *false alarm* … or *rediagnose*" |
| rediagnoseReason | why the diagnosis is wrong; required with rediagnose | engineer who acknowledged (Decide) | Diagnose (repeat visits) | "they say why and the assistant tries again" |
| rediagnoseCount | rediagnoses granted so far, 0 to 2 | Decide (code) | Decide | "at most twice" |
| mitigation notes | what the engineer did; required, not empty; notes of each round are kept | engineer who acknowledged (Mitigate) | ConfirmService, DraftPostmortem | "The engineer records what they did"; "the mitigation notes" |
| engineer's confirmation | the engineer states the service is back | engineer who acknowledged (Mitigate) | Mitigate's own routing | "the engineer's own confirmation is enough" |
| commander's confirmation | service is back, or not back with what is still wrong | incident commander (ConfirmService) | routing; Mitigate when not back | "must confirm the service is back" |
| `postmortem.md` | draft built from alert, diagnosis and mitigation notes; SEV1 and SEV2 only | assistant (DraftPostmortem) | nobody in the run (a result) | "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" |

## Outside

| resource | what the process does with it | source |
| --- | --- | --- |
| monitoring | only starts the run; its alert is the start parameter. The run never calls it | "When monitoring raises an alert" |
| paging | the page is the acknowledgement form addressed to the engineer's role; the source names no paging system | "Page the on-call engineer" |
| the affected services | touched by the engineer outside the run; the run holds only the notes and confirmations | "they will fix it now"; "records what they did" |

No repository, tracker, email or URL is named.

## States

| state | kind | role | source's words | events → where |
| --- | --- | --- | --- | --- |
| PageOnCall | person's step with a 15-minute deadline | on-call engineer | "Page the on-call engineer. They must acknowledge within 15 minutes." | `acknowledged` → Diagnose; `expired` (clock) → PageBackup; `declined` → PageBackup (q3) |
| PageBackup | person's step with its own 15-minute deadline | backup engineer | "page the backup engineer instead; if the backup does not acknowledge within 15 minutes either, the incident is escalated" | `acknowledged` → Diagnose; `expired` (clock) → end `escalated`; `declined` → end `escalated` (q3) |
| Diagnose | agent work; repeat visits also read the previous diagnosis and the reason it is wrong | assistant | "reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3" | `diagnosed` → Decide; engine failure → `failed` |
| Decide | person's decision | engineer who acknowledged | "reads the diagnosis and chooses one of: *mitigate* … *false alarm* (close the incident), or *rediagnose*" | `mitigate` → Mitigate; `falseAlarm` → end `falseAlarm`; `rediagnose` (with a reason, fewer than two granted) → Diagnose; `declined` → end `escalated` (q4). After two rediagnoses only mitigate and false alarm are offered; an engineer who still disagrees can mitigate on their own judgement and record what they did (q1) |
| Mitigate | person's step: notes and own confirmation in one form | engineer who acknowledged | "The engineer records what they did."; "the engineer's own confirmation is enough" | `mitigated` (notes given and service confirmed back) → CheckSeverity; `declined` → Decide. Empty notes or no confirmation: asked again in the same state |
| CheckSeverity | decision (engine): serves "For SEV1 … for SEV2 and SEV3 …" and "SEV3 needs no postmortem" | (decision) | "For SEV1 the incident commander must confirm …; for SEV2 and SEV3 the engineer's own confirmation is enough" | `sev1` → ConfirmService; `sev2` → DraftPostmortem; `sev3` → end `resolved` |
| ConfirmService | person's step, SEV1 only | incident commander | "For SEV1 the incident commander must confirm the service is back" | `confirmed` → DraftPostmortem; `notBack` (says what is still wrong) → Mitigate, the same engineer, who records the further work (q2); a declined form is no confirmation: same route as `notBack` |
| DraftPostmortem | agent work, SEV1 and SEV2 only | assistant | "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes." | `drafted` → end `resolved`; engine failure → `failed` |

The Designer may merge CheckSeverity into Mitigate's events, if the routes stay the same.

## Ends

"The incident ends as resolved, false alarm, or escalated."

| end | what must hold |
| --- | --- |
| `resolved` | An engineer acknowledged; `diagnosis.md` has cause, services and severity; mitigation notes exist and the engineer confirmed the service is back. When SEV1: the incident commander also confirmed. When SEV1 or SEV2: `postmortem.md` is drafted. When SEV3: no postmortem ("SEV3 needs no postmortem") |
| `falseAlarm` | The engineer who acknowledged read a diagnosis and chose false alarm ("close the incident"). No postmortem, whatever the severity |
| `escalated` | Neither engineer acknowledged ("the incident is escalated to the engineering manager and the runbook stops there"), so no diagnosis exists; a declined page counts as not acknowledged (q3); or the engineer who acknowledged declined to decide (q4), and then a diagnosis exists. Handed to the engineering manager, out of run |
| `failed` (engine) | Only from Diagnose or DraftPostmortem, the two agent states. Files written before it are kept |

No `childFailed` (no per-item or parallel work). `timedOut` only if the Designer gives an agent state a time limit; the source gives none. The page's expiry is a story event, `expired`, not an engine failure.

## Loops

| loop | bound | source |
| --- | --- | --- |
| Decide → Diagnose → Decide | two rediagnoses, so at most three diagnoses; then rediagnose is no longer offered (q1) | "the assistant tries again, at most twice" |
| ConfirmService → Mitigate → CheckSeverity → ConfirmService | no limit on rounds; the incident commander ends it by confirming (q2). Each round's notes are added to the earlier ones | "must confirm the service is back" |
| Mitigate → Decide (declined) → Mitigate | no count; the engineer ends it by choosing. Does not reset or use up the rediagnose count | "they will fix it now" |
| a form asked again until usable (rediagnose without a reason; empty notes or no confirmation) | no count; the person ends it by a usable answer or by declining | "they say why"; "records what they did" |

PageOnCall → PageBackup is not a loop: each engineer is paged once.

## Waits

| wait | duration | at expiry | source |
| --- | --- | --- | --- |
| on-call engineer's acknowledgement | 15 minutes from the page | `expired` → PageBackup; a decline moves on at once, without waiting out the deadline (q3) | "within 15 minutes" |
| backup engineer's acknowledgement | 15 minutes from the backup's own page | `expired` → `escalated`; a decline moves on at once (q3) | "within 15 minutes either" |
| Decide, Mitigate, ConfirmService | no deadline in the source: waits for the person | none | — |

## Gaps

The four points put to the owner are settled in `## Answers`. The others, settled here:

1. **Mitigate declined.** Reading: back to Decide, where the engineer can choose otherwise.
2. **Engineer cannot confirm (any severity).** Reading: Mitigate stays open until the service is back. For SEV1 the engineer's confirmation precedes the commander's and never replaces it ("the incident commander must confirm").
3. **Severity changed by a rediagnosis.** Reading: the latest diagnosis's severity rules all later routes. The source gives no one else the right to change it.
4. **"The engineer" in Mitigate.** Reading: the engineer who acknowledged, because the one choosing mitigate "will fix it now".
5. **Late acknowledgement.** Reading: once 15 minutes pass the page is withdrawn; "page the backup engineer instead" replaces the first engineer.
6. **Postmortem review.** The source asks only for a draft, so nobody approves it. "The incident ends as resolved" after step 5, so for SEV1 and SEV2 the draft comes before `resolved`.
7. **False alarm at SEV1 or SEV2.** Step 5 says "For SEV1 and SEV2" a postmortem, step 3 says false alarm means "close the incident". The more specific wins: no postmortem, and there are no mitigation notes to draft from.
8. **Telling the engineering manager.** "escalated to the engineering manager and the runbook stops there": the end is the handover; no form or answer is awaited.
9. **Contents of `postmortem.md`.** Only its three sources are given. Reading: the draft must draw on the alert, the diagnosis and the mitigation notes; no further section is required.

Out of scope: no sentence exists only for the source's own runtime. How monitoring raises an alert is before the run; what the manager does after escalation is after it.

## Answers

| id | the answer that holds | whose | decides |
| --- | --- | --- | --- |
| q1 | After two rediagnoses, rediagnose is no longer offered: the engineer chooses between mitigate and false alarm, and may mitigate on their own judgement. It does not escalate | owner (an assumption: the text settles the limit, not that the choice stays with the engineer) | Decide's choices; the bound of the rediagnose loop |
| q2 | Back to the same engineer to mitigate again, with what the commander says is still wrong; the engineer records the further work. No limit on rounds | owner (practice, not in the text) | ConfirmService `notBack` → Mitigate; the bound of that loop |
| q3 | A declined page moves on at once, as if not acknowledged: on-call engineer → backup, backup → escalated to the engineering manager | owner (practice, not in the text) | PageOnCall `declined` → PageBackup; PageBackup `declined` → `escalated` |
| q4 | The incident ends as escalated to the engineering manager: an open incident must not be left without an owner | owner (an assumption: the text does not cover it) | Decide `declined` → `escalated` |
