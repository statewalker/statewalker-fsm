# Mapping: source to chart

Process `Triage` (`processes/Triage`). The source has no parallel group: no stage runs beside another.

## Stages, decisions, people and waits

| source | state | kind | events |
|---|---|---|---|
| "Move issues on the project issue tracker through a small state machine of triage roles." / "a PR is an issue with attached code" | `Triage/Triage` | process (root) | — |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Triage/Request` | stage (composite) | `itemChosen`, `overrideAsked`, `listShown`, `setupMissing`, `checkFailed`, `failed` |
| "The mapping should have been provided to you." | `Triage/CheckSetup` | decision | `mapped`, `unmapped` |
| "If not, tell the user to run `/setup-matt-pocock-skills`." | `Triage/TellSetup` | stage (notice) | `setupMissing` |
| "Interpret the request and act." / "Resolve a bare `#42` to an issue or PR per the tracker config." | `Triage/Interpret` | stage (agent) | `itemChosen`, `overrideAsked`, `moveUnplaced`, `listAsked`, `revise`, `checkFailed`, `failed` |
| "Query the issue tracker and present three buckets, oldest first" / "Show counts and a one-line summary per item." | `Triage/ListItems` | stage (agent) | `listed`, `revise`, `checkFailed`, `failed` |
| "Let the maintainer pick." | `Triage/PickItem` | person, wait | `itemChosen`, `overrideAsked`, `otherNumber`, `listShown` |
| "Resolve a bare `#42` to an issue or PR per the tracker config." / "an explicitly named PR is always triaged regardless of author" | `Triage/ResolveNumber` | stage (agent) | `itemChosen`, `overrideAsked`, `notFound`, `revise`, `checkFailed`, `failed` |
| "Triage a specific issue or PR": "Gather context." and "Recommend." | `Triage/Assess` | stage (composite) | `directionGiven`, `withdrawn`, `checkFailed`, `failed` |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." (the labels and the reporter's reply) | `Triage/ReadLabels` | stage (agent) | `labelsRead`, `revise`, `checkFailed`, `failed` |
| "If state roles conflict, flag it" / "an unlabeled issue normally goes to `needs-triage` first" / "`needs-info` returns to `needs-triage` once the reporter replies." | `Triage/RouteRoles` | decision | `conflictFound`, `triageDue`, `stateStands` |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Triage/AskStateRole` | person, wait | `roleChosen`, `withdrawn` |
| "an unlabeled issue normally goes to `needs-triage` first" / "`needs-info` returns to `needs-triage` once the reporter replies." | `Triage/SetStateLabel` | stage (agent) | `labelled`, `revise`, `checkFailed`, `failed` |
| "Parse any prior triage notes so you don't re-ask resolved questions. Explore the codebase ... Run two checks against the codebase: (a) redundancy ... (b) prior rejection" | `Triage/Investigate` | stage (agent) | `investigated`, `revise`, `checkFailed`, `failed` |
| "Tell the maintainer your category and state recommendation with reasoning ... Wait for direction." | `Triage/AskDirection` | person, wait | `directionGiven`, `unusualDirection`, `withdrawn` |
| "flag transitions that look unusual and ask before proceeding." | `Triage/ConfirmTransition` | person, wait | `directionGiven`, `directionReconsidered`, `withdrawn` |
| "For a bug, reproduce it from the reporter's steps. For a PR, confirm the diff does what it claims" / "If found, it's an already-implemented `wontfix`" | `Triage/Scope` | decision | `verificationNotNeeded`, `claimFound` |
| "Before any grilling, check that the claim holds up." | `Triage/Check` | stage (agent) | `claimConfirmed`, `claimUnconfirmed`, `revise`, `checkFailed`, `failed` |
| "Report what happened: confirmed (with code path)" | `Triage/ReportConfirmed` | person, wait | `claimReported` |
| "Report what happened: ... failed, or insufficient detail (a strong `needs-info` signal)." (route chosen by answer q1) | `Triage/Choose` | person, wait | `claimReported`, `choiceDeclined` |
| "Grill (if needed)." then "Apply the outcome" | `Triage/Settle` | stage (composite) | `outcomeSettled`, `checkFailed`, `failed` |
| "Wait for direction." (the latest direction is the one followed) | `Triage/TakeDirection` | decision | `choiceTaken`, `directionStands` |
| "If the request needs fleshing out, call the Skill tool twice ... sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land." | `Triage/Grill` | stage (agent), loop | `questionsAsked`, `grillDone`, `revise`, `checkFailed`, `failed` |
| "grill it into shape a round of questions at a time" | `Triage/AnswerRound` | person, wait | `answered`, `grillingStopped`, `reask` |
| "Every triaged issue should carry exactly one category role and one state role." / "Capture everything resolved during grilling under \"established so far\"" | `Triage/DraftOutcome` | stage (agent) | `drafted`, `revise`, `checkFailed`, `failed` |
| (answer q2) "Only if the outcome differs from the direction given after the recommendation." | `Triage/CompareDirection` | decision | `differs`, `outcomeSettled` |
| (answer q2) "ask again only when verification or grilling changes the category, state or reason for closing." | `Triage/ConfirmChange` | person, wait | `outcomeSettled`, `redirected`, `directionKept`, `reask` |
| "Apply the outcome" / "Rejected (enhancement): write to `.out-of-scope/`" / "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Triage/Sort` | decision | `failed`, `recordDue`, `labelsOnly`, `commentOnly` |
| "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `Triage/RecordOutOfScope` | stage (agent) | `recorded`, `failed`, `revise`, `checkFailed` |
| "post an agent brief comment" / "post triage notes (template below)" / "Every comment or issue posted ... must start with this disclaimer" | `Triage/Compose` | stage (agent) | `composed`, `revise`, `checkFailed`, `failed` |
| "Apply the outcome" / "close the issue, with the comment depending on why" | `Triage/Publish` | stage (agent) | `applied`, `failed`, `revise`, `checkFailed` |
| the five state roles and "For `wontfix`, close the issue, with the comment depending on why" | `Triage/Report` | decision (ends) | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedAsImplemented`, `closedAsRejected` |
| "Quick state override": "trust them and apply the role directly ... Skip grilling." | `Triage/Override` | stage (composite) | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedAsImplemented`, `closedAsRejected`, `overrideDeclined`, `checkFailed`, `failed` |
| "flag transitions that look unusual and ask before proceeding." / "If state roles conflict, flag it" | `Triage/ReadOverrideItem` | stage (agent) | `itemRead`, `revise`, `checkFailed`, `failed` |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Triage/ChooseOverrideStep` | decision | `briefOpen`, `reasonOpen`, `draftDue` |
| "ask whether they want to write an agent brief." | `Triage/AskBrief` | person, wait | `briefChosen`, `overrideDeclined` |
| "with the comment depending on *why*" | `Triage/AskCloseReason` | person, wait | `reasonChosen`, `overrideDeclined` |
| "Confirm what you're about to do (role changes, comment, close)" (the comment to confirm) | `Triage/DraftOverrideComment` | stage (agent) | `drafted`, `unlocated`, `revise`, `checkFailed`, `failed` |
| "Confirm what you're about to do (role changes, comment, close), then act." | `Triage/ConfirmOverride` | person, wait | `confirmed`, `changeAsked`, `overrideDeclined` |
| "then act" / "apply the role directly" | `Triage/ApplyOverride` | stage (agent) | `changesApplied`, `revise`, `checkFailed`, `failed` |
| "The maintainer can override at any time" (names the end by the applied state) | `Triage/EndOverride` | decision (ends) | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedAsImplemented`, `closedAsRejected` |

## Ends

| source | end | what holds there |
|---|---|---|
| "tell the user to run `/setup-matt-pocock-skills`" | `setupMissing` | a setup notice is written; nothing on the tracker changed |
| "Let the maintainer pick." | `listShown` | the list was shown and no item picked |
| "Wait for direction." (declined) | `withdrawn` | no direction was given; the item gets no further change (a state label already set by `SetStateLabel` stays) |
| "`ready-for-agent`: post an agent brief comment" | `readyForAgent` | the item carries ready-for-agent |
| "`ready-for-human`: same structure as an agent brief" | `readyForHuman` | the item carries ready-for-human |
| "`needs-info`: post triage notes" | `needsInfo` | the item carries needs-info and waits on its reporter |
| "`needs-triage`: apply the role." | `needsTriage` | the item carries needs-triage |
| "Already implemented: ... Point to where it lives" | `closedAsImplemented` | the item is closed as wontfix because the change exists |
| "Rejected (bug)" / "Rejected (enhancement)" | `closedAsRejected` | the item is closed as wontfix because the request is rejected |
| "Confirm what you're about to do ..., then act." (not confirmed) | `overrideDeclined` | the move was not made |
| (not in the source) | `checkFailed` | a state's output kept failing its check; the run stops |
| (not in the source) | `failed` | an agent or a decision reported it could not do its work; the run stops |

## Loops

| source | loop | leaves when |
|---|---|---|
| "a round of questions at a time" | `Grill` → `AnswerRound` → `Grill` | `grillDone`, or `grillingStopped` |
| "Let the maintainer pick." (a corrected number) | `PickItem` → `ResolveNumber` → `PickItem` (`notFound`) | an item resolves, or `listShown` |
| "flag transitions that look unusual and ask before proceeding" | `AskDirection` → `ConfirmTransition` → `AskDirection` (`directionReconsidered`) | `directionGiven`, or `withdrawn` |
| "Wait for direction." | `Choose` → `Choose` (`choiceDeclined`) | `claimReported` |
| answer q2 | `ConfirmChange` → `DraftOutcome` → `CompareDirection` (`redirected`, `directionKept`) | the outcome matches the latest direction |
| "Confirm what you're about to do" | `ConfirmOverride` → `DraftOverrideComment` (`changeAsked`) | `confirmed`, or `overrideDeclined` |
| "Already implemented: ... Point to where it lives" | `DraftOverrideComment` → `AskCloseReason` (`unlocated`) | a reason that can be drafted, or `overrideDeclined` |
| (checks on agent output) | each `revise` event: the same state again | the output passes, or `checkFailed` |

## Sentences left out

| source | why |
|---|---|
| "name: triage", "description: ...", "disable-model-invocation: true" | skill metadata, not a step |
| "Reference docs": "AGENT-BRIEF.md ...", "OUT-OF-SCOPE.md ..." | pointers to files that are not part of the source given; the states carry only what the source itself says |
| "Examples:" of requests | examples of the `request` parameter, not steps |
| "These are canonical role names. The actual label strings used in the issue tracker may differ." | a fact about the `trackerConfig.labels` parameter, not a step |

## Cast

| role | states |
|---|---|
| maintainer | `PickItem`, `AskStateRole`, `AskDirection`, `ConfirmTransition`, `ReportConfirmed`, `Choose`, `AnswerRound`, `ConfirmChange`, `AskBrief`, `AskCloseReason`, `ConfirmOverride` |
| triage agent | `Interpret`, `ListItems`, `ResolveNumber`, `ReadLabels`, `SetStateLabel`, `Investigate`, `Check`, `Grill`, `DraftOutcome`, `RecordOutOfScope`, `Compose`, `Publish`, `ReadOverrideItem`, `DraftOverrideComment`, `ApplyOverride` |
| reporter | none: the reporter acts only on the tracker; `ReadLabels` and `Investigate` read their reply in a later run |
| (decision) | `CheckSetup`, `TellSetup`, `RouteRoles`, `Scope`, `TakeDirection`, `CompareDirection`, `Sort`, `Report`, `ChooseOverrideStep`, `EndOverride` |

## Goals

The root's outcome, one fact each:

- "The item the maintainer chose carries one category role and one state role": produced by `Publish` (outcome path) and `ApplyOverride` (direct move); holds at `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedAsImplemented`, `closedAsRejected`.
- "with its comment posted": `Publish` and `ApplyOverride`, where a comment is due; holds at `readyForAgent`, `readyForHuman`, `needsInfo`, `closedAsImplemented`, `closedAsRejected`, and at `needsTriage` only when there was something to comment.
- "is closed if it will not be actioned": `Publish` and `ApplyOverride`; holds at `closedAsImplemented`, `closedAsRejected`.
- "the maintainer was shown the list asked for": `ListItems` and `PickItem`; holds at `listShown`.
- "was told to run the setup": `TellSetup`; holds at `setupMissing`.
- "declined the move": `AskBrief`, `AskCloseReason`, `ConfirmOverride`; holds at `overrideDeclined`.
- "gave no direction": `AskStateRole`, `AskDirection`, `ConfirmTransition`; holds at `withdrawn`.
- None of the facts above is promised at `checkFailed` or `failed`: the run stopped, and changes made before the stop may remain on the tracker or in the repository.
