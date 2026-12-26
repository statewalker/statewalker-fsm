# Triage: result

## Summary

One process, `Triage`, built from `source.md`. It interprets the maintainer's request, shows the items that need attention or takes the named one, settles conflicting state roles, assesses the item, takes the maintainer's direction, verifies and grills, proposes an outcome, and applies it after confirmation. A direct "move #N to X" request goes through `Override`, which skips verification and grilling and still confirms.

`MAPPING.md` maps the source to the chart; `check.sh --mapping` prints `MAPPING.md: ok` (`logs/mapping.txt`).

**Status:** the static check is ok with warnings. The library has **not** been shown to run end to end: only the `setupMissing` path was generated and run. The default (non-static) check stopped at the layer findings (`default check: LAYERS FAILED`), so its paths did not run. This report records no real-agent run.

## Verification

From `logs/check/summary.txt`:

```
static: ok, 17 warning(s) (1 processes, 34/34 states reached, 14 ends witnessed; 30 table leaves, 17233 cases; 86 reads checked)
paths: 1 generated for Triage (1 pass, 0 fail), 88 not generated; ends 1/12, decision branches 1/62
```

The 88 "not generated" items are the generator's report, not something checked here. Each gives the same reason: `Triage/CheckSetup: the simulated data takes setupMissing, not configured (the route's earlier inputs decide it)`. The generator does not supply both `labels` and `trackerConfig`. A hand path with `params.labels` (restart 6) is the remedy; none has been written.

`ERROR` lines: none. `warn` lines, each followed by its explanation:

1.
```
warn  RULE  GAP           Triage/Apply/TakeProposal: 37 of 38 cases match no rule with every form answered and no re-ask, e.g. proposal.category=absent; proposal.state=absent; proposal.wontfixReason=absent; assessment.alreadyImplementedAt=absent
```
The generated cases leave `proposal` fields absent. By the chart's routes, `Apply` is entered only on `outcomeProposed`, which writes a proposal; the rules check does not prove that.

2.
```
warn  RULE  SET FAILS     Triage/Apply/TakeProposal: taken: its when holds but its set or reason fails in 37 cases, e.g. proposal.category=absent; proposal.state=absent; proposal.wontfixReason=absent; assessment.alreadyImplementedAt=absent: No such key: category
```
Same cause as the line above: the `set` reads `vars.proposal.category` in a case that has none.

3.
```
warn  RULE  CASE FAILS    Triage/Override/ApplyOverride: case "closed as already implemented": expected applied, got revise (event="applied"; overrideApplied.number=42; item.number=42; overrideApplied.state="wontfix"; override.state="wontfix"; overrideApplied.category="bug"; overrideCategory="bug"; overrideApplied.closed=true; overrideReason="alreadyImplemented";)
```
A gap in the check's fixtures: the rule reads `params.labels`, which `processes/cases.json` does not supply. In a throwaway copy with all seven labels under `_params`, `check.sh --cases` no longer reported this. The library's `cases.json` is unchanged.

4.
```
warn  RULE  NO CASE       Triage/Override/ApplyOverride: applied: no case makes its rule hold (when outputs.event == "applied" && outputs.overrideApplied.number == vars.item.number && outputs.overrideApplied.state == var); it reads outputs.overrideApplied, vars.item, vars.override, vars.overrideCategory, vars.overrideReason, params.labels, outputs.overrideItemLabels, vars.overrideDraft, outputs.overridePosted, vars.overrideScopePath together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckSetup: the simulated data takes setupMissing, not configured (the route's earlier inputs decide it))
```
A gap in the check's fixtures: the rule reads `params.labels`, which `processes/cases.json` does not supply. In a throwaway copy with all seven labels under `_params`, `check.sh --cases` no longer reported this. The library's `cases.json` is unchanged.

5.
```
warn  RULE  UNREACHED     Triage/Override/ApplyOverride: rule 1 (applied) never holds in 2866 cases
```
A gap in the check's fixtures: the rule reads `params.labels`, which `processes/cases.json` does not supply. In a throwaway copy with all seven labels under `_params`, `check.sh --cases` no longer reported this. The library's `cases.json` is unchanged.

6.
```
warn  RULE  AGENT EVENT   Triage/Investigate: its `event` enum lists "triageLabelDue", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: assessed)
```
The check decides `triageLabelDue` from an `assessed` claim. An agent that returns `triageLabelDue` itself is sent back, using up a round.

7.
```
warn  RULE  AGENT EVENT   Triage/Investigate: the chart's own `event` enum (assessed) is replaced by the table's events (triageLabelDue, assessed)
```
The table's events replace the chart's enum; this is what causes the line above.

8.
```
warn  RULE  AGENT EVENT   Triage/Apply/Act: its `event` enum lists "failed", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: applied)
```
The agent's claim for a blocked change is `blocked` (`Act.md`), which the `failed` rule reads; `failed` itself is not accepted as a claim.

9.
```
warn  DATA  READ BEFORE WRITE Triage/SettleRoles stateRoles: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:itemNamed LoadItem:conflicting)
```
The only route there is `conflicting`, whose rule requires `stateRoles`.

10.
```
warn  DATA  READ BEFORE WRITE Triage/Route candidate: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:itemNamed LoadItem:loaded)
```
The routes there are `loaded` and `settled`; the `loaded` and `conflicting` rules require `candidate`.

11.
```
warn  DATA  READ BEFORE WRITE Triage/AnswerRound grillQuestions: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:itemNamed LoadItem:loaded Route:itemChosen Investigate:assessed TakeDirection:directionGiven CheckVerification:verificationSkipped CheckGrilling:grillingOpen GrillRound:roundAsked)
```
The only route there is `roundAsked`, whose rule requires a non-empty `grillQuestions`.

12.
```
warn  DATA  UNCHANGED OUTPUT Triage/Verify findings: a required output CheckVerification, GrillRound may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)
```
A first `Verify` result identical to findings already written would fail the engine. Not exercised by any run.

13.
```
warn  DATA  UNCHANGED OUTPUT Triage/DraftOverrideComment overrideDraft: a required output SettleOverride may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)
```
`SettleOverride` may already have set this value (usually empty). A first draft that leaves it the same might be refused by the engine. Not exercised by any run; worth a hand path.

14.
```
warn  DATA  UNCHANGED OUTPUT Triage/DraftOverrideComment overrideLocation: a required output SettleOverride may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)
```
`SettleOverride` may already have set this value (usually empty). A first draft that leaves it the same might be refused by the engine. Not exercised by any run; worth a hand path.

15.
```
warn  DATA  UNCHANGED OUTPUT Triage/DraftOverrideComment overrideConcern: a required output SettleOverride may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)
```
`SettleOverride` may already have set this value (usually empty). A first draft that leaves it the same might be refused by the engine. Not exercised by any run; worth a hand path.

16.
```
warn  DATA  UNCHANGED OUTPUT Triage/DraftOverrideComment overrideScopePath: a required output SettleOverride may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)
```
`SettleOverride` may already have set this value (usually empty). A first draft that leaves it the same might be refused by the engine. Not exercised by any run; worth a hand path.

17.
```
warn  DATA  UNCHANGED OUTPUT Triage/DraftOverrideComment overrideScopeContent: a required output SettleOverride may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)
```
`SettleOverride` may already have set this value (usually empty). A first draft that leaves it the same might be refused by the engine. Not exercised by any run; worth a hand path.

## Hierarchy

Draft parts and depth reached (`logs/f1.json`: 4 rounds, 1 verify round, none unrefined or missing):

| part | depth | sub-parts | in the merged library |
| --- | --- | --- | --- |
| `Intake` | 1 | none | composite state |
| `Assess` | 1 | none | flattened into `Triage` |
| `Substantiate` | 1 | none | flattened into `Triage` |
| `Apply` | 1 | none | composite state |
| `Override` | 1 | none | composite state |

Flattened because they hid no data (`logs/merge.json`): `Assess`, `Substantiate`. Declared cells at `Triage`: `assessment`, `direction`, `findings`, `override`, `proposal`. Seams: none.

## Restarts

1. Level 0, asked by `Assess` (round 1): add exit `directionWithheld`, because a declined or expired direction had no way out. Outcome: to Revise; accepted (entry 4).
2. Level 0, asked by `Substantiate` (round 1): add exit `choiceWithheld`, because a declined choice after failed verification had no way out. Outcome: to Revise; accepted (entry 4).
3. Level 0, asked by `Apply` (round 1): add exit `notConfirmed`, because a declined or expired confirmation had no way out. Outcome: to Revise; accepted (entry 4).
4. Level 0, root revision (round 2): contracts of `Assess`, `Substantiate`, `Apply` changed, because entries 1–3 were accepted. Outcome: those three parts re-refined.
5. Level 0, asked by `Intake` (round 3): give the parameter `labels` a default of the canonical names, because the path generator otherwise never passes `CheckSetup`. Outcome: to Revise; rejected (entry 6).
6. Level 0, root revision (round 4): no contract changed. The default was rejected because it would skip the setup message and apply guessed labels; the suggested remedy is a hand path. Outcome: `Intake` re-refined.

## Ambiguities

Questions and the answers used:

- **q1. When verification fails (the bug does not reproduce, or the PR diff does not do what it claims), what happens next?** Answer: Report to the maintainer and wait for them to choose the outcome; include what was tried and a suggested outcome (often needs-info); never close or relabel automatically on a failed check. Carried by: `ChooseOutcome`. It shows what was tried (`findings.report`). Its suggestion is only the recommendation made *before* verifying (see Departures).
- **q2. After verification and grilling, must the maintainer confirm the final outcome before the agent posts, relabels or closes?** Answer: Yes, always confirm the final state and comment (role changes, comment and any close in one confirmation). Carried by: `Confirm` and `ConfirmOverride`.
- **q3. If the reporter never replies to a needs-info request, what happens?** Answer: It stays in needs-info until the maintainer decides otherwise; no timer, reminder or automatic close. Carried by: No wait or timer in the chart.

Assumptions (`logs/residue.json` records none; these come from the restart records and the chart):

- The role that does the agent work is named `triage agent`.
- A run may end with no direction, choice or confirmation, and then applies no outcome (restarts 1–4).
- A missing label mapping is never filled with the canonical names (restart 6).
- `MarkNeedsTriage` labels an unlabelled item, or a replied `needs-info` item, `needs-triage` during assessment, without a confirmation. q2 is applied to the final outcome only.
- `GrillRound` writes `GLOSSARY.md` and ADRs as decisions land, before the final confirmation, following the source's "inline".

## Departures

Residue (`logs/residue.json`): none.

Noticed while writing this report, outside the residue:

- **q1 is only partly met.** The answer asks for a suggested outcome after a failed verification (often needs-info). `ChooseOutcome` shows the pre-verification recommendation and no new suggestion.
- "The maintainer can override at any time" is narrowed to a direct move in the starting request, plus corrections at the confirmations.
- The description of `SettleOverride`'s `commentFree` event reads "The maintainer wants no brief…", but the decision sends it. The mapping lint objects to that wording if the Cast lists it under `(decision)`, so it is left out of the sends column and noted below the table. The chart wording is unchanged.

## Sequence

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  actor role_maintainer as maintainer
  Note over Triage: Intake
  Triage->>Triage_agent: Interpret (labels, request)
  Triage_agent-->>Triage: Interpret_rounds, askedState, isMove, listState, move, notice, ref
  Triage->>Triage_agent: ListItems (askedState, labels, trackerConfig)
  Triage_agent-->>Triage: ListItems_rounds, attentionList
  Triage->>Triage_agent: LoadItem (labels, ref, trackerConfig)
  Triage_agent-->>Triage: LoadItem_rounds, candidate, notice, stateRoles
  Triage->>Person: PickItem: asks pickItem
  Person-->>Triage: answers pickItem
  Triage->>Person: SettleRoles: asks settleRoles
  Person-->>Triage: answers settleRoles
  Note over Triage: again: LoadItem —unresolved→ ListItems
  Note over Triage: again: PickItem —picked→ LoadItem
  Note over Triage: again: SettleRoles —settled→ Route
  Note over Triage: again: SettleRoles —unsettled→ ListItems
  Triage->>Triage_agent: Investigate (item, labels, repoDir, trackerConfig)
  Triage_agent-->>Triage: Investigate_rounds, assessment, reporterReplied
  Note over Triage: Override
  Triage->>Person: ChooseOverrideCategory: asks chooseOverrideCategory
  Person-->>Triage: answers chooseOverrideCategory
  Triage->>Person: ChooseWontfixReason: asks chooseWontfixReason
  Person-->>Triage: answers chooseWontfixReason
  Triage->>Person: OfferOverrideBrief: asks offerOverrideBrief
  Person-->>Triage: answers offerOverrideBrief
  Triage->>Person: ConfirmOverride: asks confirmOverride
  Person-->>Triage: answers confirmOverride
  Triage->>Triage_agent: DraftOverrideComment (agentBriefGuide, item, outOfScopeGuide, override, overrideBrief, overrideCategory, overrideChange, overrideDraft, overrideReason, repoDir, trackerConfig)
  Triage_agent-->>Triage: DraftOverrideComment_rounds, overrideConcern, overrideDraft, overrideLocation, overrideScopeContent, overrideScopePath
  Triage->>Triage_agent: ApplyOverride (item, labels, override, overrideCategory, overrideDraft, overrideReason, overrideScopeContent, overrideScopePath, repoDir, trackerConfig)
  Triage_agent-->>Triage: ApplyOverride_rounds, overrideApplied, overrideItemLabels, overridePosted
  Note over Triage: again: ChooseOverrideCategory —categoryChosen→ SettleOverride
  Note over Triage: again: ChooseWontfixReason —reasonChosen→ SettleOverride
  Note over Triage: again: OfferOverrideBrief —briefAnswered→ SettleOverride
  Note over Triage: again: ConfirmOverride —changeAsked→ DraftOverrideComment
  Note over Triage: again: DraftOverrideComment —drafted→ ConfirmOverride
  Triage->>role_maintainer: TakeDirection: asks takeDirection
  role_maintainer-->>Triage: answers takeDirection
  Triage->>Triage_agent: MarkNeedsTriage (item, labels, trackerConfig)
  Triage_agent-->>Triage: MarkNeedsTriage_rounds, labelsNow
  Triage->>Triage_agent: Verify (assessment, direction, item, repoDir, trackerConfig)
  Triage_agent-->>Triage: Verify_rounds, findings
  Triage->>Person: ChooseOutcome: asks chooseOutcome
  Person-->>Triage: answers chooseOutcome
  Triage->>Triage_agent: GrillRound (assessment, direction, findings, grillAnswers, grillQuestions, item, repoDir, trackerConfig)
  Triage_agent-->>Triage: GrillRound_rounds, findings, grillQuestions
  Triage->>Triage_agent: Propose (assessment, direction, findings, item)
  Triage_agent-->>Triage: Propose_rounds, proposal
  Note over Triage: Apply
  Triage->>Triage_agent: Draft (comment.md, entry.md, agentBriefGuide, assessment, findings, item, note, outOfScopeGuide, proposal, repoDir, target, trackerConfig)
  Triage_agent-->>Triage: comment.md, entry.md, Draft_rounds, hasComment, implementedAt, outOfScopeFile, questions, whyNotDelegated
  Triage->>role_maintainer: Confirm: asks confirm
  role_maintainer-->>Triage: answers confirm
  Triage->>Triage_agent: Act (hasComment, item, labels, outOfScopeFile, repoDir, target, trackerConfig)
  Triage_agent-->>Triage: Act_rounds, applied, closed, commentUrl, labelsOnItem, outOfScopeWritten, problem
  Note over Triage: again: Confirm —corrected→ Draft
  Triage->>Person: AnswerRound: asks answerRound
  Person-->>Triage: answers answerRound
  Note over Triage: again: MarkNeedsTriage —labelled→ TakeDirection
  Note over Triage: again: Verify —claimConfirmed→ CheckGrilling
  Note over Triage: again: Verify —detailInsufficient→ CheckGrilling
  Note over Triage: again: Verify —nothingToCheck→ CheckGrilling
  Note over Triage: again: GrillRound —requestShaped→ Propose
  Note over Triage: again: Propose —outcomeProposed→ Apply
  Note over Triage: again: AnswerRound —roundAnswered→ GrillRound
  Note over Triage: again: AnswerRound —grillingStopped→ Propose
```
