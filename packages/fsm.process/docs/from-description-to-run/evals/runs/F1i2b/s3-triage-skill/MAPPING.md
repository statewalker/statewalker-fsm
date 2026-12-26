# Triage: source → chart

Source: `source.md` (the triage skill). Process `Triage`. `Assess` and `Substantiate` were parts of the draft; they were flattened, so their states are `Triage/…` states. `Intake`, `Apply` and `Override` are composite states.

## Stages

| source words | state | kind | events |
| --- | --- | --- | --- |
| "Move issues on the project issue tracker through a small state machine of triage roles." | `Triage/Triage` | root process | ends listed below |
| "The maintainer invokes `/triage` and describes what they want in natural language." | `Triage/Intake` | composite | `itemChosen`, `overrideAsked`, `listShown`, `setupMissing`, `failed`, `checkFailed` |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Triage/CheckSetup` | decision, writes `setup-needed.md` | `setupMissing`, `configured` |
| "Interpret the request and act." | `Triage/Interpret` | agent work | `itemNamed`, `listAsked`, `revise`, `checkFailed` (`move` in its output carries a requested direct move) |
| "Query the issue tracker and present three buckets, oldest first" | `Triage/ListItems` | agent work | `listed`, `revise`, `checkFailed` |
| "Show counts and a one-line summary per item. Let the maintainer pick." | `Triage/PickItem` | person's step | `picked`, `listShown` |
| "Resolve a bare `#42` to an issue or PR per the tracker config." | `Triage/LoadItem` | agent work | `loaded`, `conflicting`, `unresolved`, `revise`, `checkFailed` |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Triage/SettleRoles` | person's step | `settled`, `unsettled` |
| (engine) serves "trust them and apply the role directly" | `Triage/Route` | decision | `overrideAsked`, `itemChosen` |
| "Gather context." … "Run two checks against the codebase: (a) redundancy … (b) prior rejection"; "Tell the maintainer your category and state recommendation"; "If prior triage notes exist … read them" | `Triage/Investigate` | agent work | `triageLabelDue`, `assessed`, `revise`, `checkFailed` |
| "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies" | `Triage/MarkNeedsTriage` | agent work | `labelled`, `revise`, `checkFailed` |
| "Wait for direction." | `Triage/TakeDirection` | person's step (wait) | `directionGiven`, `directionWithheld` |
| (engine) serves "Verify the claim." under the maintainer's direction | `Triage/CheckVerification` | decision | `verificationAsked`, `verificationSkipped` |
| "Before any grilling, check that the claim holds up." | `Triage/Verify` | agent work | `claimConfirmed`, `claimRefuted`, `detailInsufficient`, `nothingToCheck`, `revise`, `checkFailed` |
| (engine) serves "Grill (if needed)." | `Triage/CheckGrilling` | decision | `grillingRuledOut`, `grillingOpen` |
| "grill it into shape a round of questions at a time … updating `GLOSSARY.md`/ADRs inline" | `Triage/GrillRound` | agent work (skills) | `roundAsked`, `requestShaped`, `revise`, `checkFailed` |
| "a round of questions at a time" (the answers) | `Triage/AnswerRound` | person's step | `roundAnswered`, `grillingStopped` |
| "Report what happened: confirmed (with code path), failed, or insufficient detail" (q1: after a failure the maintainer chooses) | `Triage/ChooseOutcome` | person's step | `outcomeProposed`, `choiceWithheld` |
| "Apply the outcome" (the outcome to apply) | `Triage/Propose` | agent work | `outcomeProposed`, `revise`, `checkFailed` |
| "Apply the outcome" | `Triage/Apply` | composite | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedImplemented`, `closedRejected`, `notConfirmed`, `failed`, `checkFailed` |
| (engine) serves "Apply the outcome" | `Triage/TakeProposal` | decision | `taken` |
| "post an agent brief comment"; "post triage notes"; "write to `.out-of-scope/`"; "Point to where it lives" | `Triage/Draft` | agent work | `drafted`, `revise`, `checkFailed` |
| "Confirm what you're about to do (role changes, comment, close), then act." (q2: on this route too) | `Triage/Confirm` | person's step | `confirmed`, `corrected`, `notConfirmed` |
| "Apply the outcome", "close the issue" | `Triage/Act` | agent work | `applied`, `failed`, `revise`, `checkFailed` |
| (engine) serves the five outcomes of step 5 | `Triage/Report` | decision | `closedImplemented`, `closedRejected`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage` |
| "If the maintainer says \"move #42 to ready-for-agent\", trust them and apply the role directly. … Skip grilling." | `Triage/Override` | composite | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedImplemented`, `closedRejected`, `overrideWithdrawn`, `failed`, `checkFailed` |
| (engine) serves the quick override: what the move still lacks | `Triage/SettleOverride` | decision | `categoryMissing`, `reasonMissing`, `briefOpen`, `commentFree`, `draftNeeded` |
| "Every triaged issue should carry exactly one category role and one state role." | `Triage/ChooseOverrideCategory` | person's step | `categoryChosen`, `overrideWithdrawn` |
| "with the comment depending on *why*" | `Triage/ChooseWontfixReason` | person's step | `reasonChosen`, `overrideWithdrawn` |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Triage/OfferOverrideBrief` | person's step | `briefAnswered`, `overrideWithdrawn` |
| "Confirm what you're about to do (role changes, comment, close)" (the comment) | `Triage/DraftOverrideComment` | agent work | `drafted`, `revise`, `checkFailed` |
| "Confirm what you're about to do (role changes, comment, close), then act." | `Triage/ConfirmOverride` | person's step | `confirmed`, `changeAsked`, `overrideWithdrawn` |
| "then act" | `Triage/ApplyOverride` | agent work | `applied`, `revise`, `checkFailed` |
| (engine) serves the outcome of the quick override | `Triage/RouteOverride` | decision | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedImplemented`, `closedRejected` |

The source names no parallel group and the chart has none.

## Ends

| end | what holds there |
| --- | --- |
| `setupMissing` | config or label mapping missing; `setup-needed.md` says to run the setup; nothing changed |
| `listShown` | the list was shown; no item picked |
| `directionWithheld` | no direction on the recommendation; a `needs-triage` label from assessment may remain |
| `choiceWithheld` | verification failed; no outcome chosen or applied |
| `notConfirmed` | the outcome was not confirmed; no outcome applied |
| `overrideWithdrawn` | the direct move was not confirmed; nothing moved |
| `readyForAgent` | item labelled ready-for-agent (with a brief, unless a direct move skipped it) |
| `readyForHuman` | item labelled ready-for-human |
| `needsInfo` | item labelled needs-info, waiting on the reporter; no timer (q3) |
| `needsTriage` | item labelled needs-triage |
| `closedImplemented` | item closed wontfix, already implemented |
| `closedRejected` | item closed wontfix, rejected |
| `failed` | a change could not be made (`Act`), or agent work failed; changes may be partial |
| `checkFailed` | agent work did not pass its check within its rounds; changes may be partial |

## Loops

| loop | states | leaves when |
| --- | --- | --- |
| send back and redo (`revise`) | every agent state | the check passes, or the rounds run out (`checkFailed`) |
| reference matches no single item | `LoadItem` → `ListItems` → `PickItem` → `LoadItem` | `loaded`, or `listShown` |
| conflicting roles left unsettled | `SettleRoles` → `ListItems` | `settled`, or `listShown` |
| grilling rounds | `GrillRound` ↔ `AnswerRound` | `requestShaped`, or `grillingStopped` |
| correction of the outcome | `Confirm` → `Draft` | `confirmed`, or `notConfirmed` |
| missing fact of a direct move | `SettleOverride` ↔ `ChooseOverrideCategory`, `ChooseWontfixReason`, `OfferOverrideBrief` | `commentFree`, `draftNeeded`, or `overrideWithdrawn` |
| change to the override draft | `ConfirmOverride` ↔ `DraftOverrideComment` | `confirmed`, or `overrideWithdrawn` |

## Sentences moved or left out

| source words | where, and why |
| --- | --- |
| Frontmatter: "name: triage … disable-model-invocation: true" | out of scope: metadata for the skill loader |
| "If this repo treats external pull requests as a request surface … triage covers them too" | `trackerConfig.prsInScope` and `externalRule`; read by `ListItems`; `LoadItem` takes a named PR whoever wrote it |
| "Every comment … **must** start with this disclaimer" | constant `aiDisclaimer`; prompts and checks of `Draft`, `DraftOverrideComment`, `ApplyOverride` |
| "Reference docs" (AGENT-BRIEF.md, OUT-OF-SCOPE.md) | parameters `agentBriefGuide`, `outOfScopeGuide` |
| "Two category roles", "Five state roles", "For a PR, the same states read against the attached code" | parameter `labels`; schemas and prompts of `Investigate`, `Propose`, `Draft` |
| "flag transitions that look unusual and ask before proceeding" | the messages of `Confirm` and `ConfirmOverride` |
| "The maintainer can override at any time" | narrowed: a direct move is taken from the starting request; later the maintainer corrects at `Confirm` or `ConfirmOverride` |
| "A confirmed verification makes a much stronger agent brief." | a remark; `findings` reaches `Draft` |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `PickItem`, `SettleRoles`, `TakeDirection`, `AnswerRound`, `ChooseOutcome`, `Confirm`, `ChooseOverrideCategory`, `ChooseWontfixReason`, `OfferOverrideBrief`, `ConfirmOverride` | `picked`, `listShown`, `settled`, `unsettled`, `directionGiven`, `directionWithheld`, `roundAnswered`, `grillingStopped`, `outcomeProposed` (`ChooseOutcome`), `choiceWithheld`, `confirmed`, `corrected`, `notConfirmed`, `categoryChosen`, `reasonChosen`, `briefAnswered`, `changeAsked`, `overrideWithdrawn` |
| triage agent (assumed) | `Interpret`, `ListItems`, `LoadItem`, `Investigate`, `MarkNeedsTriage`, `Verify`, `GrillRound`, `Propose`, `Draft`, `Act`, `DraftOverrideComment`, `ApplyOverride` | `itemNamed`, `listAsked`, `listed`, `loaded`, `conflicting`, `unresolved`, `triageLabelDue`, `assessed`, `labelled`, `claimConfirmed`, `claimRefuted`, `detailInsufficient`, `nothingToCheck`, `roundAsked`, `requestShaped`, `outcomeProposed` (`Propose`), `drafted`, `applied`, `failed` |
| reporter (out of run) | none: the reply arrives on the tracker and a later run reads it | |
| (check) | `Interpret`, `ListItems`, `LoadItem`, `Investigate`, `MarkNeedsTriage`, `Verify`, `GrillRound`, `Propose`, `Draft`, `Act`, `DraftOverrideComment`, `ApplyOverride` | `revise`, `checkFailed` |
| (decision) | `CheckSetup`, `Route`, `CheckVerification`, `CheckGrilling`, `TakeProposal`, `Report`, `SettleOverride`, `RouteOverride` | `setupMissing`, `configured`, `overrideAsked`, `itemChosen`, `verificationAsked`, `verificationSkipped`, `grillingRuledOut`, `grillingOpen`, `taken`, `closedImplemented`, `closedRejected`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `categoryMissing`, `reasonMissing`, `briefOpen`, `draftNeeded` |

`commentFree` (`SettleOverride`) is also sent by the decision. It is not in the sends column: see `RESULT.md`, Departures.

## Goals

- The item carries one category role and the one state role the maintainer confirmed: `Act` (triage agent) after `Confirm` (maintainer), or `ApplyOverride` after `ConfirmOverride`; holds at `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `closedImplemented`, `closedRejected`.
- The item has the comment that state needs: `Draft` with `Act`, or `DraftOverrideComment` with `ApplyOverride`; holds at `readyForAgent` (none when a direct move skips the brief), `readyForHuman`, `needsInfo`, `needsTriage` (only with partial progress), `closedImplemented`, `closedRejected`.
- A wontfix item is closed: `Act` or `ApplyOverride`; holds at `closedImplemented`, `closedRejected`.
- A rejected enhancement, and only it, is recorded in `.out-of-scope/`: `Draft` with `Act`, or `DraftOverrideComment` with `ApplyOverride`; holds at `closedRejected`.
- The list was shown and no item picked: `ListItems`, `PickItem`; holds at `listShown`.
- The setup is missing and the maintainer was told: `CheckSetup`; holds at `setupMissing`.
- No outcome was applied: no direction (`TakeDirection`, `directionWithheld`), no choice (`ChooseOutcome`, `choiceWithheld`), no confirmation (`Confirm`, `notConfirmed`; the override forms, `overrideWithdrawn`). A `needs-triage` label from `MarkNeedsTriage` may remain.
- A run that ends at `failed` or `checkFailed` promises none of the facts above; tracker changes may be partial.
