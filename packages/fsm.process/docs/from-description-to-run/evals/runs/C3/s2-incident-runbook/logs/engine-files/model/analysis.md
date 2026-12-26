# Analysis: Incident runbook (on-call)

Quotes are from `source.md`. *(implied)* marks what the source does not say; the reading is argued in Gaps.

## Cast

| Role | What it does | Source |
|---|---|---|
| monitoring | Service, **starts the run** by raising an alert; hands over the alert and takes no further part | "When monitoring raises an alert" |
| on-call engineer | Paged first; acknowledges or not | "Page the on-call engineer. They must acknowledge within 15 minutes" |
| backup engineer | Paged second; acknowledges or not | "page the backup engineer instead" |
| engineer who acknowledged | Not a third person: whichever of the two above acknowledged (`on-call engineer / backup engineer`). Decides, mitigates, records, and confirms for SEV2 and SEV3 | "The engineer who acknowledged reads the diagnosis and chooses"; "The engineer records what they did" |
| assistant | AI agent; writes the diagnosis (and its retries) and the postmortem | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`"; "the assistant drafts `postmortem.md`" |
| incident commander | For SEV1 only, confirms the service is back | "For SEV1 the incident commander must confirm the service is back" |
| engineering manager | **out of run**: receives the escalated incident at end `escalated`; does nothing in the runbook | "the incident is escalated to the engineering manager and the runbook stops there" |

## Data

| Value | Contents | Written by | Read by |
|---|---|---|---|
| `alert` | The alert's text; start parameter | monitoring | both pages (to show what is paged), Diagnose, Decide, DraftPostmortem ("from the alert, …") |
| `engineer` | Which role acknowledged: on-call or backup | PageOnCall or PageBackup, on `acknowledged` | Decide, Mitigate (to address "the engineer who acknowledged") |
| `diagnosis.md` | "the probable cause, the affected services, and a severity from SEV1 to SEV3"; all three required | assistant, in Diagnose; rewritten on each rediagnosis | Decide, Mitigate, ConfirmService, DraftPostmortem |
| `severity` | Exactly one of `SEV1`, `SEV2`, `SEV3`; the same value as in `diagnosis.md` | assistant, in Diagnose | Decide (shown), CheckSeverity |
| `choice` | *mitigate*, *false alarm* or *rediagnose* | engineer, in Decide | Decide's routing |
| `reason` | Why the diagnosis is wrong; required with *rediagnose* ("they say why") | engineer, in Decide | Diagnose, on a retry, with the previous diagnosis |
| `rediagnoses` | Number of rediagnoses asked, 0 to 2 | counted in Decide on `rediagnose` | Decide ("at most twice") |
| mitigation notes | "what they did"; required, non-empty | engineer, in Mitigate; a repeat visit shows the last notes, to be completed | ConfirmService, DraftPostmortem |
| engineer's confirmation | That the service is back; required for SEV2 and SEV3 to leave Mitigate, not asked for SEV1 | engineer, in Mitigate | Mitigate's routing |
| commander's answer | Service is back, or not back with what is still wrong | incident commander, in ConfirmService | routing; Mitigate, when not back |
| `postmortem.md` | Draft built "from the alert, the diagnosis and the mitigation notes"; all three reflected | assistant, in DraftPostmortem | the run's result, at `resolved` for SEV1 and SEV2 |

## Outside

| System | Use |
|---|---|
| monitoring | "raises an alert": starts the run with `alert`. The process never reads or writes back to it |
| paging | "Page the on-call engineer": the page is the request addressed to that role, answered by acknowledging. No paging product is named, so no separate system |
| the affected service | Fixed by the engineer outside the run; the process only holds notes and a confirmation |

No repository, tracker, email or URL is named.

## States

Starts at PageOnCall.

| State | Kind | Role | Source's words | Events and where each leads |
|---|---|---|---|---|
| PageOnCall | person's step with a 15-minute deadline | on-call engineer | "Page the on-call engineer. They must acknowledge within 15 minutes" | `acknowledged` → Diagnose; `expired` (clock) → PageBackup; `declined` → PageBackup (q3) |
| PageBackup | person's step with its own 15-minute deadline | backup engineer | "If nobody acknowledges in time, page the backup engineer instead" | `acknowledged` → Diagnose; `expired` (clock) → end `escalated`; `declined` → end `escalated` (q3) |
| Diagnose | agent work | assistant | "reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3" | `diagnosed` → Decide; `failed` → end `failed` |
| Decide | person's decision | engineer who acknowledged | "reads the diagnosis and chooses one of: *mitigate* …, *false alarm* …, or *rediagnose*" | `mitigate` → Mitigate; `falseAlarm` → end `falseAlarm`; `rediagnose` (with a reason, fewer than 2 so far) → Diagnose; `declined`, or an unusable answer (*rediagnose* without a reason) → Decide again (q4). After 2 rediagnoses *rediagnose* is not offered; one sent anyway is unusable (q1) |
| Mitigate | person's step | engineer who acknowledged | "The engineer records what they did"; "for SEV2 and SEV3 the engineer's own confirmation is enough" | `recorded` (notes given; for SEV2 and SEV3 also confirmed) → CheckSeverity; notes empty, or SEV2/SEV3 not confirmed → Mitigate again; `declined` → Decide, the rediagnosis count kept (q4) |
| CheckSeverity | decision on `severity`, no person | (decision) | "For SEV1 the incident commander must confirm"; "For SEV1 and SEV2, the assistant drafts `postmortem.md`"; "SEV3 needs no postmortem" | `sev1` → ConfirmService; `sev2` → DraftPostmortem; `sev3` → end `resolved` |
| ConfirmService | person's step (SEV1 only) | incident commander | "For SEV1 the incident commander must confirm the service is back" | `confirmed` → DraftPostmortem; `notBack` (with what is still wrong) → Mitigate; `declined` → Mitigate, the same as `notBack` (q2) |
| DraftPostmortem | agent work (SEV1 and SEV2 only) | assistant | "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `drafted` → end `resolved`; `failed` → end `failed` |

## Ends

Source: "The incident ends as resolved, false alarm, or escalated."

| End | What must hold | Routes in |
|---|---|---|
| `resolved` | Diagnosis and mitigation notes exist. SEV1: the incident commander confirmed the service is back and `postmortem.md` exists. SEV2: the engineer confirmed and `postmortem.md` exists. SEV3: the engineer confirmed; no postmortem was written | DraftPostmortem `drafted`; CheckSeverity `sev3` |
| `falseAlarm` | An engineer acknowledged, read a diagnosis and chose *false alarm* ("close the incident"); no postmortem | Decide `falseAlarm` |
| `escalated` | Neither engineer acknowledged, by silence or by declining (q3); the incident is handed to the engineering manager; no diagnosis was made ("the runbook stops there") | PageBackup `expired` or `declined` |
| `failed` (engine) | An agent stage broke: Diagnose or DraftPostmortem. Not an outcome of the incident | Diagnose, DraftPostmortem |

`timedOut` is needed only if the Designer sets a time limit on the agents; the source sets none. There are no children, so no `childFailed`.

## Loops

| Loop | Bound |
|---|---|
| Decide → Diagnose → Decide ("the assistant tries again, at most twice") | 2 rediagnoses, so at most 3 diagnoses in a run. The limit is for the whole incident: the count is never reset, also when Mitigate is declined back to Decide. Once it is 2, Decide offers only *mitigate* and *false alarm* (q1) |
| ConfirmService → Mitigate → CheckSeverity → ConfirmService *(implied)* | No limit; ended by the incident commander confirming (q2) |
| Mitigate asked again until notes are given and, for SEV2 and SEV3, the service is confirmed back *(implied)* | Ended by the engineer |
| Decide asked again when dismissed or unusable; Mitigate `declined` → Decide *(implied)* | No limit; ended by the engineer choosing or recording (q4) |

Paging is not a loop: each engineer is paged once.

## Waits

| Wait | Duration | When it passes |
|---|---|---|
| On-call engineer's acknowledgement | "within 15 minutes" of the page | → PageBackup |
| Backup engineer's acknowledgement | "within 15 minutes either", counted from the backup's own page | → end `escalated` |
| Decide, Mitigate, ConfirmService | none stated | wait until the person answers |

## Gaps

Nothing is open: q1 to q4 are settled in Answers. The rest was settled here, not asked:

- **SEV2/SEV3 not yet back.** "the engineer's own confirmation is enough" still requires it, so Mitigate stays with the engineer until they confirm. Notes and confirmation are one form, one state.
- **Who is "the engineer" in step 4.** The one who acknowledged, as in step 3 ("they will fix it now").
- **No deadline after acknowledgement.** The source times only the two pages, so none is added.
- **Severity.** Set only by the assistant; an engineer who disagrees uses *rediagnose* ("the diagnosis is wrong"). The latest diagnosis's severity is the one that routes.
- **"nobody acknowledges" vs "Page the on-call engineer".** Only the on-call engineer is paged first, so "nobody" means that engineer. A late acknowledgement, after the deadline, has no effect.
- **Postmortem review.** The source asks only that the assistant "drafts" it; no one approves it, so the run ends once the draft exists.
- **Telling the manager.** "escalated to the engineering manager" is the hand-over the end `escalated` makes; no acknowledgement by the manager is asked.
- **The alert's form.** Not described; taken as one required text.

Contradictions: none found.

Out of scope: no sentence exists only for the source's own runtime. The manager's handling after escalation is outside the run: "the runbook stops there".

## Answers

- **q1** (owner): *rediagnose* is no longer offered after the second retry; the engineer chooses *mitigate* or *false alarm*. If the diagnosis is still wrong but the incident is real, they choose *mitigate* and work from their own judgement. Decides: Decide's choices once `rediagnoses` is 2.
- **q2** (owner; practice, not text): the incident goes back to the engineer to mitigate again, with what the commander says is still wrong, without a limit until the commander confirms; declining to confirm is the same as saying the service is not back. Decides: ConfirmService `notBack` and `declined` → Mitigate, and that loop's bound.
- **q3** (owner; practice, not text): a declined page counts as no acknowledgement and moves on at once. Decides: PageOnCall `declined` → PageBackup; PageBackup `declined` → end `escalated`.
- **q4** (owner, as an assumption the text does not cover): a dismissed decision is asked again; a declined mitigation goes back to the decision; neither ends the incident, and the count of rediagnoses is not reset. Decides: Decide `declined` → Decide; Mitigate `declined` → Decide; the limit of two holds for the whole incident.
