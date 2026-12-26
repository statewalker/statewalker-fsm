# Mapping: source.md to the Triage chart

The library is one process, `Triage`. This table maps the source to its states. It describes the chart as written; for what the checks say about it, see RESULT.md.

## Stages, decisions, persons, waits, parallel groups

| source's words | state | kind | events |
|---|---|---|---|
| "Move issues on the project issue tracker through a small state machine of triage roles." | `Triage/Triage` | composite (stage) | - |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Triage/Choose` | composite (stage) | - |
| "These are canonical role names. The actual label strings used in the issue tracker may differ. The mapping should have been provided to you." | `Triage/CheckMapping` | decision | `mappingComplete`, `mappingIncomplete` |
| "If not, tell the user to run `/setup-matt-pocock-skills`." | `Triage/TellSetup` | person (form) | `unconfigured` |
| "Interpret the request and act." | `Triage/ReadRequest` | agent | `numberNamed`, `listAsked`, `revise`, `checkFailed` |
| "Query the issue tracker and present three buckets, oldest first" | `Triage/BuildListing` | agent | `listingBuilt`, `revise`, `checkFailed` |
| "Show counts and a one-line summary per item. Let the maintainer pick." | `Triage/PickItem` | person (form) | `itemPicked`, `listed` |
| "Resolve a bare `#42` to an issue or PR per the tracker config." | `Triage/LookUpItem` | agent | `itemFound`, `conflictFound`, `itemMissing`, `revise`, `checkFailed` |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Triage/ResolveConflict` | person (form) | `conflictResolved`, `conflictUnresolved` |
| "Quick state override" against "Triage a specific issue or PR" | `Triage/RouteMove` | decision | `overrideAsked`, `itemChosen` |
| "**Gather context.**" | `Triage/Gather` | composite (stage) | - |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes so you don't re-ask resolved questions." | `Triage/ReadItem` | agent | `triageDue`, `itemRead` |
| "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies" | `Triage/MoveToTriage` | agent | `moved`, `revise`, `checkFailed` |
| "Explore the codebase ... Run two checks against the codebase: (a) **redundancy** ... (b) **prior rejection**" | `Triage/CheckCodebase` | agent | `gathered`, `revise`, `checkFailed` |
| "**Recommend.**" ... "**Verify the claim.**" ... "**Grill (if needed).**" | `Triage/Settle` | composite (stage) | - |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Triage/Recommend` | agent | `recommended`, `revise`, `checkFailed` |
| "Wait for direction."; "flag transitions that look unusual and ask before proceeding" | `Triage/Direct` | person (form) | `directed`, `directionWithheld` |
| "Before any grilling, check that the claim holds up." / "Grill (if needed)" | `Triage/Proceed` | decision | `verificationDue`, `grillingDue`, `findingsReady` |
| "For a bug, reproduce it from the reporter's steps. For a PR, confirm the diff does what it claims" | `Triage/Verify` | agent | `verified`, `revise`, `checkFailed` |
| "call the Skill tool twice, for \"grilling\" and \"domain-modeling\", and grill it into shape a round of questions at a time" | `Triage/Grill` | agent | `roundAsked`, `shaped`, `revise`, `checkFailed` |
| "a round of questions at a time" | `Triage/AnswerRound` | person (form) | `answered`, `stopped` |
| "Report what happened: confirmed (with code path), failed, or insufficient detail" (answer q1: return to the maintainer when the picture changes) | `Triage/Conclude` | agent | `settled`, `pictureChanged`, `revise`, `checkFailed` |
| "**Apply the outcome:**" | `Triage/Apply` | composite (stage) | - |
| "with the comment depending on *why*" | `Triage/PickApplyComment` | decision | `briefDue`, `notesDue`, `progressDue`, `noCommentDue`, `rejectionDue`, `closingDue` |
| "**Rejected (enhancement)**: write to `.out-of-scope/`" | `Triage/RecordApplyRejection` | agent | `recorded`, `revise`, `checkFailed` |
| "`ready-for-agent`: post an agent brief comment"; "`ready-for-human`: ... note why it can't be delegated" | `Triage/DraftApplyBrief` | agent | `drafted`, `revise`, `checkFailed` |
| "`needs-info`: post triage notes"; "Optional comment if there's partial progress." | `Triage/ComposeApplyNotes` | write (no agent) | `composed` |
| "**Already implemented** ... Point to where it lives"; "**Rejected (bug)**: give a polite explanation, then close." | `Triage/DraftApplyClosing` | agent | `drafted`, `revise`, `checkFailed` |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | `Triage/PostApplyComment` | agent | `posted`, `failed`, `revise`, `checkFailed` |
| "Every triaged issue should carry exactly one category role and one state role."; "close the issue" | `Triage/SetApplyRoles` | agent | `applied`, `failed`, `revise`, `checkFailed` |
| "Apply the outcome" (names the end reached) | `Triage/NameApplyExit` | decision | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` |
| "**Quick state override**"; "trust them and apply the role directly ... Skip grilling." | `Triage/Override` | composite (stage) | - |
| "If moving to `ready-for-agent` without a grilling session, ask ..." / "the comment depending on *why*" | `Triage/CheckTarget` | decision | `briefOpen`, `reasonMissing`, `readyToDraft` |
| "ask whether they want to write an agent brief" | `Triage/AskBrief` | person (form) | `briefWanted`, `briefSkipped`, `overrideDropped` |
| "with the comment depending on *why*" (asked when a wontfix move gives no reason) | `Triage/AskWhy` | person (form) | `reasonGiven`, `overrideDropped` |
| "Confirm what you're about to do (role changes, comment, close)" | `Triage/Draft` | agent | `drafted`, `revise`, `checkFailed` |
| "Confirm what you're about to do (role changes, comment, close), then act." | `Triage/Confirm` | person (form) | `confirmed`, `changesAsked`, `overrideDropped` |
| "then act" | `Triage/Act` | agent | `applied`, `revise`, `checkFailed` |
| "apply the role directly" (names the end reached) | `Triage/Route` | decision | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` |

The only explicit wait in the source is "Wait for direction" (`Direct`). Waiting for the reporter is not a state: the run ends on `needsInfo`, and `ReadItem` moves a replied item back to needs-triage on a later invocation.

The source has no parallel group. The two codebase checks are both done by `CheckCodebase`, and the two skill calls by `Grill`.

## Ends

| end | what holds there |
|---|---|
| `unconfigured` | the label mapping is incomplete and the maintainer was told to run the setup |
| `listed` | the listing was shown and nothing was picked |
| `conflictUnresolved` | the maintainer declined to resolve conflicting state roles; the item is unchanged |
| `directionWithheld` | nothing is applied; the item keeps the roles it had after gathering |
| `overrideDropped` | the direct move was not confirmed or a question about it went unanswered; the item is unchanged |
| `readyForAgent` | the item carries ready-for-agent |
| `readyForHuman` | the item carries ready-for-human |
| `needsInfo` | the item carries needs-info |
| `needsTriage` | the item carries needs-triage |
| `alreadyImplemented` | the item is closed as wontfix because the change exists |
| `rejected` | the item is closed as wontfix because it was rejected |
| `failed` | a step failed (for example the tracker refused a comment or a label change); changes already made may remain |
| `checkFailed` | an agent step ran out of attempts to pass its check; changes already made may remain |

## Loops

| loop | bound |
|---|---|
| `revise` on an agent step back to itself | the state's rounds (3; `Verify` 2; `Draft` 10), then `checkFailed` |
| `LookUpItem` `itemMissing` → `BuildListing` → `PickItem` `itemPicked` → `LookUpItem` | each pass through `PickItem` needs a person |
| `Direct`, `AnswerRound`, `PickItem`, `ResolveConflict` `reask` (engine re-ask of an answer no rule takes) | a person |
| `Grill` `roundAsked` → `AnswerRound` `answered` → `Grill` | the maintainer can decline (`stopped`); `Grill` also declares rounds 3 |
| `Conclude` `pictureChanged` → `Direct` → `Proceed` → ... → `Conclude` | the maintainer can decline (`directionWithheld`); `Conclude` declares rounds 3 |
| `Confirm` `changesAsked` → `Draft` `drafted` → `Confirm` | the maintainer can drop; `Draft` declares rounds 10 |

## Sentences left out or carried outside the states

| source's words | where it went, or why it has no state |
|---|---|
| the front matter (`name`, `description`, `disable-model-invocation`) | skill metadata, not a step |
| "Reference docs": AGENT-BRIEF.md, OUT-OF-SCOPE.md | read by the drafting steps through the `guides` parameter; their contents are not in the source |
| the four example invocations | examples of `request` |
| "**a PR is an issue with attached code**" and the PR reading of the states | the item's `kind`, and text in the step prompts; no separate states |
| "This filter is discovery-only; an explicitly named PR is always triaged regardless of author." | `BuildListing` filters external PRs; `LookUpItem` applies no author filter |
| "When PRs are in scope, include external PRs ... tag each line `[PR]` or `[issue]`" | the `BuildListing` prompt and the `PickItem` message |
| "The maintainer can override at any time" | only partly carried: a direct move is read from the request (`RouteMove`), and forms can be declined; no state takes an override in the middle of a run |
| "Capture everything resolved during grilling under \"established so far\"" and the needs-info template | the `ComposeApplyNotes` write and the `Draft` prompt |
| "Resuming a previous session ... present an updated picture before continuing." | `ReadItem` (prior notes) and the `Direct` form; no separate state |
| "for a PR ... `ready-for-human` means it's ready for a human to merge" | the `DraftApplyBrief` prompt |

## Cast

| role | states |
|---|---|
| maintainer | `TellSetup`, `PickItem`, `ResolveConflict`, `Direct`, `AnswerRound`, `AskBrief`, `AskWhy`, `Confirm` |
| triage agent | `ReadRequest`, `BuildListing`, `LookUpItem`, `ReadItem`, `MoveToTriage`, `CheckCodebase`, `Recommend`, `Verify`, `Grill`, `Conclude`, `RecordApplyRejection`, `DraftApplyBrief`, `DraftApplyClosing`, `PostApplyComment`, `SetApplyRoles`, `Draft`, `Act` |
| (decision) | `CheckMapping`, `RouteMove`, `Proceed`, `PickApplyComment`, `ComposeApplyNotes`, `NameApplyExit`, `CheckTarget`, `Route` |
| reporter | no state: replies arrive on the tracker and are read by `ReadItem` |
| issue tracker | no state: an outside system used by the triage agent's steps |

## Goals

The root outcome, one fact each:

- The listing was shown: produced by `BuildListing`, shown by `PickItem`. Holds at `listed`.
- The setup was asked for: `TellSetup`. Holds at `unconfigured`.
- A direct move was dropped: `AskBrief`, `AskWhy`, `Confirm`. Holds at `overrideDropped`.
- An item was left as it was because its conflicting state roles were not resolved: `ResolveConflict`. Holds at `conflictUnresolved`.
- An item was left with the roles it had after gathering because direction was withheld: `Direct`. Holds at `directionWithheld`.
- One item carries the state role the maintainer directed: `SetApplyRoles` (settled route) or `Act` (direct move). Holds at `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`.
- Not part of the outcome: `failed` and `checkFailed` end the run with that outcome possibly unmet.
