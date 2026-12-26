# Triage: result

## Summary

The library has one process, `Triage` (`processes/Triage`). It moves one issue or external PR through the triage roles in three parts:

- **Select**: interpret the ask, then resolve the named number or list requests and let the maintainer pick.
- **Evaluate**: read the roles, gather context, recommend, verify, grill, and settle category and state with the maintainer.
- **Apply**: draft the comment, confirm, record a rejected enhancement, change the tracker.

**Main limit:** the static check passes, but only 1 of the 82 paths (the missing label mapping) could be generated and run. The other 81 routes are unexercised, because the simulated data always has an empty `roleLabels`. Try the process on a test tracker before relying on it.

## Verification

From `logs/check/summary.txt` (the check exited 0; `validate --strict` reports the library valid). It was not re-run while writing this report.

```
static: ok, 29 warning(s) (1 processes, 32/32 states reached, 12 ends witnessed; 28 table leaves, 11953 cases; 101 reads checked)
paths: 1 generated for Triage (1 pass, 0 fail), 81 not generated; ends 1/10, decision branches 1/53
```

There are no `ERROR` lines. The 29 `warn` lines (first line of each, as logged):

- `` warn  RULE  NO CASE       Triage/Select/Pick: requestChosen: no case makes its rule hold (when forms.pick.status == "answered" && has(forms.pick.value.number) && vars.listed.exists(i, i.number == forms.pick.value.nu); it reads forms.pick.value.number, vars.listed together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes unmapped, not mapped (the route's earlier inputs decide it)) ``
  The checker built no data that makes this rule of Pick hold, so the branch is unexercised. It needs a case in `processes/cases.json` or a test run.
- `` warn  RULE  GAP           Triage/Evaluate/RouteRoles: 38 of 133 cases match no rule with every form answered and no re-ask, e.g. inspection.stateRoles=absent; inspection.categoryRoles=absent; request.namedState=absent; request.instruction=absent; inspection.reporterReplied=absent ``
  No rule matches when the checker builds `inspection` without fields its schema requires (stateRoles, categoryRoles, reporterReplied, category). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  SET FAILS     Triage/Evaluate/RouteRoles: inEvaluation: its when holds but its set or reason fails in 99 cases, e.g. inspection.stateRoles=absent; inspection.categoryRoles=absent; request.namedState=absent; request.instruction=absent; inspection.reporterReplied=absent: No such key: stateRoles ``
  The rule's `set` errors when the checker builds `inspection` without fields its schema requires (stateRoles, categoryRoles, reporterReplied, category). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  SET FAILS     Triage/Evaluate/RouteRoles: awaitsTriage: its when holds but its set or reason fails in 9 cases, e.g. inspection.stateRoles=[]; inspection.categoryRoles=absent; request.namedState=absent; request.instruction=absent; inspection.reporterReplied=absent: No such key: categoryRoles ``
  The rule's `set` errors when the checker builds `inspection` without fields its schema requires (stateRoles, categoryRoles, reporterReplied, category). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  SET FAILS     Triage/Evaluate/RouteRoles: conflicting: its when holds but its set or reason fails in 4 cases, e.g. inspection.stateRoles=["x","y"]; inspection.categoryRoles=absent; request.namedState=absent; request.instruction=absent; inspection.reporterReplied=absent: No such key: categoryRoles ``
  The rule's `set` errors when the checker builds `inspection` without fields its schema requires (stateRoles, categoryRoles, reporterReplied, category). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  SET FAILS     Triage/Evaluate/RouteRoles: named: its when holds but its set or reason fails in 24 cases, e.g. inspection.stateRoles=absent; inspection.categoryRoles=absent; request.namedState="x"; request.instruction=absent; inspection.reporterReplied=absent: No such key: stateRoles ``
  The rule's `set` errors when the checker builds `inspection` without fields its schema requires (stateRoles, categoryRoles, reporterReplied, category). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  NO CASE       Triage/Evaluate/ResolveConflict: resolved: no case makes its rule hold (when forms.conflict.status == "answered"); unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes unmapped, not mapped (the route's earlier inputs decide it)) ``
  The checker built no data that makes this rule of ResolveConflict hold, so the branch is unexercised. It needs a case in `processes/cases.json` or a test run.
- `` warn  RULE  GAP           Triage/Evaluate/ResolveConflict: 25 of 58 cases match no rule with every form answered and no re-ask, e.g. conflict answered {"state":"needs-triage"}; inspection.categoryRoles=absent; inspection.reporterReplied=absent; inspection.category=absent ``
  No rule matches when the checker builds `inspection` without fields its schema requires (stateRoles, categoryRoles, reporterReplied, category). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  SET FAILS     Triage/Evaluate/ResolveConflict: resolved: its when holds but its set or reason fails in 25 cases, e.g. conflict answered {"state":"needs-triage"}; inspection.categoryRoles=absent; inspection.reporterReplied=absent; inspection.category=absent: No such key: categoryRoles ``
  The rule's `set` errors when the checker builds `inspection` without fields its schema requires (stateRoles, categoryRoles, reporterReplied, category). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  NO CASE       Triage/Evaluate/MarkNeedsTriage: marked: no case makes its rule hold (when outputs.event == "marked" && params.roleLabels["needs-triage"] in outputs.labelsNow); it reads params.roleLabels, outputs.labelsNow together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes unmapped, not mapped (the route's earlier inputs decide it)) ``
  The checker built no data that makes this rule of MarkNeedsTriage hold, so the branch is unexercised. It needs a case in `processes/cases.json` or a test run.
- `` warn  RULE  NO CASE       Triage/Evaluate/NextStep: grill: no case makes its rule hold (when vars.targetState != "wontfix" && vars.grill && !vars.grilled); it reads vars.targetState, vars.grill, vars.grilled together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes unmapped, not mapped (the route's earlier inputs decide it)) ``
  The checker built no data that makes this rule of NextStep hold, so the branch is unexercised. It needs a case in `processes/cases.json` or a test run.
- `` warn  RULE  NO CASE       Triage/Evaluate/AskRound: asked: no case makes its rule hold (when outputs.event == "asked" && !vars.stopGrilling && has(outputs.roundQuestions) && size(outputs.roundQuestions) > 0); it reads vars.stopGrilling, outputs.roundQuestions together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes unmapped, not mapped (the route's earlier inputs decide it)) ``
  The checker built no data that makes this rule of AskRound hold, so the branch is unexercised. It needs a case in `processes/cases.json` or a test run.
- `` warn  RULE  NO CASE       Triage/Evaluate/SettleDirection: unusual: no case makes its rule hold (when !vars.transitionConfirmed && vars.targetState != vars.currentState && vars.currentState != "needs-triage" && !(vars.curr); it reads vars.transitionConfirmed, vars.targetState, vars.currentState, vars.inspection together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes unmapped, not mapped (the route's earlier inputs decide it)) ``
  The checker built no data that makes this rule of SettleDirection hold, so the branch is unexercised. It needs a case in `processes/cases.json` or a test run.
- `` warn  RULE  NO CASE       Triage/Evaluate/FlagTransition: redirect: no case makes its rule hold (when forms.transition.status == "answered" && !vars.override); unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes unmapped, not mapped (the route's earlier inputs decide it)) ``
  The checker built no data that makes this rule of FlagTransition hold, so the branch is unexercised. It needs a case in `processes/cases.json` or a test run.
- `` warn  RULE  GAP           Triage/Apply/CheckBrief: 195 of 461 cases match no rule with every form answered and no re-ask, e.g. outcome.state=absent; outcome.override=absent; outcome.grilled=absent; outcome.category=absent; outcome.wontfixReason=absent; roleLabels={} ``
  No rule matches when the checker builds `outcome` without fields its schema requires (category, state, override, grilled). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  SET FAILS     Triage/Apply/CheckBrief: briefSettled: its when holds but its set or reason fails in 195 cases, e.g. outcome.state=absent; outcome.override=absent; outcome.grilled=absent; outcome.category=absent; outcome.wontfixReason=absent; roleLabels={}: No such key: state ``
  The rule's `set` errors when the checker builds `outcome` without fields its schema requires (category, state, override, grilled). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  SET FAILS     Triage/Apply/CheckBrief: briefOptional: its when holds but its set or reason fails in 6 cases, e.g. outcome.state="ready-for-agent"; outcome.override=true; outcome.grilled=false; outcome.category=absent; outcome.wontfixReason=absent; roleLabels={}: No such key: category ``
  The rule's `set` errors when the checker builds `outcome` without fields its schema requires (category, state, override, grilled). The example given is such a case; we infer that the others are too and cannot occur at run time, but not every case was inspected.
- `` warn  RULE  UNREACHED     Triage/Select/Pick: rule 1 (requestChosen) never holds in 655 cases ``
  No generated case reaches this rule (or only behind an earlier one). Same coverage limit; the rule is unproved, not shown wrong.
- `` warn  RULE  UNREACHED     Triage/Evaluate/ResolveConflict: rule 1 (resolved) holds only where an earlier rule holds first in 58 cases ``
  No generated case reaches this rule (or only behind an earlier one). Same coverage limit; the rule is unproved, not shown wrong.
- `` warn  RULE  UNREACHED     Triage/Evaluate/MarkNeedsTriage: rule 1 (marked) never holds in 17 cases ``
  No generated case reaches this rule (or only behind an earlier one). Same coverage limit; the rule is unproved, not shown wrong.
- `` warn  RULE  UNREACHED     Triage/Evaluate/NextStep: rule 2 (grill) never holds in 87 cases ``
  No generated case reaches this rule (or only behind an earlier one). Same coverage limit; the rule is unproved, not shown wrong.
- `` warn  RULE  UNREACHED     Triage/Evaluate/AskRound: rule 1 (asked) never holds in 59 cases ``
  No generated case reaches this rule (or only behind an earlier one). Same coverage limit; the rule is unproved, not shown wrong.
- `` warn  RULE  UNREACHED     Triage/Evaluate/SettleDirection: rule 2 (unusual) never holds in 254 cases ``
  No generated case reaches this rule (or only behind an earlier one). Same coverage limit; the rule is unproved, not shown wrong.
- `` warn  RULE  UNREACHED     Triage/Evaluate/FlagTransition: rule 3 (redirect) never holds in 197 cases ``
  No generated case reaches this rule (or only behind an earlier one). Same coverage limit; the rule is unproved, not shown wrong.
- `` warn  DATA  READ BEFORE WRITE Triage/Resolve instruction: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:referenceNamed) ``
  `instruction` is set on both ways into Resolve (the `referenceNamed` rule requires it; Pick's `unlistedNamed` sets it), which the data-flow check does not count. No defect seen.
- `` warn  DATA  READ BEFORE WRITE Triage/Resolve namedState: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:referenceNamed) ``
  `namedState` is set on both ways into Resolve (the `referenceNamed` rule requires it; Pick's `unlistedNamed` sets it), which the data-flow check does not count. No defect seen.
- `` warn  DATA  READ BEFORE WRITE Triage/Resolve number: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:referenceNamed) ``
  `number` is set on both ways into Resolve (the `referenceNamed` rule requires it; Pick's `unlistedNamed` sets it), which the data-flow check does not count. No defect seen.
- `` warn  DATA  READ BEFORE WRITE Triage/Recommend searched: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:referenceNamed Resolve:requestChosen ReadRoles:read RouteRoles:named SettleDirection:unusual FlagTransition:redirect) ``
  The flagged route takes a named state (`override` true) and then `redirect`, whose rule requires `!vars.override`, so it cannot happen. The other ways into Recommend pass GatherContext.
- `` warn  DATA  READ BEFORE WRITE Triage/AnswerRound roundQuestions: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:referenceNamed Resolve:requestChosen ReadRoles:read RouteRoles:inEvaluation GatherContext:gathered Recommend:directed NextStep:grill AskRound:asked) ``
  AnswerRound is entered only on `asked`, whose rule requires a non-empty `roundQuestions`. No defect seen.

## Hierarchy

Depth reached: 1 (the three parts; none was split into sub-parts). Refinement rounds: 4; verify rounds: 2.

- **Select** (depth 1, no sub-parts). States: CheckSetup, TellSetup, Interpret, Resolve, ListRequests, Pick.
- **Evaluate** (depth 1, no sub-parts). States: ReadRoles, RouteRoles, ResolveConflict, MarkNeedsTriage, GatherContext, Recommend, NextStep, VerifyClaim, ReportVerification, AskRound, AnswerRound, ReviewGrilled, SettleDirection, CompleteDirection, FlagTransition.
- **Apply** (depth 1, no sub-parts). States: CheckBrief, AskBrief, Draft, Confirm, RecordRejection, Act, NameAppliedEnd.

Flattened because it hid no data: `Grill` (in Evaluate; its states AskRound, AnswerRound and ReviewGrilled sit directly in Evaluate). Unrefined: none. Missing: none.

## Restarts

- Level 0, round 1. Asked by Evaluate (owner: root). Change: add the exit `directionDeclined` to Evaluate. Why: `outcomeSettled` was its only exit, so a declined or expired form had nowhere to go. Outcome: sent to Revise.
- Level 0, round 2 (revision by the root). Asked by: not recorded (it answers the round 1 request). Change: Evaluate's contract changed and Evaluate was refined again. Why: with no direction, no category and state is fixed, so Apply must not run. Outcome: accepted; `directionDeclined` ends the run with its own end. Apply's contract is unchanged.

## Ambiguities

- **q1. When verification fails (the bug does not reproduce, or the PR diff does not do what it claims), where does the request go?** Answer used: Report to the maintainer and wait for them to choose the state. The report may recommend one, but a failed check never closes the request by itself.
- **q2. What happens to a needs-info request if the reporter never replies?** Answer used: It stays in `needs-info` until the reporter replies or the maintainer overrides. No timer, reminder or automatic close.
- **q3. After verification and grilling, must the maintainer confirm the final outcome before it is applied (labels, comment, close)?** Answer used: Yes. Every outcome is confirmed before it is applied; one short confirmation covers role changes, comment and close.

Assumptions recorded by parts: none found (no notes in the charts; `residue.json` is empty).

## Departures

Residue: none (`logs/residue.json` has no states).

Noticed while writing this report. These are not in the residue and were not changed:

- Only TellSetup and Pick address the `maintainer` role. The nine forms in Evaluate and Apply address any person, including the confirmation before the tracker is changed.
- "The maintainer can override at any time": a different state can be chosen at the forms or by invoking triage again, not by interrupting a running step.
- On the quick-override route GatherContext is skipped, so prior triage notes are not presented as an updated picture ("Resuming a previous session"). Draft still reads the comments.
- MarkNeedsTriage changes a label before any confirmation. It follows "an unlabeled issue normally goes to `needs-triage` first", and a later decline leaves that label in place.

## Sequence

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  actor role_maintainer as maintainer
  participant Triage_agent as Triage agent
  actor Person
  Note over Triage: Select
  Triage->>role_maintainer: TellSetup: asks notice
  role_maintainer-->>Triage: answers notice
  Triage->>Triage_agent: Interpret (ask)
  Triage_agent-->>Triage: Interpret_rounds, instruction, listState, missing, namedState, number
  Triage->>Triage_agent: Resolve (includePullRequests, instruction, namedState, number, tracker)
  Triage_agent-->>Triage: Resolve_rounds, kind, missing, request, title
  Triage->>Triage_agent: ListRequests (includePullRequests, listState, roleLabels, tracker)
  Triage_agent-->>Triage: ListRequests_rounds, listed, listing
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: again: Resolve —notFound→ ListRequests
  Note over Triage: again: Pick —unlistedNamed→ Resolve
  Note over Triage: Evaluate
  Triage->>Triage_agent: ReadRoles (request, roleLabels, tracker)
  Triage_agent-->>Triage: ReadRoles_rounds, inspection
  Triage->>Person: ResolveConflict: asks conflict
  Person-->>Triage: answers conflict
  Triage->>Triage_agent: MarkNeedsTriage (request, roleLabels, tracker)
  Triage_agent-->>Triage: MarkNeedsTriage_rounds, currentState, labelsNow
  Triage->>Triage_agent: GatherContext (glossaryFile, inspection, outOfScopeDir, repository, request, tracker)
  Triage_agent-->>Triage: GatherContext_rounds, established, implementedAt, openQuestions, priorRejections, reasoning, recommendation, searched, summary
  Triage->>Person: CompleteDirection: asks completion
  Person-->>Triage: answers completion
  Triage->>Person: FlagTransition: asks transition
  Person-->>Triage: answers transition
  Triage->>Person: Recommend: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: VerifyClaim (category, repository, request, summary, tracker)
  Triage_agent-->>Triage: VerifyClaim_rounds, verification
  Triage->>Triage_agent: AskRound (answers, established, glossaryFile, openQuestions, repository, request, roundQuestions, stopGrilling, summary, targetState, tracker, verification)
  Triage_agent-->>Triage: AskRound_rounds, established, openQuestions, roundQuestions
  Triage->>Person: ReportVerification: asks report
  Person-->>Triage: answers report
  Triage->>Person: ReviewGrilled: asks review
  Person-->>Triage: answers review
  Triage->>Person: AnswerRound: asks round
  Person-->>Triage: answers round
  Note over Triage: again: ResolveConflict —resolved→ RouteRoles
  Note over Triage: again: MarkNeedsTriage —marked→ GatherContext
  Note over Triage: again: CompleteDirection —completed→ SettleDirection
  Note over Triage: again: FlagTransition —proceed→ SettleDirection
  Note over Triage: again: FlagTransition —toTriage→ MarkNeedsTriage
  Note over Triage: again: FlagTransition —toGather→ GatherContext
  Note over Triage: again: FlagTransition —redirect→ Recommend
  Note over Triage: again: NextStep —ready→ SettleDirection
  Note over Triage: again: ReportVerification —reported→ NextStep
  Note over Triage: again: ReviewGrilled —reviewed→ SettleDirection
  Note over Triage: again: AnswerRound —stopped→ ReviewGrilled
  Note over Triage: again: AnswerRound —answered→ AskRound
  Note over Triage: Apply
  Triage->>Person: AskBrief: asks brief
  Person-->>Triage: answers brief
  Triage->>Triage_agent: Draft (agentBriefGuide, changeNote, comment, disclaimer, entry, outOfScopeDir, outOfScopeGuide, outcome, recordRejection, repository, request, roleLabels, tracker, wantedLabels, wantsBrief)
  Triage_agent-->>Triage: Draft_rounds, comment, entry, entryPath, removedLabels
  Triage->>Person: Confirm: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Triage_agent: RecordRejection (entry, entryPath, outOfScopeGuide, repository)
  Triage_agent-->>Triage: RecordRejection_rounds, recordedPath
  Triage->>Triage_agent: Act (comment, outcome, removedLabels, request, roleLabels, tracker, wantedLabels)
  Triage_agent-->>Triage: Act_rounds, closed, commentUrl, labels
  Note over Triage: again: AskBrief —briefWanted→ Draft
  Note over Triage: again: AskBrief —briefSkipped→ Draft
  Note over Triage: again: Confirm —changed→ Draft
  Note over Triage: again: RecordRejection —recorded→ Act
```
