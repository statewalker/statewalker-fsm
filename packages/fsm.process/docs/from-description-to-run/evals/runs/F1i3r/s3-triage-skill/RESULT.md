# Result

## Summary

The library holds one process, `Triage` (`processes/Triage`). It takes a maintainer's natural-language request and either shows the list asked for, triages one issue or external PR (assess, verify, grill if needed, confirm a changed outcome, apply), or moves an item directly after confirmation. `MAPPING.md` maps the source to the states.

The static check passes with warnings, but the generated paths cover only part of the chart (8 of 10 ends, 29 of 72 decision branches, as the generator counts them). The main triage flow past `Investigate` was not run by any generated path. The `A1` warnings below mean `RecordOutOfScope` and `Compose` need their tool lists fixed before a CLI agent can run them.

## Verification

From `logs/check/summary.txt`:

```
static: ok, 12 warning(s) (1 processes, 41/41 states reached, 12 ends witnessed; 36 table leaves, 32776 cases; 116 reads checked)
paths: 17 generated for Triage (17 pass, 0 fail), 56 not generated; ends 8/10, decision branches 29/72; rows written to 1 stand-in file(s)
```

No `ERROR` lines. 12 `warn` lines:

```
warn  VALID A1 (strict)   Triage/RecordOutOfScope: agent state "RecordOutOfScope" declares file outputs, but its agent.tools lists no Write: a CLI agent cannot write them
```
`RecordOutOfScope` must write a file but its tool list has no Write, so a CLI agent running it could not produce the file. Not fixed; add Write before running it that way.

```
warn  VALID A4 (strict)   Triage/RecordOutOfScope: agent state "RecordOutOfScope" can be visited again (a send-back or a loop) and declares file outputs, but its agent.tools lists no Read: Claude Code's Write refuses to overwrite a file the agent has not read in its session, so a later visit cannot rewrite them; list Read
```
`RecordOutOfScope` can run again and lists no Read, so Claude Code could not overwrite its earlier file. Not fixed; add Read.

```
warn  VALID A1 (strict)   Triage/Compose: agent state "Compose" declares file outputs, but its agent.tools lists no Write: a CLI agent cannot write them
```
`Compose` must write a file but its tool list has no Write, so a CLI agent running it could not produce the file. Not fixed; add Write before running it that way.

```
warn  VALID A4 (strict)   Triage/Compose: agent state "Compose" can be visited again (a send-back or a loop) and declares file outputs, but its agent.tools lists no Read: Claude Code's Write refuses to overwrite a file the agent has not read in its session, so a later visit cannot rewrite them; list Read
```
`Compose` can run again and lists no Read, so Claude Code could not overwrite its earlier file. Not fixed; add Read.

```
warn  RULE  AGENT EVENT   Triage/RecordOutOfScope: its `event` enum lists "failed", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: recorded)
```
`RecordOutOfScope` offers the agent `failed`, but the checker counts only the success event as a claim its transitions accept, so the agent may be sent back for returning it. The chart also has a `failed` rule and route; I did not test which behaviour occurs.

```
warn  RULE  AGENT EVENT   Triage/Publish: its `event` enum lists "failed", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: applied)
```
`Publish` offers the agent `failed`, but the checker counts only the success event as a claim its transitions accept, so the agent may be sent back for returning it. The chart also has a `failed` rule and route; I did not test which behaviour occurs.

```
warn  DATA  READ BEFORE WRITE Triage/ReadOverrideItem overrideState: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:listAsked ListItems:listed PickItem:overrideAsked)
```
`ReadOverrideItem` reads `overrideState`, which only some events write. The route shown goes through `PickItem:overrideAsked` without an override having been asked, and that rule requires `has(vars.overrideState)`, so by my reading of the rules it cannot happen. I did not run it.

```
warn  DATA  READ BEFORE WRITE Triage/ChooseOverrideStep overrideState: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:listAsked ListItems:listed PickItem:overrideAsked ReadOverrideItem:itemRead)
```
`ChooseOverrideStep` reads `overrideState`, which only some events write. The route shown goes through `PickItem:overrideAsked` without an override having been asked, and that rule requires `has(vars.overrideState)`, so by my reading of the rules it cannot happen. I did not run it.

```
warn  DATA  READ BEFORE WRITE Triage/DraftOverrideComment overrideState: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:listAsked ListItems:listed PickItem:overrideAsked ReadOverrideItem:itemRead ChooseOverrideStep:draftDue)
```
`DraftOverrideComment` reads `overrideState`, which only some events write. The route shown goes through `PickItem:overrideAsked` without an override having been asked, and that rule requires `has(vars.overrideState)`, so by my reading of the rules it cannot happen. I did not run it.

```
warn  DATA  READ BEFORE WRITE Triage/ConfirmOverride overrideState: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:listAsked ListItems:listed PickItem:overrideAsked ReadOverrideItem:itemRead ChooseOverrideStep:draftDue DraftOverrideComment:drafted)
```
`ConfirmOverride` reads `overrideState`, which only some events write. The route shown goes through `PickItem:overrideAsked` without an override having been asked, and that rule requires `has(vars.overrideState)`, so by my reading of the rules it cannot happen. I did not run it.

```
warn  DATA  READ BEFORE WRITE Triage/ApplyOverride overrideState: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:listAsked ListItems:listed PickItem:overrideAsked ReadOverrideItem:itemRead ChooseOverrideStep:draftDue DraftOverrideComment:drafted ConfirmOverride:confirmed)
```
`ApplyOverride` reads `overrideState`, which only some events write. The route shown goes through `PickItem:overrideAsked` without an override having been asked, and that rule requires `has(vars.overrideState)`, so by my reading of the rules it cannot happen. I did not run it.

```
warn  DATA  READ BEFORE WRITE Triage/EndOverride overrideState: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:mapped Interpret:listAsked ListItems:listed PickItem:overrideAsked ReadOverrideItem:itemRead ChooseOverrideStep:draftDue DraftOverrideComment:drafted ConfirmOverride:confirmed ApplyOverride:changesApplied)
```
`EndOverride` reads `overrideState`, which only some events write. The route shown goes through `PickItem:overrideAsked` without an override having been asked, and that rule requires `has(vars.overrideState)`, so by my reading of the rules it cannot happen. I did not run it.

The generator's report of the ends it did not generate (quoted, not checked by me):

```
not generated end listShown (Triage/PickItem: no answer its form schema allows takes otherNumber)
not generated end readyForHuman (Triage/Investigate: no output of its agent takes investigated (schema-minimal, its stand-in rows, built from its rule))
not generated end needsInfo (Triage/Investigate: no output of its agent takes investigated (schema-minimal, its stand-in rows, built from its rule))
```

The same summary also lists `NEEDED` lines (values that no path checks where they are used) and `BRANCH` lines (decision branches no path takes), and reports 95 of 133 state/event pairs as not taken by any path trace.

The mapping lint (`logs/mapping.txt`) prints `MAPPING.md: ok`.

## Hierarchy

Six parts, each refined once at depth 1 with no sub-parts (`logs/f1.json`: 4 rounds, 2 verify rounds, nothing unrefined or missing).

| part | sub-parts | depth | states |
|---|---|---|---|
| `Request` | none | 1 | `CheckSetup`, `TellSetup`, `Interpret`, `ListItems`, `PickItem`, `ResolveNumber` |
| `Assess` | none | 1 | `ReadLabels`, `RouteRoles`, `AskStateRole`, `SetStateLabel`, `Investigate`, `AskDirection`, `ConfirmTransition` |
| `Verify` | none | 1 | `Scope`, `Check`, `ReportConfirmed`, `Choose` |
| `Settle` | none | 1 | `TakeDirection`, `Grill`, `AnswerRound`, `DraftOutcome`, `CompareDirection`, `ConfirmChange` |
| `Apply` | none | 1 | `Sort`, `RecordOutOfScope`, `Compose`, `Publish`, `Report` |
| `Override` | none | 1 | `ReadOverrideItem`, `ChooseOverrideStep`, `AskBrief`, `AskCloseReason`, `DraftOverrideComment`, `ConfirmOverride`, `ApplyOverride`, `EndOverride` |

Flattened because they hid no data (`logs/merge.json`): `Verify`, `Apply`. Their states sit directly under the root.

## Restarts

- Level 0, round 1, asked by `Assess`: add the exit `withdrawn`. Why: both of its questions to the maintainer (which state role holds, and the direction) can be declined, and a decline gives no direction, so `directionGiven` does not cover it. Outcome: sent to revision.
- Level 0, round 2, revision by the root: accepted. The contract of `Assess` changed, `withdrawn` was routed to a new end, and `Assess` was refined again. Why: the source makes the maintainer's answer a gate ("ask the maintainer before doing anything else", "Wait for direction"), and no existing end fitted. No other contract changed.

## Ambiguities

Questions and the answers used:

- **q1.** When verification fails (the bug does not reproduce, or the PR's diff does not do what it claims), where does the item go? Answer: Report to the maintainer, recommend `needs-info` or `wontfix`, and wait for their choice. The text settles only the reporting; the route is practice, not text.
- **q2.** After verification and grilling, must the maintainer confirm the final outcome before it is posted, labelled or closed? Answer: Confirm only if the outcome differs from the direction given after the recommendation. The text does not settle this; it is a choice. The quick state override keeps its own confirmation.
- **q3.** What happens to a needs-info item when the reporter never replies? Answer: The item stays in `needs-info` until the reporter replies or the maintainer overrides. No timer or automatic close.

No part recorded notes that I found, and the residue is empty. These are interpretations I read from the chart, worth confirming:

- `Scope` skips verification for an enhancement filed as an issue (no claim to check), as well as for an already-implemented `wontfix`.
- `ReportConfirmed` makes the maintainer close the report of a confirmed claim before the run goes on.
- `Choose` asks again when declined, so it offers no way to end the run there.
- `AskStateRole` turns a chosen `needs-info` into `needs-triage` when the reporter has replied.
- A direction is flagged as unusual when the item is not in `needs-triage` and the directed state differs from its current one.
- `Sort` posts no comment for a `needs-triage` outcome with nothing established.

## Departures

None recorded: `logs/residue.json` lists no states.

## Sequence

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  actor Person
  Note over Triage: Request
  Triage->>Triage_agent: Interpret (request, trackerConfig)
  Triage_agent-->>Triage: Interpret_rounds, askedList, askedState, found, item, note, overrideState, problem, wanted
  Triage->>Triage_agent: ListItems (trackerConfig, wanted)
  Triage_agent-->>Triage: ListItems_rounds, listing, sections
  Triage->>role_maintainer: PickItem: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ResolveNumber (overrideState, pickedNumber, trackerConfig)
  Triage_agent-->>Triage: ResolveNumber_rounds, found, item, note
  Note over Triage: again: Interpret —moveUnplaced→ ListItems
  Note over Triage: again: ResolveNumber —notFound→ PickItem
  Note over Triage: Assess
  Triage->>Triage_agent: ReadLabels (item, trackerConfig)
  Triage_agent-->>Triage: ReadLabels_rounds, currentLabels, reporterReplied, stateRoles
  Triage->>Person: AskStateRole: asks askStateRole
  Person-->>Triage: answers askStateRole
  Triage->>Triage_agent: SetStateLabel (currentState, item, trackerConfig)
  Triage_agent-->>Triage: SetStateLabel_rounds, currentLabels, stateRoles
  Triage->>Triage_agent: Investigate (currentLabels, currentState, item, repository, trackerConfig)
  Triage_agent-->>Triage: Investigate_rounds, assessment
  Triage->>Person: AskDirection: asks askDirection
  Person-->>Triage: answers askDirection
  Triage->>Person: ConfirmTransition: asks confirmTransition
  Person-->>Triage: answers confirmTransition
  Note over Triage: again: AskStateRole —roleChosen→ SetStateLabel
  Note over Triage: again: SetStateLabel —labelled→ Investigate
  Note over Triage: again: ConfirmTransition —directionReconsidered→ AskDirection
  Note over Triage: Override
  Triage->>Triage_agent: ReadOverrideItem (item, overrideState, repository, trackerConfig)
  Triage_agent-->>Triage: ReadOverrideItem_rounds, category, closeReason, comment, currentStates, locationNote, outOfScopePath, outOfScopeRecord, ownerNote, warning, writeBrief
  Triage->>Person: AskBrief: asks askBrief
  Person-->>Triage: answers askBrief
  Triage->>Person: AskCloseReason: asks askCloseReason
  Person-->>Triage: answers askCloseReason
  Triage->>Triage_agent: DraftOverrideComment (category, closeReason, comment, item, overrideState, ownerNote, repository, request, trackerConfig, writeBrief)
  Triage_agent-->>Triage: DraftOverrideComment_rounds, body, category, comment, established, implementedAt, locationNote, outOfScopePath, outOfScopeRecord, questions, reporter
  Triage->>Person: ConfirmOverride: asks confirmOverride
  Person-->>Triage: answers confirmOverride
  Triage->>Triage_agent: ApplyOverride (category, comment, item, outOfScopePath, outOfScopeRecord, overrideState, repository, trackerConfig)
  Triage_agent-->>Triage: ApplyOverride_rounds, categoryRole, closed, commentUrl, extraRoles, recordPath, stateRole
  Note over Triage: again: AskBrief —briefChosen→ DraftOverrideComment
  Note over Triage: again: AskCloseReason —reasonChosen→ DraftOverrideComment
  Note over Triage: again: DraftOverrideComment —unlocated→ AskCloseReason
  Note over Triage: again: ConfirmOverride —changeAsked→ DraftOverrideComment
  Note over Triage: Settle
  Triage->>Triage_agent: Grill (assessment, direction, grillAnswers, grillEstablished, grillOpen, grillQuestions, item, latestCategory, latestCloseReason, latestState, repository, verification)
  Triage_agent-->>Triage: Grill_rounds, grillEstablished, grillOpen, grillQuestions
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Triage->>Triage_agent: DraftOutcome (assessment, direction, grillAnswers, grillEstablished, grillOpen, grillQuestions, item, latestCategory, latestCloseReason, latestState, maintainerNotes, maintainerRuled, outcome, repository, verification)
  Triage_agent-->>Triage: DraftOutcome_rounds, changeNote, outcome
  Triage->>role_maintainer: ConfirmChange: asks confirmChange
  role_maintainer-->>Triage: answers confirmChange
  Note over Triage: again: TakeDirection —directionStands→ Grill
  Note over Triage: again: AnswerRound —answered→ Grill
  Note over Triage: again: AnswerRound —grillingStopped→ DraftOutcome
  Note over Triage: again: ConfirmChange —redirected→ DraftOutcome
  Note over Triage: again: ConfirmChange —directionKept→ DraftOutcome
  Triage->>Triage_agent: Check (assessment, direction, item, repository, trackerConfig)
  Triage_agent-->>Triage: Check_rounds, codePath, evidence, missing, recommendation, recommendationReason, result, verification
  Triage->>Person: ReportConfirmed: asks reportConfirmed
  Person-->>Triage: answers reportConfirmed
  Triage->>Person: Choose: asks choose
  Person-->>Triage: answers choose
  Triage->>Triage_agent: RecordOutOfScope (record.md, item, outcome)
  Triage_agent-->>Triage: record.md, RecordOutOfScope_rounds, recordPath
  Triage->>Triage_agent: Compose (comment.md, item, outcome, recordPath)
  Triage_agent-->>Triage: comment.md, Compose_rounds
  Triage->>Triage_agent: Publish (comment.md, commentDue, item, outcome)
  Triage_agent-->>Triage: Publish_rounds, closed, commentUrl, labels
  Note over Triage: again: ReportConfirmed —claimReported→ Settle
  Note over Triage: again: Choose —claimReported→ Settle
  Note over Triage: again: RecordOutOfScope —recorded→ Compose
  Note over Triage: again: Compose —composed→ Publish
```
