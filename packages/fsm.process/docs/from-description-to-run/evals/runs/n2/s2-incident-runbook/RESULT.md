# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1490 lines) into 47 files (8870 lines). 34 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Incident/process.fsm.json: Fix.restored "The engineer recorded the fix and confirmed the service is back." joins two facts ("and confirmed"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Incident/process.fsm.json: TakeOver.escalated "The engineering manager was given the incident and answered." joins two facts ("and answered"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Incident 42 pairs, 17 covering routes; 7 ms)
cases: ok (15 table leaves, 2367 cases, 17 from cases.json; 315 ms)
  paths-needed: 14 crossings, 14 covered, 0 no path checks; keep 2 of 32 paths: decide-last-handed-over, real-commander-confirmed-sets-2
  branches: 3 decision branches, 3 taken by a path
PASS       commander-confirmed-sets-2 (resolved)
PASS       commander-confirmed-sets (resolved)
PASS       commander-not-back-2 (resolved)
PASS       commander-not-back-asked-again (resolved)
PASS       commander-not-back (resolved)
PASS       decide-false-alarm-sets (falseAlarm)
PASS       decide-handed-over (escalated)
PASS       decide-last-false-alarm-asked-again (falseAlarm)
PASS       decide-last-false-alarm-sets-2 (falseAlarm)
PASS       decide-last-false-alarm (falseAlarm)
PASS       decide-last-handed-over (escalated)
PASS       decide-last-mitigate-sets-2-sev1 (resolved)
PASS       decide-rediagnose-sets (resolved)
PASS       diagnose-check-failed (escalated)
PASS       diagnose-failed (escalated)
PASS       diagnose-revised (resolved)
PASS       diagnoses-bound-sev1 (resolved)
PASS       diagnoses-twice (falseAlarm)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       fix-gave-up (escalated)
PASS       page-backup-acknowledged-sets (resolved)
PASS       page-backup-acknowledged (resolved)
PASS       page-backup-turned-down (escalated)
PASS       page-on-call-acknowledged-sets (resolved)
PASS       postmortem-failed (escalated)
PASS       postmortem-revised (resolved)
PASS       postmortem-stopped (escalated)
PASS       resolved (resolved)
PASS       take-over-escalated-sets (escalated)
PASS       take-over-escalated (escalated)
  unproved  Incident: 8 of 42 pair(s) no path's trace takes, each on a covering route: PageOnCall:deadlinePassed, PageOnCall:reask, PageBackup:deadlinePassed, PageBackup:reask, PageOnCallLate:unanswered, DecideLast:reask, PageBackupLate:unanswered, TakeOver:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-late-unanswered (escalated)
PASS       page-on-call-late-unanswered (resolved)
PASS       page-on-call-page-backup-both-late (escalated)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `page-on-call-late-unanswered`, `page-backup-late-unanswered`, `page-on-call-page-backup-both-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Incident/Escalate: dissolved into its parent: it shares 3 cell(s) inside while 10 cross it (a composite groups states that share cells)
EVENT   Incident/Severity: sev3 → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 3 | 3 | 0 |
| 1 | results | 5 | 0 | 0 |
| 1 | words | 4 | 2 | 0 |
| 2 | bounds | 2 | 1 | 0 |
| 2 | results | 3 | 0 | 0 |
| 2 | words | 1 | 0 | 0 |

Sent to the writer:

- medium `Incident/Escalate`: escalation.md is built without `severity`. After DecideLast raises SEV3 to SEV1 and the engineer then gives up in Fix, the manager receives only diagnosis.md, which still says SEV3, so the severity that counts is missing from the hand-over. (it says: "When none are left, they may raise the severity themselves when choosing mitigate, but not lower it, because erring towards more oversight is the safer choice for an incident.") Suggested: Have Escalate read `severity` and write it into escalation.md as the severity that counts, when it is set.
- low `Incident/DiagnoseStopped`: If Diagnose fails or exhausts its rounds during a rediagnosis, Escalate copies diagnosis.md (the refused diagnosis, or an unaccepted rewrite of it) under "Diagnosis". Neither escalation.md nor `whyEscalated` says the engineer found it wrong or why, so the manager may act on it as if it stood. (it says: "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again, at most twice)") Suggested: When `rediagnoseReason` is set, have escalation.md state that the engineer refused the diagnosis and quote the reasons.
- low `Incident/DiagnoseStopped`: When the first diagnosis gives no accepted result, `severity` is set to "", which is outside the SEV1–SEV3 enum that the process and its contract declare for that result. A run escalated this way returns a severity that no diagnosis gave. (it says: "a severity from SEV1 to SEV3") Suggested: Leave `severity` unset when there is no `acceptedSeverity`, instead of writing an empty string.
- high `Incident/Escalate`: Escalate only writes escalation.md: no state asks, pages or messages the engineering manager, on any route (no acknowledgement, declined decision, gave up, stopped diagnosis or postmortem). The run then ends `escalated`, reporting that the incident is with the manager, although nobody has told them. (it says: "the incident is escalated to the engineering manager") Suggested: After writing escalation.md, put it before the engineering manager (an ask addressed to that role that shows the file, such as an acknowledgement), or make the end say plainly that the manager has not yet been told and that whoever started the run must hand the file over.
- high `Incident/Decide and Incident/DecideLast (mitigate)`: The comment written beside the decision, before anything has been done ("Anything to add"), is stored as the first entry of mitigationNotes. A remark such as "will try a restart" then reaches the commander under "What was done", and goes into postmortem.md, escalation.md and the run's results as something the engineer did, even if they then give up without doing it. (it says: "The engineer records what they did.") Suggested: In both `mitigate` events set mitigationNotes to "" and keep the comment only in decisionNote.
- medium `Incident/Escalate`: escalation.md never states the severity that counts; it only embeds diagnosis.md. If the engineer raised SEV3 to SEV1 at DecideLast and then gives up, or declines at Fix, the manager reads SEV3 and nothing about SEV1. (it says: "When none are left, they may raise the severity themselves when choosing mitigate, but not lower it, because erring towards more oversight is the safer choice for an incident.") Suggested: Give Escalate the `severity` input and write it into escalation.md, saying that it counts where the diagnosis differs.
- medium `Incident/Escalate`: If the engineer chose rediagnose and the next diagnosis then fails (DiagnoseStopped), escalation.md prints diagnosis.md under "Diagnosis" without saying the engineer had found it wrong, and leaves out their reasons. The manager takes a refused cause (or an unchecked rewrite of it) for the current finding. (it says: "the diagnosis is wrong; they say why and the assistant tries again") Suggested: Give Escalate the `rediagnoseReason` input, write the reasons into escalation.md, and mark the embedded diagnosis as refused or unchecked when the diagnosis stopped.
- medium `Incident/Mitigate/Commander`: The commander's reason why the service is not back stays in commanderNote, which only Fix reads. If the engineer then gives up, escalation.md shows the earlier "service is back" notes and the give-up note, but not that the commander refused to confirm or why. (it says: "For SEV1 the incident commander must confirm the service is back") Suggested: On both `notBack` events, append the commander's refusal and reason, labelled as the commander's, to mitigationNotes (or export it and have Escalate write it).
- high `Incident/Escalate`: Nothing tells the engineering manager. On every escalation (no acknowledgement, a turned-down decision, a mitigation given up, a stopped diagnosis or postmortem), `Escalate` only writes escalation.md and the run ends, with no ask or message addressed to the manager, who is not among the roles. (it says: "the incident is escalated to the engineering manager and the runbook stops there.") Suggested: Add an engineering manager role and send that role the reason and escalation.md, as a notice or an acknowledging ask, before the run ends as escalated.
- medium `Incident/Escalate`: escalation.md never states the severity that counts. If the engineer raises SEV3 to SEV1 at `DecideLast`, chooses mitigate and then gives up, the manager reads only diagnosis.md, which still says SEV3, and nothing says it was raised. (it says: "they may raise the severity themselves when choosing mitigate, but not lower it, because erring towards more oversight is the safer choice for an incident.") Suggested: Give `Escalate` the `severity` variable as an optional input and write it into escalation.md as the severity that counts, when it is set.
- medium `Incident/Decide`: The optional comment beside the mitigate choice, at `Decide` and at `DecideLast`, is put into `mitigationNotes` as something already done. A remark such as "probably the database, will restart it" is then shown to the commander under "What was done", and goes into escalation.md and the postmortem as mitigation, even if the engineer did something else. (it says: "**Mitigate.** The engineer records what they did.") Suggested: Set `mitigationNotes` to an empty string on both mitigate events, keep the comment in `decisionNote`, and show it in the `Fix` form as a remark if wanted.
- low `Incident/Decide`: `handedOver`, at `Decide` and at `DecideLast`, does not reset `decisionNote`. If the engineer turns the form down after a rediagnose, the run returns that earlier round's reason as what was written beside the final decision. Suggested: Set `decisionNote` to an empty string on both `handedOver` events.
- medium `Incident/HandOver`: When a rediagnosis stops in Diagnose, `severity` is restored to that of the diagnosis the engineer refused, and escalation.md now says of it "this one counts where the diagnosis below differs". If the engineer refused a SEV3 as too low and the unaccepted rewrite says SEV1, the manager is told that SEV3 counts. (it says: "An engineer who disagrees chooses rediagnose and says why") Suggested: When the run comes from DiagnoseStopped, label the severity as the last accepted one, refused by the engineer if `rediagnoseReason` is set, and drop the words saying it counts over the diagnosis below.
- low `Incident/Diagnose`: Adding "" to the `severity` enum also reached Diagnose's own output: its prompt now says the value may be empty and lists `` as a permitted answer. Its event conditions refuse an empty severity, so an assistant that follows that text wastes one of its three rounds and may end in DiagnoseStopped. (it says: "a severity from SEV1 to SEV3") Suggested: Keep Diagnose's `severity` output to SEV1, SEV2 and SEV3, and allow "" only where DiagnoseStopped and the process results declare it.
- low `Incident/HandOver`: Since the mitigate comment was taken out of mitigationNotes, escalation.md no longer carries decisionNote at all. If the engineer writes their own view of the cause when choosing mitigate (above all at DecideLast, under "Anything to put on record") and then gives up or declines at Fix, the engineering manager sees the diagnosis and the mitigation entries but not that remark. (it says: "mitigate (using their own judgement of the cause)") Suggested: Give HandOver the `decisionNote` input and write it into escalation.md on its own line, labelled as the engineer's remark when deciding, not as something done.
- low `Incident/Mitigate/Commander (confirmed)`: Refusals by the incident commander are now appended to mitigationNotes, but their confirmation and any remark with it are recorded only in Mitigate's own data. On a SEV1 refused once, fixed again and then confirmed, the postmortem writer and the run's results see the refusal and the later fix but nothing saying the commander confirmed, so the draft may leave the service unconfirmed. (it says: "For SEV1 the incident commander must confirm the service is back") Suggested: On `confirmed`, also append a line to mitigationNotes saying the incident commander confirmed the service is back, with their remark if any.
- low `Incident/HandOver`: When the engineer chooses rediagnose (for example because the SEV3 should be SEV1) and the new diagnosis then fails, DiagnoseStopped restores the refused diagnosis's severity. escalation.md then states it as the severity that "counts where the diagnosis below differs", although the engineer refused that diagnosis. (it says: "An engineer who disagrees chooses rediagnose and says why") Suggested: When the diagnosis stopped after a refusal, label the severity as that of the last accepted diagnosis, which the engineer refused, instead of saying it counts.
- low `Incident/HandOver`: Since the mitigate comment was taken out of `mitigationNotes`, `escalation.md` no longer carries it, because `HandOver` does not read `decisionNote`. If the engineer writes their own judgement of the cause beside mitigate (at `DecideLast`, under "Anything to put on record") and then gives up, or the postmortem stops, the manager is told the engineer acted on that judgement but not what it was. Suggested: Give `HandOver` `decisionNote` and `decision` as optional inputs, and when the decision is mitigate and the note is not empty, write it into escalation.md as the engineer's remark, separate from what was done.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Incident/Commander`: If the incident commander turns the form down, the run treats it as `notBack`: the incident leaves the commander and returns to the engineer as if the service had been judged not back, with a placeholder as the reason. The engineer must record another mitigation or may give up and escalate, although the commander never said the service is down. (it says: "No. It waits for the incident commander, with no time limit and no substitute added by the runbook") Suggested: On a declined confirmation, ask the commander again (stay at Commander) instead of going back to Fix.
- low `Incident/Mitigate/Fix`: Turning the Fix form down counts as giving up and ends the run as escalated with nothing said about what was tried. The owner allowed giving up only with that account. (it says: "give up during mitigation at any severity, saying what they tried") Suggested: On a declined Fix form, ask again, so that giving up goes through `notFixed` with its required notes.
- low `Incident/Decide`: Turning the decision form down, at Decide or DecideLast, escalates the incident and ends the run, although the engineer chose none of the allowed options and the incident should stay with them until they answer. (it says: "The incident stays open with that engineer until they answer.") Suggested: On a declined decision form, ask the same engineer again instead of going to Escalate.
- medium `Incident/Escalate`: escalation.md drops what people said against the work so far: the engineer's rediagnose reasons and the commander's reason why the service is not back. After a refused diagnosis the manager gets it with no sign it was rejected. After a SEV1 `notBack` followed by giving up, the manager sees the recorded fix but not that the commander rejected it, because `commanderNote` stays inside `Mitigate`. (it says: "they say why and the assistant tries again, at most twice") Suggested: Pass `rediagnoseReason` and the commander's refusals (kept in a cell of `Incident`) to `Escalate` and write both into escalation.md.
- low `Incident/Mitigate`: A remark the incident commander writes when confirming is kept in `commanderNote`, a cell local to `Mitigate` that nothing reads after `confirmed`. It appears in no file or result, so anything the commander asks to have followed up is lost. Suggested: Make the commander's note a result of `Incident`, or hand it to `Postmortem` with the mitigation notes.
- medium `Incident/TakeOver`: The new TakeOver state holds every escalated run until the engineering manager answers a form, with no `after` and no other way out. When the manager stays silent, including after both pages went unanswered, the run never ends as escalated and never returns its results. (it says: "the incident is escalated to the engineering manager and the runbook stops there.") Suggested: Deliver escalation.md to the manager without making the end of the run depend on a reply, ending as escalated once the hand-over is sent.

## Findings

None is open. The compiler dropped 1 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `false-alarm` | `falseAlarm` | the shortest route to the end `falseAlarm` |
| `escalated` | `escalated` | the shortest route to the end `escalated` |
| `page-backup-acknowledged` | `resolved` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `commander-not-back` | `resolved` | `Commander` sends `notBack` back to `Fix` twice, the second round with the same answers |
| `page-on-call-late-unanswered` | `resolved` | `PageOnCallLate` sends `unanswered` back to `PageBackup` once |
| `page-backup-late-unanswered` | `escalated` | `PageBackupLate` sends `unanswered` back to `HandOver` once |
| `postmortem-stopped` | `escalated` | `PostmortemStopped` sends `postmortemStopped` back to `HandOver` once |
| `diagnose-revised` | `resolved` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-turned-down` | `escalated` | `PageBackup` sends `turnedDown`, declined |
| `diagnose-check-failed` | `escalated` | `Diagnose` sends `checkFailed` |
| `diagnose-failed` | `escalated` | `Diagnose` sends `failed` |
| `decide-handed-over` | `escalated` | `Decide` sends `handedOver`, declined |
| `decide-last-false-alarm` | `falseAlarm` | `DecideLast` sends `falseAlarm` |
| `decide-last-handed-over` | `escalated` | `DecideLast` sends `handedOver`, declined |
| `fix-gave-up` | `escalated` | `Fix` sends `gaveUp`, declined |
| `commander-not-back-2` | `resolved` | `Commander` sends `notBack`, declined |
| `postmortem-failed` | `escalated` | `Postmortem` sends `failed` |
| `take-over-escalated` | `escalated` | `TakeOver` sends `escalated`, declined |
| `page-on-call-acknowledged-sets` | `resolved` | `PageOnCall` sets `acknowledgeNote` where `has(answer.comment)` |
| `page-backup-acknowledged-sets` | `resolved` | `PageBackup` sets `acknowledgeNote` where `has(answer.comment)` |
| `decide-false-alarm-sets` | `falseAlarm` | `Decide` sets `decisionNote` where `has(answer.comment)` |
| `decide-rediagnose-sets` | `resolved` | `Decide` sets `decisionNote` where `has(answer.comment)` |
| `decide-last-false-alarm-sets-2` | `falseAlarm` | `DecideLast` sets `decisionNote` where not `has(answer.comment)` |
| `commander-confirmed-sets` | `resolved` | `Commander` sets `commanderNote` where `has(answer.comment)` |
| `commander-confirmed-sets-2` | `resolved` | `Commander` sets `commanderNote` where not `has(answer.comment)` |
| `take-over-escalated-sets` | `escalated` | `TakeOver` sets `managerNote` where `has(answer.comment)` |
| `diagnoses-twice` | `falseAlarm` | loop `diagnoses` taken twice, then left before its bound |
| `diagnoses-bound-sev1` | `resolved` | loop `diagnoses` taken 2 time(s), then `lastDiagnosed`; there `Severity` sends `sev1` |
| `decide-last-mitigate-sets-2-sev1` | `resolved` | `DecideLast` sets `decisionNote` where not `has(answer.comment)`, `severity` where not `has(answer.severity)`; there `Severity` sends `sev1` |
| `commander-not-back-asked-again` | `resolved` | `Commander` sends `notBack` back to `Fix` twice, the second round with the same answers; asked again first (a needed answer left blank): `Fix`, `Commander` (speculative) |
| `decide-last-false-alarm-asked-again` | `falseAlarm` | `DecideLast` sends `falseAlarm`; asked again first (a needed answer left blank): `Decide` (speculative) |

Notes:
- no writer of severity before it is read
- path decide-rediagnose-sets-2 dropped: not realizable by the generated data (Decide sends reask, not rediagnose)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | The assistant has already tried again twice, and the engineer finds the third diagnosis wrong too. What can they do now? | Rediagnose is no longer offered (text: "the assistant tries again, at most twice"). The engineer chooses between the other two options in step 3: mitigate (using their own judgement of the cause) or false alarm. | fact | Loop diagnoses on Diagnose; form DecideLast offers only mitigate and falseAlarm. |
| `i2` | In a SEV1, the engineer records a fix, but the incident commander says the service is not back. Where does the incident go? | Practice, not text: it goes back to the same engineer with the commander's reason. They mitigate again and record what they did, then the commander is asked again, with no fixed limit. The text says "the incident commander must confirm the service is back", so a SEV1 cannot be resolved until they do. | fact | Commander.notBack goes to Fix with the reason, without a bound. |
| `i3` | The engineer chose mitigate but cannot fix the problem: in a SEV2, say, their attempts fail and they cannot confirm the service is back. Can they hand the incident over, and how does it end? | Accept the default. The engineer may keep trying, or give up during mitigation at any severity, saying what they tried. That escalates to the engineering manager and the runbook ends as escalated, with no postmortem drafted by the runbook. An engineer who cannot fix the problem needs a way out, and escalated is the existing outcome that fits. | assume | Fix stays open while they try; Fix.gaveUp goes to Escalate and the end escalated. |
| `i4` | An engineer acknowledges the page, but then makes no decision on the diagnosis or never reports on the mitigation. Does a time limit apply after the acknowledgement, and what happens when it passes? | No time limit after acknowledgement. The incident stays open with that engineer until they answer. The text sets 15 minutes only for acknowledging, and chasing a silent engineer can happen outside the runbook. | assume | Decide, DecideLast and Fix have no deadline. |
| `i5` | In a SEV1, the engineer says the service is back, but the incident commander does not answer. Can the incident move on without them? | No. It waits for the incident commander, with no time limit and no substitute added by the runbook (text: "For SEV1 the incident commander must confirm the service is back"). Practice: whoever holds the incident commander role at the time is the one who confirms. | fact | Commander has no deadline and no other role may answer it. |
| `i6` | The engineer agrees with the probable cause but not the severity: the assistant wrote SEV3 and they consider it SEV1, which would require the commander's confirmation and a postmortem. Whose severity counts? | The severity in the latest diagnosis counts. An engineer who disagrees chooses rediagnose and says why, which uses one of the two retries. When none are left, they may raise the severity themselves when choosing mitigate, but not lower it, because erring towards more oversight is the safer choice for an incident. | assume | Diagnose writes severity on every round; DecideLast.mitigate may raise it and refuses a lower one. |
| `i7` | The assistant has drafted the postmortem for a SEV1 or SEV2. Must someone accept it before the incident ends as resolved, and can they send it back? | Nobody has to accept it within this runbook. The incident ends as resolved once the draft is written, and review and revision happen outside. The text only asks the assistant to draft it. | assume | Postmortem.drafted goes straight to the end resolved. |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert and so starts the run. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- Decide, DecideLast and Fix can be answered by the on-call engineer or the backup engineer; each form names the one who acknowledged.: A form addresses roles, not the one person who acknowledged earlier. (source: "The engineer who acknowledged")
- When the assistant gives no accepted diagnosis at all, the engine leaves severity empty instead of unset.: The engine puts the values of a refused answer back to the last accepted ones, or to empty; the model cannot unset one. The assistant itself may return only SEV1, SEV2 or SEV3, and escalation.md then says that no severity was given. (source: "a severity from SEV1 to SEV3")

## Assumptions and ambiguities

- An engineer who turns a page down counts as not acknowledging, without waiting for the 15 minutes.: The next person is paged either way, only sooner. (source: "If nobody acknowledges in time")
- An engineer who turns down the decision on the diagnosis hands the incident to the engineering manager.: Escalated is the outcome that hands the work on, as when they give up the mitigation. (source: "The incident ends as resolved, false alarm, or escalated.")
- When the assistant gives no usable diagnosis or postmortem, the incident goes to the engineering manager with what is known.: The source does not say; work people wait for must reach a person, and a SEV1 or SEV2 without its postmortem is not resolved. (source: "the incident is escalated to the engineering manager")
- The hand-over is put to the engineering manager as a form, without a time limit; the run ends escalated whatever they answer.: The source stops the runbook at the escalation and names no one after the manager. (source: "the incident is escalated to the engineering manager and the runbook stops there")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1490 lines of JSON; 1 process(es), 15 leaves (2 agent), 17 states with composites;
- library: 47 generated files, 8870 lines; 34 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  actor role_engineering_manager as engineering manager
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Incident->>Incident_agent: Diagnose (diagnosis.md, acknowledgeNote, alert, diagnoses, rediagnoseReason, sentDiagnose)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, acceptedSeverity, diagnoses, sentDiagnose, severity
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Incident->>role_on_call_engineer: DecideLast: asks decideLast (or backup engineer)
  role_on_call_engineer-->>Incident: answers decideLast
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Note over Incident: Mitigate
  Incident->>role_on_call_engineer: Fix: asks fix (or backup engineer)
  role_on_call_engineer-->>Incident: answers fix
  Incident->>role_incident_commander: Commander: asks commander
  role_incident_commander-->>Incident: answers commander
  Note over Incident: again: Commander —notBack→ Fix
  Incident->>role_engineering_manager: TakeOver: asks takeOver
  role_engineering_manager-->>Incident: answers takeOver
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: Diagnose —failed→ DiagnoseStopped
  Note over Incident: again: PageBackup —acknowledged→ Diagnose
  Note over Incident: again: PageOnCallLate —unanswered→ PageBackup
  Note over Incident: again: DecideLast —handedOver→ HandOver
  Note over Incident: again: Decide —mitigate→ Mitigate
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: Decide —handedOver→ HandOver
  Note over Incident: again: DiagnoseStopped —diagnoseStopped→ HandOver
  Note over Incident: again: PageBackupLate —unanswered→ HandOver
  Note over Incident: again: Mitigate —gaveUp→ HandOver
  Note over Incident: again: Mitigate —confirmed→ Postmortem
  Note over Incident: again: Postmortem —failed→ PostmortemStopped
  Note over Incident: again: PostmortemStopped —postmortemStopped→ HandOver
```

