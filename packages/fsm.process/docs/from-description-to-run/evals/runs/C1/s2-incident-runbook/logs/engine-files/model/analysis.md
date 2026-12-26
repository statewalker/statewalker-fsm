# Analysis: Incident runbook (on-call)

Source: the parameter `source` (five numbered steps and one sentence on the ends). Quotes are the source's words. `(assumed)` marks what the source does not say; each such reading is in `## Gaps`. `(q1)` to `(q4)` mark what the owner's answers in `## Answers` decide.

## Cast

| role | kind | what it does | source |
|---|---|---|---|
| monitoring | outside system, starts the run | raises the alert the run starts with | "When monitoring raises an alert" |
| on-call engineer | person | is paged first; acknowledges within 15 minutes | "Page the on-call engineer. They must acknowledge within 15 minutes" |
| backup engineer | person | is paged when the on-call engineer does not acknowledge | "page the backup engineer instead" |
| the engineer who acknowledged (on-call engineer / backup engineer) | not a third actor: whichever of the two acknowledged | decides on the diagnosis, mitigates, records, confirms SEV2 and SEV3 | "The engineer who acknowledged reads the diagnosis and chooses"; "The engineer records what they did" |
| assistant | agent | writes the diagnosis (again when asked), drafts the postmortem | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`"; "the assistant drafts `postmortem.md`" |
| incident commander | person | for SEV1 only, confirms the service is back | "For SEV1 the incident commander must confirm the service is back" |
| engineering manager | person, out of run (end `escalated`) | receives the escalated incident; does nothing inside the run | "the incident is escalated to the engineering manager and the runbook stops there" |

## Data

| item | content | written by | read by | source |
|---|---|---|---|---|
| alert | the alert's text; start parameter | monitoring | both paged engineers, assistant (Diagnose, DraftPostmortem), Escalate | "reads the alert"; "from the alert, the diagnosis and the mitigation notes" |
| acknowledged by | which engineer role acknowledged: on-call or backup | PageOnCall, PageBackup | Decide, Mitigate (whom to ask) | "The engineer who acknowledged" |
| `diagnosis.md` | "the probable cause, the affected services, and a severity from SEV1 to SEV3"; all three required | assistant, in Diagnose; replaced by each rediagnosis | the engineer (Decide), assistant (rediagnosis, postmortem) | step 2 |
| severity | exactly one of `SEV1`, `SEV2`, `SEV3`; the same as in the current `diagnosis.md` | assistant, in Diagnose | CheckSeverity, Mitigate | "a severity from SEV1 to SEV3" |
| choice | one of mitigate, false alarm, rediagnose | the engineer, in Decide | the route out of Decide | "chooses one of: *mitigate* … *false alarm* … or *rediagnose*" |
| rediagnosis reason | why the diagnosis is wrong; required with rediagnose only | the engineer, in Decide | assistant, in the next Diagnose | "they say why and the assistant tries again" |
| rediagnosis count | rediagnoses used, 0 to 2 | the run, on each rediagnose | Decide (whether rediagnose is still available) | "at most twice" |
| mitigation notes | what the engineer did, one entry per mitigation round; each required, non-empty; a new round is added, never replaces an earlier one (q2) | the engineer, in Mitigate | incident commander, assistant (postmortem) | "The engineer records what they did"; "the mitigation notes" |
| engineer's confirmation | whether the service is back; decides for SEV2 and SEV3 only | the engineer, in Mitigate | CheckSeverity | "for SEV2 and SEV3 the engineer's own confirmation is enough" |
| commander's confirmation | service back, or not back, with what is still wrong (what is wrong: assumed, optional) | incident commander, in ConfirmService | route out of ConfirmService; on "not back", the engineer in Mitigate | "must confirm the service is back" |
| `postmortem.md` | a draft drawing on all three: alert, diagnosis, mitigation notes of every round (q2) | assistant, in DraftPostmortem | nobody in the run; result of the run | "drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" |
| escalation notice | the alert, and that neither engineer acknowledged (assumed form) | Escalate | engineering manager, after the run | "the incident is escalated to the engineering manager" |

## Outside

| system | what the process does with it | source |
|---|---|---|
| monitoring | only starts the run, with the alert as parameter; the run never calls it back | "When monitoring raises an alert" |
| paging channel | not named; a page is the ask put to the engineer by the run | "Page the on-call engineer" |
| the affected services | the engineer repairs them outside the run; the run only records it | "they will fix it now"; "records what they did" |

No repository, tracker, email or URL is named.

## States

| state | kind | role | the source's words | events → where |
|---|---|---|---|---|
| PageOnCall | person's step with a 15-minute deadline | on-call engineer | "Page the on-call engineer. They must acknowledge within 15 minutes." | `acknowledged` → Diagnose; `expired` → PageBackup; `declined` → PageBackup (q3) |
| PageBackup | person's step with its own 15-minute deadline | backup engineer | "If nobody acknowledges in time, page the backup engineer instead" | `acknowledged` → Diagnose; `expired` → Escalate; `declined` → Escalate (q3) |
| Escalate | code: leave the notice for the manager | (the run), for the engineering manager | "the incident is escalated to the engineering manager and the runbook stops there" | `escalated` → end `escalated` |
| Diagnose | agent work | assistant | "reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3"; on a later visit "the assistant tries again", with the engineer's reason and the previous diagnosis | `diagnosed` → Decide; `failed` → end `failed` |
| Decide | person's step (a choice) | the engineer who acknowledged | "reads the diagnosis and chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose* (the diagnosis is wrong; they say why …)" | `mitigate` → Mitigate; `falseAlarm` → end `falseAlarm`; `rediagnose` (count below 2, with a reason) → Diagnose; `declined`, or rediagnose without a reason or with none left → Decide, asked again (q1, q4) |
| Mitigate | person's step (a form: notes, and whether the service is back) | the engineer who acknowledged | "The engineer records what they did."; "for SEV2 and SEV3 the engineer's own confirmation is enough" | `recorded` (notes given, added to those of earlier rounds) → CheckSeverity; `declined`, or empty notes → Mitigate, asked again (q4) |
| CheckSeverity | decision, no person | (the run) | "For SEV1 the incident commander must confirm"; "for SEV2 and SEV3 the engineer's own confirmation is enough"; "For SEV1 and SEV2 … SEV3 needs no postmortem" | `sev1` → ConfirmService (whatever the engineer ticked); `sev2` and service back → DraftPostmortem; `sev3` and service back → end `resolved`; `notBack` (SEV2 or SEV3, service not back) → Mitigate (q2) |
| ConfirmService | person's step | incident commander | "For SEV1 the incident commander must confirm the service is back" | `confirmed` → DraftPostmortem; `notBack` → Mitigate (q2); `declined` → ConfirmService, asked again (q4) |
| DraftPostmortem | agent work | assistant | "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes"; the notes of every round (q2) | `drafted` → end `resolved`; `failed` → end `failed` |

PageOnCall and PageBackup are two states because the source names two actors with different routes on silence. No per-item or parallel work.

## Ends

"The incident ends as resolved, false alarm, or escalated."

| end | what must hold at it | reached from |
|---|---|---|
| `resolved` | An engineer acknowledged; `diagnosis.md` is complete; mitigation notes of every round are recorded; the service is confirmed back, by the incident commander for SEV1, by the engineer for SEV2 and SEV3. For SEV1 and SEV2 `postmortem.md` exists; for SEV3 there is none. | DraftPostmortem (SEV1, SEV2), CheckSeverity (SEV3) |
| `falseAlarm` | An engineer acknowledged, read the diagnosis and chose false alarm; no mitigation, no postmortem. | Decide |
| `escalated` | Neither engineer acknowledged; the engineering manager is handed the incident; no diagnosis was made. | Escalate |
| `failed` (engine) | The assistant could not produce `diagnosis.md` or `postmortem.md`. Not an end of the source. | Diagnose, DraftPostmortem |

`timedOut` applies only if the Designer puts an engine timeout on the two agent states; the source gives none. The 15-minute limits are part of the story (`expired`), not `timedOut`. There are no children, so no `childFailed`.

## Loops

| loop | bound, or who ends it | source |
|---|---|---|
| Decide → Diagnose → Decide (rediagnose) | At most 2 rediagnoses, so at most 3 diagnoses in one run. After the second, rediagnose is no longer available: the engineer chooses mitigate (also when the problem is real but the diagnosis still wrong, working from their own judgement) or false alarm (q1). | "the assistant tries again, at most twice" |
| Mitigate → ConfirmService → Mitigate (SEV1, not back) | no count; the incident commander ends it by confirming (q2) | "must confirm the service is back" |
| Mitigate → CheckSeverity → Mitigate (SEV2, SEV3, not back) | no count; the engineer ends it by confirming (q2) | "the engineer's own confirmation is enough" |
| Decide, Mitigate, ConfirmService asked again after a decline or an unusable answer | no count; the person asked ends it with a usable answer (q4) | the owner's answer q4 |

The on-call to backup handover is not a loop: each engineer is paged once.

## Waits

| wait | duration | on expiry | source |
|---|---|---|---|
| the on-call engineer's acknowledgement | 15 minutes from the page | PageBackup | "They must acknowledge within 15 minutes" |
| the backup engineer's acknowledgement | 15 minutes from the backup's own page | Escalate | "if the backup does not acknowledge within 15 minutes either" |
| the engineer's choice, the mitigation record, the commander's confirmation | no deadline (q4) | none | the source gives none |

## Gaps

The points asked of the owner are settled in `## Answers`; no question is open. Settled from the source's wording, not asked:

- **"If nobody acknowledges in time"**: "nobody" is the on-call engineer, the only person paged by then.
- **A late acknowledgement by the on-call engineer**: does not count once the backup is paged ("page the backup engineer *instead*").
- **"The engineer"** in step 4: the engineer who acknowledged, as step 3 says explicitly.
- **Which severity rules**: that of the latest `diagnosis.md`. The source gives nobody the right to edit it; an engineer who disagrees chooses rediagnose ("the diagnosis is wrong").
- **SEV1 and the engineer's own confirmation**: never enough; the commander is asked whatever the engineer states.
- **`resolved` and the postmortem**: for SEV1 and SEV2 the run ends after the draft, as step 5 follows step 4 and precedes the end. The commander's confirmation comes before the draft.
- **Review of the postmortem**: none; the source asks only that the assistant "drafts" it.
- **How the manager is told**: no channel is named. The run leaves an escalation notice and ends; it waits for no reply, since "the runbook stops there".
- **How a page is sent**: no channel is named; the run's ask to the engineer is the page.
- **After a postmortem failure**: the run ends `failed`, not `resolved`, as the required draft is missing; the diagnosis and mitigation notes are kept.

Out of scope: no sentence exists only for the source's own runtime. The repair itself ("they will fix it now") and what the engineering manager does after the escalation ("the runbook stops there") happen outside the run.

## Answers

- **q1** (owner): after two rediagnoses, rediagnose is no longer available; the engineer must choose mitigate or false alarm, so there are at most three diagnoses in all. If the problem is real but the diagnosis is still wrong, they choose mitigate and work from their own judgement. Decides: the choices of Decide and the bound of the rediagnose loop.
- **q2** (owner; practice, not in the source): when the service is not back, the incident returns to the same engineer, who mitigates again and records it, with no limit on rounds, until the service is confirmed back (by the incident commander for SEV1, by the engineer for SEV2 and SEV3). The notes of every round are kept and the postmortem is drafted from them. Decides: `notBack` from ConfirmService and CheckSeverity → Mitigate, the mitigation notes, the input of DraftPostmortem.
- **q3** (owner; practice, not in the source): an explicit decline of a page moves on at once, without waiting out the 15 minutes. Decides: `declined` from PageOnCall → PageBackup, from PageBackup → Escalate → end `escalated`.
- **q4** (owner, accepted as an assumption): after the acknowledgement there is no deadline; the runbook waits, and a decline asks the same person again. No further escalation is added. Decides: `declined` from Decide, Mitigate and ConfirmService → the same state, and no timer on them.
