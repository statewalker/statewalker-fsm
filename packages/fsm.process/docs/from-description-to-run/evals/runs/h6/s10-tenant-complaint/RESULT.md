# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3985 lines) into 75 files (26392 lines). 61 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Complaint
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Complaint 150 pairs, 62 covering routes; 24 ms)
cases: ok (59 table leaves, 23922 cases, 46 from cases.json; 2 events produced only with route data; 1300 ms)
  paths-needed: 31 crossings, 31 covered, 0 no path checks; keep 3 of 26 paths: as-given, ask-review-no-review, real-as-given
  branches: 6 decision branches, 6 taken by a path
PASS       as-given (settled)
PASS       ask-lease-lease-sent (settled)
PASS       ask-lease-withdrawn (withdrawn)
PASS       ask-review-no-review (inadmissible)
PASS       check-admissible-not-admissible-2 (settled)
PASS       check-admissible-withdrawn-asked-again (withdrawn)
PASS       check-admissible-withdrawn (withdrawn)
PASS       draft-early-record-failed (settled)
PASS       draft-early-record-revised (settled)
PASS       early-ask-performed-no-report (settled)
PASS       early-await-follow-up-withdrawn-asked-again (withdrawn)
PASS       early-await-follow-up-withdrawn (withdrawn)
PASS       early-record-by-hand-obligations-not-given (settled)
PASS       inadmissible-asked-again (inadmissible)
PASS       inadmissible (inadmissible)
PASS       landlord-answer-proposed-sets-2 (settled)
PASS       move-hearing-date-moved (recommendation)
PASS       move-hearing-new-date-not-set (recommendation)
PASS       not-performed (notPerformed)
PASS       postponement-left-postponement-spent-settled (settled)
PASS       president-admitted (settled)
PASS       president-confirmed (inadmissible)
PASS       settled (settled)
PASS       tenant-settlement-settlement-accepted (settled)
PASS       withdrawn (withdrawn)
  unproved  Complaint: 80 of 150 pair(s) no path's trace takes, each on a covering route: Lease/AskLease:deadlinePassed, Lease/AskLease:reask, Admission/AskReview:deadlinePassed, Admission/AskReview:withdrawn, Lease/AskLeaseLate:leaseTimeOver, Answer/LandlordAnswer:noAnswer, Answer/LandlordAnswer:deadlinePassed, Answer/LandlordAnswer:withdrawn, Admission/President:withdrawn, Admission/President:reask, Admission/AskReviewLate:reviewTimeOver, StrikeOut:struckOut …
(the paths a deadline ends, the timers shortened:)
PASS       ask-performed-late-reply-time-over (settled)
PASS       ask-performed-no-report (settled)
PASS       ask-performed-not-carried-out (notPerformed)
PASS       ask-postponement-date-kept (recommendation)
PASS       ask-review-late-review-time-over (inadmissible)
PASS       decide-postponement-late-hearing-came (recommendation)
PASS       decide-postponement-postponement-refused-2 (recommendation)
PASS       decide-postponement-postponement-refused (recommendation)
PASS       draft-record-failed (recommendation)
PASS       draft-record-revised (recommendation)
PASS       early-ask-performed-late-reply-time-over (settled)
PASS       early-landlord-signs-early-signature-refused-2 (recommendation)
PASS       early-landlord-signs-early-signature-refused (recommendation)
PASS       early-tenant-signs-early-signature-refused-2 (recommendation)
PASS       early-tenant-signs-early-signature-refused (recommendation)
PASS       hearing-not-agreed (recommendation)
PASS       landlord-answer-contested-sets-2 (recommendation)
PASS       landlord-answer-late-answer-time-over (recommendation)
PASS       landlord-answer-no-answer (recommendation)
PASS       landlord-signs-signature-refused-2 (recommendation)
PASS       landlord-signs-signature-refused (recommendation)
PASS       lease-given-lease-missing-recommendation (recommendation)
PASS       recommend-not-written (recommendation)
PASS       recommend-open-points-open-points-not-written (settled)
PASS       recommendation (recommendation)
PASS       record-by-hand-obligations-not-given (recommendation)
PASS       review-summary-sent-back (recommendation)
PASS       review-summary-summary-taken (recommendation)
PASS       set-hearing-date-not-set (recommendation)
PASS       struck-out (struckOut)
PASS       summary-by-hand-summary-not-given (recommendation)
PASS       tenant-settlement-settlement-refused-2 (recommendation)
PASS       tenant-settlement-settlement-refused (recommendation)
PASS       tenant-signs-signature-refused (recommendation)
PASS       write-summary-failed (recommendation)
PASS       write-summary-revised (recommendation)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the waits pass at once: every path no deadline ends;
- the forms' deadlines pass too: `recommendation`, `struck-out`, `tenant-settlement-settlement-refused`, `early-tenant-signs-early-signature-refused`, `early-landlord-signs-early-signature-refused`, `summary-by-hand-summary-not-given`, `review-summary-sent-back`, `set-hearing-date-not-set`, `ask-postponement-date-kept`, `decide-postponement-postponement-refused`, `record-by-hand-obligations-not-given`, `landlord-signs-signature-refused`, `recommend-not-written`, `recommend-open-points-open-points-not-written`, `ask-performed-not-carried-out`, `ask-performed-no-report`, `ask-review-late-review-time-over`, `landlord-answer-late-answer-time-over`, `early-ask-performed-late-reply-time-over`, `decide-postponement-late-hearing-came` and 16 more.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Complaint/CloseInadmissible: closedInadmissible → the end inadmissible: sent as inadmissible
EVENT   Complaint/StrikeOut: closedStruckOut → the end struckOut: sent as struckOut
EVENT   Complaint/CloseRecommendation: closedRecommendation → the end recommendation: sent as recommendation
EVENT   Complaint/CloseSettled: closedSettled → the end settled: sent as settled
EVENT   Complaint/Certify: closedNotPerformed → the end notPerformed: sent as notPerformed
```

## Findings

None is open. The compiler dropped 1 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `settled` | `settled` | the shortest route to the end `settled` |
| `recommendation` | `recommendation` | the shortest route to the end `recommendation` |
| `not-performed` | `notPerformed` | the shortest route to the end `notPerformed` |
| `inadmissible` | `inadmissible` | the shortest route to the end `inadmissible` |
| `struck-out` | `struckOut` | the shortest route to the end `struckOut` |
| `withdrawn` | `withdrawn` | the shortest route to the end `withdrawn` |
| `president-admitted` | `settled` | `President` sends `admitted` back to `LeaseGiven` once |
| `tenant-settlement-settlement-accepted` | `settled` | `TenantSettlement` sends `settlementAccepted` back to `DraftEarlyRecord` once |
| `tenant-settlement-settlement-refused` | `recommendation` | `TenantSettlement` sends `settlementRefused` back to `WriteSummary` once |
| `early-record-by-hand-obligations-not-given` | `settled` | `EarlyRecordByHand` sends `obligationsNotGiven` back to `EarlyRecordByHand` twice, the second round with the same answers |
| `early-tenant-signs-early-signature-refused` | `recommendation` | `EarlyTenantSigns` sends `earlySignatureRefused` back to `WriteSummary` once |
| `early-landlord-signs-early-signature-refused` | `recommendation` | `EarlyLandlordSigns` sends `earlySignatureRefused` back to `WriteSummary` once |
| `summary-by-hand-summary-not-given` | `recommendation` | `SummaryByHand` sends `summaryNotGiven` back to `SummaryByHand` twice, the second round with the same answers |
| `review-summary-sent-back` | `recommendation` | `ReviewSummary` sends `sentBack` back to `WriteSummary` twice, the second round with the same answers |
| `set-hearing-date-not-set` | `recommendation` | `SetHearing` sends `dateNotSet` back to `SetHearing` twice, the second round with the same answers |
| `move-hearing-date-moved` | `recommendation` | `MoveHearing` sends `dateMoved` back to `TellHearing` once |
| `move-hearing-new-date-not-set` | `recommendation` | `MoveHearing` sends `newDateNotSet` back to `MoveHearing` twice, the second round with the same answers |
| `ask-postponement-date-kept` | `recommendation` | `AskPostponement` sends `dateKept` back to `AskPostponement` twice, the second round with the same answers |
| `decide-postponement-postponement-refused` | `recommendation` | `DecidePostponement` sends `postponementRefused` back to `AskPostponement` twice, the second round with the same answers |
| `record-by-hand-obligations-not-given` | `recommendation` | `RecordByHand` sends `obligationsNotGiven` back to `RecordByHand` twice, the second round with the same answers |
| `landlord-signs-signature-refused` | `recommendation` | `LandlordSigns` sends `signatureRefused` back to `Recommend` once |
| `recommend-not-written` | `recommendation` | `Recommend` sends `notWritten` back to `Recommend` twice, the second round with the same answers |
| `recommend-open-points-open-points-not-written` | `settled` | `RecommendOpenPoints` sends `openPointsNotWritten` back to `RecommendOpenPoints` twice, the second round with the same answers |
| `ask-performed-not-carried-out` | `notPerformed` | `AskPerformed` sends `notCarriedOut` back to `Certify` once |
| `ask-performed-no-report` | `settled` | `AskPerformed` sends `noReport` back to `CloseSettled` once |
| `ask-review-late-review-time-over` | `inadmissible` | `AskReviewLate` sends `reviewTimeOver` back to `CloseInadmissible` once |
| `landlord-answer-late-answer-time-over` | `recommendation` | `LandlordAnswerLate` sends `answerTimeOver` back to `WriteSummary` once |
| `early-ask-performed-late-reply-time-over` | `settled` | `EarlyAskPerformedLate` sends `replyTimeOver` back to `CloseSettled` once |
| `decide-postponement-late-hearing-came` | `recommendation` | `DecidePostponementLate` sends `hearingCame` back to `Hearing` once |
| `ask-performed-late-reply-time-over` | `settled` | `AskPerformedLate` sends `replyTimeOver` back to `CloseSettled` once |
| `draft-early-record-revised` | `settled` | the check sends a malformed answer back once: `DraftEarlyRecord` |
| `write-summary-revised` | `recommendation` | the check sends a malformed answer back once: `WriteSummary` |
| `draft-record-revised` | `recommendation` | the check sends a malformed answer back once: `DraftRecord` |
| `check-admissible-withdrawn` | `withdrawn` | `CheckAdmissible` is cancelled: `withdrawn` |
| `early-await-follow-up-withdrawn` | `withdrawn` | `EarlyAwaitFollowUp` is cancelled: `withdrawn` |
| `check-admissible-not-admissible-2` | `settled` | `CheckAdmissible` sends `notAdmissible`, declined |
| `ask-review-no-review` | `inadmissible` | `AskReview` sends `noReview`, declined |
| `president-confirmed` | `inadmissible` | `President` sends `confirmed`, declined |
| `ask-lease-lease-sent` | `settled` | `AskLease` sends `leaseSent` |
| `ask-lease-withdrawn` | `withdrawn` | `AskLease` sends `withdrawn`, declined |
| `landlord-answer-no-answer` | `recommendation` | `LandlordAnswer` sends `noAnswer`, declined |
| `tenant-settlement-settlement-refused-2` | `recommendation` | `TenantSettlement` sends `settlementRefused`, declined |
| `draft-early-record-failed` | `settled` | `DraftEarlyRecord` sends `failed` |
| `early-tenant-signs-early-signature-refused-2` | `recommendation` | `EarlyTenantSigns` sends `earlySignatureRefused`, declined |
| `early-landlord-signs-early-signature-refused-2` | `recommendation` | `EarlyLandlordSigns` sends `earlySignatureRefused`, declined |
| `early-ask-performed-no-report` | `settled` | `EarlyAskPerformed` sends `noReport`, declined |
| `write-summary-failed` | `recommendation` | `WriteSummary` sends `failed` |
| `review-summary-summary-taken` | `recommendation` | `ReviewSummary` sends `summaryTaken`, declined |
| `decide-postponement-postponement-refused-2` | `recommendation` | `DecidePostponement` sends `postponementRefused`, declined |
| `hearing-not-agreed` | `recommendation` | `Hearing` sends `notAgreed`, declined |
| `draft-record-failed` | `recommendation` | `DraftRecord` sends `failed` |
| `tenant-signs-signature-refused` | `recommendation` | `TenantSigns` sends `signatureRefused`, declined |
| `landlord-signs-signature-refused-2` | `recommendation` | `LandlordSigns` sends `signatureRefused`, declined |
| `landlord-answer-contested-sets-2` | `recommendation` | `LandlordAnswer` sets `landlordDocuments` where not `has(answer.documents)` |
| `landlord-answer-proposed-sets-2` | `settled` | `LandlordAnswer` sets `landlordStatement` where not `has(answer.statement)`, `landlordDocuments` where not `has(answer.documents)` |
| `lease-given-lease-missing-recommendation` | `recommendation` | `LeaseGiven` sends `leaseMissing`, then the end `recommendation` |
| `postponement-left-postponement-spent-settled` | `settled` | `PostponementLeft` sends `postponementSpent`, then the end `settled` |
| `as-given` | `settled` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `early-await-follow-up-withdrawn-asked-again` | `withdrawn` | `EarlyAwaitFollowUp` is cancelled: `withdrawn`; asked again first (a needed answer left blank, a cancel declined): `File`, `LandlordAnswer`, `EarlyLandlordSigns`, `EarlyAwaitFollowUp` (speculative) |
| `inadmissible-asked-again` | `inadmissible` | the shortest route to the end `inadmissible`; asked again first (a needed answer left blank, a cancel declined): `CheckAdmissible`, `AskReview` (speculative) |
| `check-admissible-withdrawn-asked-again` | `withdrawn` | `CheckAdmissible` is cancelled: `withdrawn`; asked again first (a needed answer left blank, a cancel declined): `CheckAdmissible` (speculative) |

Notes:
- path check-admissible-not-admissible dropped: not realizable by the generated data (CheckAdmissible sends reask, not notAdmissible)
- Complaint: a cancel during DraftEarlyRecord, WriteSummary, DraftRecord takes effect at the next step that waits

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `refusedBeforeHearing` | When a party refuses to sign a record drawn up without a hearing (the landlord accepted the claim, or the tenant the settlement), what comes next? | The case goes to a hearing. The refused record counts as no agreement, but the conciliator should not write a recommendation on a case they have not heard. This matches step 7, where a refused proposal leads to a hearing. A refusal to sign at the hearing itself still leads to the recommendation. | assume | EarlyRecord: a refusal of EarlyTenantSigns or EarlyLandlordSigns goes to the Summary phase and a hearing; a refusal of TenantSigns or LandlordSigns goes to Recommend. |
| `agent-failure:Complaint.steps[DraftRecord].next.failed` | when an agent step of Complaint fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? DraftRecord | No, the run should not end failed. Keep everything done so far and hand the drafting to a person (a legal assistant in the registry), who writes the record of agreement. The process then continues to signature as usual. A drafting failure is not one of the results a file can close with. | assume | DraftRecord and DraftEarlyRecord route failed and checkFailed to RecordByHand and EarlyRecordByHand (role registry assistant), then to the signatures. |
| `settlementAccepted` | When the tenant accepts the settlement proposal, is a record of agreement drafted and signed, then followed up, as in step 10? | Yes, as for an accepted claim: a record of agreement is drafted and signed by both parties, then followed up after 60 days. The text says 'For an agreement or a partial agreement, the assistant drafts a record of agreement' and 'An agreement is followed up'. Treating an accepted proposal as an agreement is practice, not stated in the text. | fact | TenantSettlement sends settlementAccepted to the EarlyRecord phase, then EarlyAwaitFollowUp and EarlyAskPerformed. |
| `partialResult` | Is a partial agreement followed up after 60 days, and which result does its file state? | Followed up: the file states settled or not performed, and mentions the recommendation on the points left out. A partial agreement is signed with obligations (who does what and by when), so the tenant needs the same follow-up and certificate. | assume | PointsLeft goes through OpenPoints to AwaitFollowUp; CloseSettled and Certify mention the recommendation in closing.md. |
| `noReport` | When the tenant does not say whether the agreement was carried out, how is the file closed? | Settled, noting that no performance was reported. The text gives the certificate only 'If not' carried out, and silence does not establish that. Allow a reasonable time to reply, for example 15 days, before closing. | assume | AskPerformed and EarlyAskPerformed have a deadline of 15 days; their replyTimeOver and noReport go to CloseSettled, whose closing.md says that no performance was reported. |
| `assistantKind` | Is the legal assistant who writes the summary and drafts the record an AI agent or a person? | An AI agent is acceptable for the summary and the draft record, provided it takes no side and suggests no outcome. The conciliator can send the summary back for correction, and both parties must sign the record. A person takes over if the agent cannot produce a valid draft. | assume | Role assistant is an agent; WriteSummary's brief takes no side and suggests no outcome; ReviewSummary sends back; SummaryByHand, RecordByHand and EarlyRecordByHand hand over to the registry assistant. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- On a withdrawal no letter to the landlord and no closing.md is written: the run stops at the end withdrawn, whose output landlordNotified says whether the landlord must be told.: A withdrawal allowed at any point stops the run at its end; no step can follow it. (source: "The file is then closed and the landlord, if already notified, is told")
- The review, lease and answer periods (15, 10 and 30 days) are fixed durations on their forms; changing reviewDays or answerDays changes only the letters.: A form's deadline takes a fixed duration, not a parameter. (source: "within 15 days")
- Complaint: a cancel turned down in AskReview, LandlordAnswer, EarlyAskPerformed is not offered again there: to offer it anew the step would start over: its children stopped, its timer from the beginning; the next step that waits offers it

## Assumptions and ambiguities

- The assistant drafts the record of agreement also when the landlord accepts the claim.: Step 5 has the registry draw it up but points to step 10, where the assistant drafts it. (source: "the registry draws up a record of agreement (step 10)")
- The tenant signs first, then the landlord; the 60 days run from the second signature.: The source gives no order. (source: "both parties sign it")
- Where an agreement is signed without a hearing, the tenant can withdraw the complaint until its file closes.: The source ends the right to withdraw at the hearing, and in such a case none is held. (source: "at any time before the hearing")
- Letters and notices are files the run writes; how they are sent is left to the registry.: The source names no system or channel. (source: "tells both parties")
- The registry judges the age of the facts from the date the tenant gives.: The source leaves the check to the registry. (source: "The registry checks that the complaint is admissible")
- A registry, conciliator or registry assistant who turns down the form for the hearing date, the recommendation, the summary or the record is asked again.: The case cannot go on without it, and no result the source names fits. (source: "The registry sets the hearing date")
- The registry gives the day it sets the hearing, and the landlord the date of the last signature; the notice period and the 60 days are counted from these. A hearing starts at nine o'clock UTC.: Rules cannot read the clock, and the source gives no hour. (source: "at least 15 days ahead")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Complaint/DraftEarlyRecord` | assistant | normal | medium | `recordDrafted` |
| `Complaint/WriteSummary` | assistant | normal | medium | `summarised` |
| `Complaint/DraftRecord` | assistant | normal | medium | `recordDrafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3985 lines of JSON; 1 process(es), 59 leaves (3 agent), 69 states with composites;
- library: 75 generated files, 26392 lines; 61 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Complaint
sequenceDiagram
  participant Complaint as Complaint
  actor role_tenant as tenant
  actor role_registry as registry
  actor role_president as president
  actor role_landlord as landlord
  participant Complaint_agent as Complaint agent
  actor role_registry_assistant as registry assistant
  actor role_conciliator as conciliator
  Complaint->>role_tenant: File: asks file
  role_tenant-->>Complaint: answers file
  Note over Complaint: Admission
  Complaint->>role_registry: CheckAdmissible: asks checkAdmissible
  role_registry-->>Complaint: answers checkAdmissible
  Complaint->>role_tenant: CheckAdmissible: asks withdrawCheckAdmissible
  role_tenant-->>Complaint: answers withdrawCheckAdmissible
  Complaint->>role_tenant: AskReview: asks askReview
  role_tenant-->>Complaint: answers askReview
  Complaint->>role_tenant: AskReview: asks withdrawAskReview
  role_tenant-->>Complaint: answers withdrawAskReview
  Complaint->>role_president: President: asks president
  role_president-->>Complaint: answers president
  Complaint->>role_tenant: President: asks withdrawPresident
  role_tenant-->>Complaint: answers withdrawPresident
  Note over Complaint: Lease
  Complaint->>role_tenant: AskLease: asks askLease
  role_tenant-->>Complaint: answers askLease
  Note over Complaint: Answer
  Complaint->>role_landlord: LandlordAnswer: asks landlordAnswer
  role_landlord-->>Complaint: answers landlordAnswer
  Complaint->>role_tenant: LandlordAnswer: asks withdrawLandlordAnswer
  role_tenant-->>Complaint: answers withdrawLandlordAnswer
  Complaint->>role_tenant: TenantSettlement: asks tenantSettlement
  role_tenant-->>Complaint: answers tenantSettlement
  Complaint->>role_tenant: TenantSettlement: asks withdrawTenantSettlement
  role_tenant-->>Complaint: answers withdrawTenantSettlement
  Note over Complaint: EarlyRecord
  Complaint->>Complaint_agent: DraftEarlyRecord (record.md, complaint, sentDraftEarlyRecord, terms)
  Complaint_agent-->>Complaint: record.md, DraftEarlyRecord_rounds, obligations, recordStopped, sentDraftEarlyRecord, sentDraftRecord
  Complaint->>role_tenant: EarlyTenantSigns: asks earlyTenantSigns
  role_tenant-->>Complaint: answers earlyTenantSigns
  Complaint->>role_tenant: EarlyTenantSigns: asks withdrawEarlyTenantSigns
  role_tenant-->>Complaint: answers withdrawEarlyTenantSigns
  Complaint->>role_landlord: EarlyLandlordSigns: asks earlyLandlordSigns
  role_landlord-->>Complaint: answers earlyLandlordSigns
  Complaint->>role_tenant: EarlyLandlordSigns: asks withdrawEarlyLandlordSigns
  role_tenant-->>Complaint: answers withdrawEarlyLandlordSigns
  Complaint->>role_registry_assistant: EarlyRecordByHand: asks earlyRecordByHand
  role_registry_assistant-->>Complaint: answers earlyRecordByHand
  Complaint->>role_tenant: EarlyRecordByHand: asks withdrawEarlyRecordByHand
  role_tenant-->>Complaint: answers withdrawEarlyRecordByHand
  Note over Complaint: again: DraftEarlyRecordFailed —draftEarlyRecordFailed→ EarlyRecordByHand
  Note over Complaint: again: FileEarlyRecord —recordFiled→ EarlyTenantSigns
  Note over Complaint: Summary
  Complaint->>Complaint_agent: WriteSummary (summary.md, complaint, corrections, landlordAnswer, landlordDocuments, landlordStatement, lease, refusedRecord, sentWriteSummary)
  Complaint_agent-->>Complaint: summary.md, WriteSummary_rounds, sentWriteSummary, summaryStopped
  Complaint->>role_conciliator: ReviewSummary: asks reviewSummary
  role_conciliator-->>Complaint: answers reviewSummary
  Complaint->>role_tenant: ReviewSummary: asks withdrawReviewSummary
  role_tenant-->>Complaint: answers withdrawReviewSummary
  Complaint->>role_registry_assistant: SummaryByHand: asks summaryByHand
  role_registry_assistant-->>Complaint: answers summaryByHand
  Complaint->>role_tenant: SummaryByHand: asks withdrawSummaryByHand
  role_tenant-->>Complaint: answers withdrawSummaryByHand
  Note over Complaint: again: ReviewSummary —sentBack→ WriteSummary
  Note over Complaint: again: WriteSummaryFailed —writeSummaryFailed→ SummaryByHand
  Note over Complaint: again: FileSummary —summaryFiled→ ReviewSummary
  Complaint->>role_tenant: EarlyAwaitFollowUp: asks withdrawEarlyAwaitFollowUp
  role_tenant-->>Complaint: answers withdrawEarlyAwaitFollowUp
  Note over Complaint: Scheduling
  Complaint->>role_registry: SetHearing: asks setHearing
  role_registry-->>Complaint: answers setHearing
  Complaint->>role_tenant: SetHearing: asks withdrawSetHearing
  role_tenant-->>Complaint: answers withdrawSetHearing
  Complaint->>role_tenant: AwaitHearing: asks withdrawAwaitHearing
  role_tenant-->>Complaint: answers withdrawAwaitHearing
  Complaint->>role_landlord: AskPostponement: asks askPostponement (or tenant)
  role_landlord-->>Complaint: answers askPostponement
  Complaint->>role_tenant: AskPostponement: asks withdrawAskPostponement
  role_tenant-->>Complaint: answers withdrawAskPostponement
  Complaint->>role_conciliator: DecidePostponement: asks decidePostponement
  role_conciliator-->>Complaint: answers decidePostponement
  Complaint->>role_tenant: DecidePostponement: asks withdrawDecidePostponement
  role_tenant-->>Complaint: answers withdrawDecidePostponement
  Complaint->>role_registry: MoveHearing: asks moveHearing
  role_registry-->>Complaint: answers moveHearing
  Complaint->>role_tenant: MoveHearing: asks withdrawMoveHearing
  role_tenant-->>Complaint: answers withdrawMoveHearing
  Note over Complaint: again: DecidePostponement —postponementRefused→ AskPostponement
  Note over Complaint: again: MoveHearing —dateMoved→ TellHearing
  Complaint->>role_tenant: EarlyAskPerformed: asks earlyAskPerformed
  role_tenant-->>Complaint: answers earlyAskPerformed
  Complaint->>role_tenant: EarlyAskPerformed: asks withdrawEarlyAskPerformed
  role_tenant-->>Complaint: answers withdrawEarlyAskPerformed
  Complaint->>role_conciliator: Hearing: asks hearing
  role_conciliator-->>Complaint: answers hearing
  Note over Complaint: Record
  Complaint->>Complaint_agent: DraftRecord (record.md, complaint, sentDraftRecord, terms)
  Complaint_agent-->>Complaint: record.md, DraftRecord_rounds, obligations, recordStopped, sentDraftEarlyRecord, sentDraftRecord
  Complaint->>role_tenant: TenantSigns: asks tenantSigns
  role_tenant-->>Complaint: answers tenantSigns
  Complaint->>role_landlord: LandlordSigns: asks landlordSigns
  role_landlord-->>Complaint: answers landlordSigns
  Complaint->>role_registry_assistant: RecordByHand: asks recordByHand
  role_registry_assistant-->>Complaint: answers recordByHand
  Note over Complaint: again: DraftRecordFailed —draftRecordFailed→ RecordByHand
  Note over Complaint: again: FileRecord —recordFiled→ TenantSigns
  Note over Complaint: Recommendation
  Complaint->>role_conciliator: Recommend: asks recommend
  role_conciliator-->>Complaint: answers recommend
  Note over Complaint: OpenPoints
  Complaint->>role_conciliator: RecommendOpenPoints: asks recommendOpenPoints
  role_conciliator-->>Complaint: answers recommendOpenPoints
  Complaint->>role_tenant: AskPerformed: asks askPerformed
  role_tenant-->>Complaint: answers askPerformed
  Note over Complaint: again: Admission —admitted→ Lease
  Note over Complaint: again: Admission —confirmed→ CloseInadmissible
  Note over Complaint: again: Admission —reviewTimeOver→ CloseInadmissible
  Note over Complaint: again: Lease —leaseSent→ Answer
  Note over Complaint: again: Answer —noAnswer→ Summary
  Note over Complaint: again: Answer —settlementAccepted→ EarlyRecord
  Note over Complaint: again: Answer —settlementRefused→ Summary
  Note over Complaint: again: Answer —answerTimeOver→ Summary
  Note over Complaint: again: EarlyRecord —earlySignatureRefused→ Summary
  Note over Complaint: again: Scheduling —hearingDue→ Hearing
  Note over Complaint: again: Scheduling —hearingCame→ Hearing
  Note over Complaint: again: EarlyAskPerformed —noReport→ CloseSettled
  Note over Complaint: again: Hearing —partlyAgreed→ Record
  Note over Complaint: again: EarlyAskPerformedLate —replyTimeOver→ CloseSettled
  Note over Complaint: again: Record —signatureRefused→ Recommendation
  Note over Complaint: again: OpenPoints —openPointsTold→ AwaitFollowUp
  Note over Complaint: again: AskPerformed —carriedOut→ CloseSettled
  Note over Complaint: again: AskPerformed —notCarriedOut→ Certify
  Note over Complaint: again: AskPerformed —noReport→ CloseSettled
  Note over Complaint: again: AskPerformedLate —replyTimeOver→ CloseSettled
```

