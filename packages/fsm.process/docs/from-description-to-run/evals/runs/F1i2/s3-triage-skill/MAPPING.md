# Triage: source to chart

State names are written `Process/State`; the library has one process, `Triage`. `failed` is routed from each agent state to the end of the run, as is `checkFailed` (three rejected submissions).

## Intake (`Triage/Intake`)

| source words | state | kind | events |
|---|---|---|---|
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Triage/CheckSetup` | rule check | `setupNeeded` `configured` |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." / "Resolve a bare `#42` to an issue or PR per the tracker config." | `Triage/Interpret` | agent | `itemChosen` `overrideRequested` `listAsked` `unclear` `listingShown` `revise` `checkFailed` `failed` |
| (added: words that name no single item) | `Triage/Fallback` | decision | `askAgain` `listAsked` |
| "Query the issue tracker and present three buckets, oldest first" | `Triage/Query` | agent | `listed` `revise` `checkFailed` `failed` |
| "Show counts and a one-line summary per item. Let the maintainer pick." | `Triage/Pick` | wait: maintainer form | `replied` `listingShown` |

## Assess (`Triage/Assess`)

| source words | state | kind | events |
|---|---|---|---|
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes so you don't re-ask resolved questions." | `Triage/ReadItem` | agent | `read` `revise` `checkFailed` `failed` |
| "an unlabeled issue normally goes to `needs-triage` first" / "`needs-info` returns to `needs-triage` once the reporter replies." | `Triage/SortState` | decision | `conflicting` `unlabeled` `replied` `standing` |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Triage/ResolveConflict` | wait: maintainer form | `resolvedReplied` `resolved` `conflictUnresolved` |
| "Every triaged issue should carry exactly one category role and one state role." (state role, before assessment) | `Triage/MoveState` | agent | `moved` `revise` `checkFailed` `failed` |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area. Run two checks against the codebase" | `Triage/Investigate` | agent (both checks in one state) | `investigated` `revise` `checkFailed` `failed` |
| "Tell the maintainer your category and state recommendation with reasoning" | `Triage/Recommend` | agent | `assessed` `revise` `checkFailed` `failed` |

## Settle (`Triage/Settle`)

| source words | state | kind | events |
|---|---|---|---|
| "plus a brief codebase summary relevant to the request (including whether it's already implemented). Wait for direction." | `Triage/PresentRecommendation` | wait: maintainer form | `verificationRequested` `directed` `cancelled` `reask` |
| "Before any grilling, check that the claim holds up." | `Triage/Verify` | agent | `confirmed` `disproved` `insufficient` `revise` `checkFailed` `failed` |
| "Report what happened: confirmed (with code path), failed, or insufficient detail" | `Triage/Report` | wait: maintainer form | `grillingRequested` `directed` `cancelled` `reask` |
| "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land." | `Triage/GrillRound` | agent | `asked` `shaped` `revise` `checkFailed` `failed` |
| "a round of questions at a time" | `Triage/GrillAnswers` | wait: maintainer form | `answered` `stopped` `reask` |
| "flag transitions that look unusual and ask before proceeding." | `Triage/CheckTransition` | rule check | `unusual` `decided` |
| "ask before proceeding" | `Triage/ConfirmUnusual` | wait: maintainer approval | `confirmed` `reconsidered` `restarted` |

## Apply (flattened into the root `Triage`)

| source words | state | kind | events |
|---|---|---|---|
| "For `wontfix`, close the issue, with the comment depending on *why*" | `Triage/ChooseDecisionComment` | decision | `rejectionToRecord` `commentChosen` |
| "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close" | `Triage/RecordRejectedRequest` | agent | `rejectionRecorded` `revise` `checkFailed` `failed` |
| "`ready-for-agent`: post an agent brief comment" / "`needs-info`: post triage notes" / "Optional comment if there's partial progress." | `Triage/DraftDecisionComment` | agent | `commentSkipped` `commentDrafted` `revise` `checkFailed` `failed` |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | `Triage/ComposeDecisionComment` | engine write of `comment.md` | `commentComposed` |
| "**Apply the outcome**" | `Triage/ApplyDecision` | agent | `decisionApplied` `revise` `checkFailed` `failed` |
| (added: names the end reached) | `Triage/NameAppliedOutcome` | decision | `readyForAgent` `readyForHuman` `needsInfo` `needsTriage` `closedImplemented` `closedRejected` |

## Override (`Triage/Override`)

| source words | state | kind | events |
|---|---|---|---|
| "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." (roles read first) | `Triage/ReadCurrentRoles` | agent | `read` `revise` `checkFailed` `failed` |
| "The maintainer can override at any time; flag transitions that look unusual" | `Triage/CheckOverride` | rule check | `conflicting` `briefOpen` `reasonOpen` `ready` |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Triage/ConfirmConflict` | wait: maintainer form | `accepted` `overrideDeclined` |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Triage/AskOverrideBrief` | wait: maintainer form | `answered` `overrideDeclined` |
| "with the comment depending on *why*" | `Triage/AskWontfixReason` | wait: maintainer form | `answered` `overrideDeclined` |
| "Skip grilling." (draft only, changes nothing) | `Triage/DraftOverride` | agent | `notFound` `drafted` `revise` `checkFailed` `failed` |
| "Confirm what you're about to do (role changes, comment, close)" | `Triage/ConfirmOverride` | wait: maintainer form | `confirmed` `revise` `overrideDeclined` |
| "then act." | `Triage/ActOnOverride` | agent | `applied` `revise` `checkFailed` `failed` |
| (added: names the end reached) | `Triage/NameOverrideExit` | decision | `readyForAgent` `readyForHuman` `needsInfo` `needsTriage` `closedImplemented` `closedRejected` |

## Parallel groups

| source words | state | kind |
|---|---|---|
| none: the source states no parallel work ("Run two checks against the codebase" is done inside one state) | `Triage/Investigate` | sequential |

## Ends

| end | what holds there |
|---|---|
| `listingShown` | the listing was shown and the maintainer picked no item |
| `setupNeeded` | no usable label mapping was provided; the run says to run /setup-matt-pocock-skills |
| `conflictUnresolved` | conflicting state roles were not resolved; the item is unchanged |
| `cancelled` | the maintainer declined to direct category and state; nothing was decided (Assess may already have moved the item to needs-triage) |
| `readyForAgent` | the item carries ready-for-agent with its agent brief (after an override, a brief only if wanted) |
| `readyForHuman` | the item carries ready-for-human with a brief saying why it cannot be delegated |
| `needsInfo` | the item carries needs-info with triage notes and specific questions; no time limit |
| `needsTriage` | the item carries needs-triage, with an optional comment |
| `closedImplemented` | closed as wontfix, the comment pointing to where the behaviour lives; nothing written to .out-of-scope/ |
| `closedRejected` | closed as wontfix with the rejection explained (an enhancement also recorded in .out-of-scope/) |
| `overrideDeclined` | the maintainer did not confirm the override; nothing changed |
| `checkFailed` | an agent state used its three attempts without a submission its rules accept |
| `failed` | an agent state failed |

## Loops

| source words | loop |
|---|---|
| "Let the maintainer pick." | `Pick` → `Interpret` → `Fallback` → `Pick` or `Query`, until an item is named or the pick is declined |
| "grill it into shape a round of questions at a time" | `GrillRound` ↔ `GrillAnswers`, then back to `Report` (`shaped`, `stopped`) |
| "ask before proceeding" | `ConfirmUnusual` → `CheckTransition`, `Report` or `PresentRecommendation` |
| (added: declined confirmation or missing answer) | `reask` on `PresentRecommendation`, `Report`, `GrillAnswers` |
| "Confirm what you're about to do" | `ConfirmOverride` `revise` → `DraftOverride`; `DraftOverride` `notFound` → `AskWontfixReason`; `ConfirmConflict` → `CheckOverride` |
| (added: submission rejected) | `revise` on each agent state, up to 3 rounds |

## Sentences left out

| source words | why |
|---|---|
| "name: triage / description / disable-model-invocation: true" | skill metadata, not process behaviour |
| "Move issues on the project issue tracker through a small state machine of triage roles." | summary; it is the process description and outcome, not a step |
| "Reference docs: AGENT-BRIEF.md, OUT-OF-SCOPE.md" | not steps; passed as the `guides` parameter and read by the drafting states |
| "Two **category** roles / Five **state** roles" | not steps; they are the enumerations in schemas and rules |
| "These are canonical role names. The actual label strings used in the issue tracker may differ." | not a step; the `labels` parameter |
| "Examples: "Show me anything that needs my attention" …" | examples of the `request` parameter |
| "Resuming a previous session … present an updated picture before continuing." | no state of its own; covered by `ReadItem` (`priorNotes`, `reporterReplied`) and `PresentRecommendation` |

## Cast

| role | states |
|---|---|
| maintainer | `Pick` `ResolveConflict` `PresentRecommendation` `Report` `GrillAnswers` `ConfirmUnusual` `ConfirmConflict` `AskOverrideBrief` `AskWontfixReason` `ConfirmOverride` |
| triage agent | `Interpret` `Query` `ReadItem` `MoveState` `Investigate` `Recommend` `Verify` `GrillRound` `RecordRejectedRequest` `DraftDecisionComment` `ApplyDecision` `ReadCurrentRoles` `DraftOverride` `ActOnOverride` |
| reporter | none: the reporter acts on the tracker, outside the run; `ReadItem` reads their replies |
| (check) | `CheckSetup` `CheckTransition` `CheckOverride` |
| (decision) | `Fallback` `SortState` `ChooseDecisionComment` `NameAppliedOutcome` `NameOverrideExit` |
| (handler) | `ComposeDecisionComment` |

The composite states `Intake`, `Assess`, `Settle` and `Override` of `Triage` group the rows above.

## Goals

- The item carries the directed category and state roles: `ApplyDecision` (after `Settle`) or `ActOnOverride` produces it; holds at `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedImplemented`, `closedRejected`.
- The comment that state calls for is on the item: `ComposeDecisionComment` + `ApplyDecision`, or `DraftOverride` + `ActOnOverride`; holds at `readyForAgent` (after an override, only if a brief was wanted), `readyForHuman`, `needsInfo`, `closedImplemented`, `closedRejected`; optional at `needsTriage`.
- A wontfix item is closed: `ApplyDecision` / `ActOnOverride`; holds at `closedImplemented`, `closedRejected`.
- A listing was shown: `Query` produces it, `Pick` shows it; holds at `listingShown`.
- The label mapping is missing and the maintainer was told: `CheckSetup`; holds at `setupNeeded`.
- Conflicting state roles were left unresolved: `ResolveConflict`; holds at `conflictUnresolved`.
- Direction of category and state was declined: `PresentRecommendation` / `Report`; holds at `cancelled`.
- An override was declined: `ConfirmConflict`, `AskOverrideBrief`, `AskWontfixReason`, `ConfirmOverride`; holds at `overrideDeclined`. In the current chart the first three of these would fail the visit on a decline (see RESULT.md, Verification).
- No goal fact is claimed at `checkFailed` or `failed`: the run stopped, and tracker changes made before the stop may remain.
