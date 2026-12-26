# MAPPING

The source is the `triage` skill. One process, `Triage`, runs one `/triage` request. The item's lifecycle (unlabeled, needs-triage, needs-info and the rest) lives in the labels of the issue tracker: one run moves the item from the label it has to the next one.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Move issues on the project issue tracker through a small state machine of triage roles." | `Triage/Triage` | the whole run (composite) |
| "If this repo treats external pull requests as a request surface (see the issue-tracker config), triage covers them too" | `Triage/ListAttention`, `Triage/ReadItem` | agent work, the scope read from the config |
| "Resolve a bare `#42` to an issue or PR per the tracker config." | `Triage/ReadItem` | agent work, checked, bounded |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | `Triage/PostAgentBrief`, `Triage/PostHumanBrief`, `Triage/PostTriageNotes`, `Triage/ApplyNeedsTriage`, `Triage/CloseImplemented`, `Triage/CloseRejectedBug`, `Triage/CloseRejectedEnhancement` | part of each posting step's check |
| "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs" | `Triage/PostAgentBrief`, `Triage/PostHumanBrief` | a guide read from a parameter path |
| "[OUT-OF-SCOPE.md](OUT-OF-SCOPE.md): how the `.out-of-scope/` knowledge base works" | `Triage/RecordRejection` | a guide read from a parameter path |
| "Every triaged issue should carry exactly one category role and one state role." | `Triage/ReadyForAgent`, `Triage/ReadyForHuman`, `Triage/NeedsInfo`, `Triage/NeedsTriage`, `Triage/Wontfix` | checked at the ends |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Triage/CheckConflict`, `Triage/ResolveConflict` | a decision, a person's step |
| "The mapping should have been provided to you." | `Triage/CheckMapping` | a decision, the first one of the run |
| "If not, tell the user to run `/setup-matt-pocock-skills`." | `Triage/TellSetup`, `Triage/SetupNeeded` | agent work, an end |
| "an unlabeled issue normally goes to `needs-triage` first" | `Triage/RouteStart`, `Triage/StartTriage` | a decision, a label change |
| "`needs-info` returns to `needs-triage` once the reporter replies" | `Triage/RouteStart`, `Triage/StartTriage` | a decision: applied when triage of the item resumes |
| "The maintainer can override at any time" | `Triage/RouteOverride`, `Triage/Override` | a decision, the override branch |
| "flag transitions that look unusual and ask before proceeding" | `Triage/CheckTransition`, `Triage/ConfirmTransition` (in an override, inside `Triage/ConfirmOverride`) | a decision, a person's step |
| "Interpret the request and act." | `Triage/Interpret`, `Triage/RouteRequest` | agent work, a decision |
| "Query the issue tracker and present three buckets, oldest first" (unlabeled, needs-triage, needs-info with reporter activity) | `Triage/ShowAttention`, `Triage/ListAttention` | agent work, checked, bounded |
| "include external PRs in these buckets and tag each line `[PR]` or `[issue]`. Discovery surfaces only *external* PRs" | `Triage/ListAttention` | part of the listing's check |
| "an explicitly named PR is always triaged regardless of author" | `Triage/ReadItem` | no author filter on a named item |
| "Show counts and a one-line summary per item. Let the maintainer pick." | `Triage/PickItem`, `Triage/Listed` | a person's step, re-asked for an unlisted number |
| "**Gather context.** Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `Triage/GatherContext`, `Triage/ReadItem` | agent work |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area." with the redundancy and prior-rejection checks | `Triage/Gather` | agent work, checked, bounded |
| "Parse any prior triage notes so you don't re-ask resolved questions." | `Triage/CheckNotes`, `Triage/ResumeNotes` | a decision, agent work |
| "**Recommend.** Tell the maintainer your category and state recommendation with reasoning" | `Triage/SettleDirection`, `Triage/Recommend` | agent work, checked, bounded |
| "Wait for direction." | `Triage/Direct` | a person's step |
| "**Verify the claim.** Before any grilling, check that the claim holds up." | `Triage/Verify` | agent work, checked, bounded |
| "Report what happened: confirmed (with code path), failed, or insufficient detail" | `Triage/Verify`, `Triage/Redirect` | agent report, a person keeps or changes the direction |
| "**Grill (if needed).** If the request needs fleshing out" | `Triage/CheckShape`, `Triage/Grill` | a decision, agent work |
| "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Triage/Grill`, `Triage/AnswerRound` | agent work and a person's step in rounds |
| (engine) one exit for every direction settled | `Triage/DirectionSettled` | pass-through end of `SettleDirection` |
| "**Apply the outcome:**" | `Triage/ApplyOutcome`, `Triage/RouteOutcome` | a decision |
| "`ready-for-agent`: post an agent brief comment" | `Triage/PostAgentBrief` | agent work, checked, bounded |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Triage/PostHumanBrief` | agent work, checked, bounded |
| "`needs-info`: post triage notes (template below)." | `Triage/PostTriageNotes` | agent work, checked, bounded |
| "For `wontfix`, close the issue, with the comment depending on *why*" | `Triage/CloseItem`, `Triage/RouteWontfix` | a decision |
| "**Already implemented**: ... Point to where it lives; do **not** write to `.out-of-scope/`" | `Triage/CloseImplemented` | agent work, checked, bounded |
| "**Rejected (bug)**: give a polite explanation, then close." | `Triage/CloseRejectedBug` | agent work, checked, bounded |
| "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close" | `Triage/RecordRejection`, `Triage/CloseRejectedEnhancement` | two agent steps, the push before the link |
| "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Triage/ApplyNeedsTriage` | agent work, checked, bounded |
| "trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act. Skip grilling." | `Triage/ConfirmOverride`, `Triage/ApplyOverride` | a person's step, a label change |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Triage/ConfirmOverride`, `Triage/CheckBrief`, `Triage/ReadyWithoutBrief` | asked in the one confirmation, a decision, an end |
| "Capture everything resolved during grilling under \"established so far\"" and "Questions must be specific and actionable" | `Triage/PostTriageNotes` | part of the notes' check |
| "If prior triage notes exist on the issue or PR, read them, check whether the reporter has answered any outstanding questions" | `Triage/ResumeNotes` | agent work |
| front matter, title, headings, code fences, the example requests | - | out of scope: metadata, layout and examples, no behaviour of their own |

## Conflicts and order chosen

| row | route |
| --- | --- |
| already implemented goes "straight" to step 5, yet the recommendation waits for direction | the recommendation wins: `Triage/Recommend` recommends wontfix, and the item is closed only after `Triage/Direct` |
| ready-for-agent means fully specified, yet an override may skip the brief | the override wins: `Triage/ReadyWithoutBrief` |
| an override is applied "directly", yet actions are confirmed first | one confirmation at `Triage/ConfirmOverride`, then apply, with no gathering, verifying or grilling |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the mapping is missing | `mappingMissing` to `TellSetup`, then end `setupNeeded`: the maintainer was told to run the setup, no label guessed |
| the request asks for a list | `listRequested` to `ListAttention`; `itemsListed` to `PickItem`; `nothingListed` to end `listed` |
| no item picked | `declined` at `PickItem` to end `listed`: the list was shown, nothing picked |
| the picked number is not listed | `unlisted`, back to `PickItem` with the reason |
| the chosen role is not among the conflicting ones | `notCarried`, back to `ResolveConflict` with the reason |
| an enhancement or a wontfix confirmation lacks its reason | `incomplete`, back to `ConfirmOverride` |
| the maintainer declines a form | end `declined`: no comment, item not closed, state roles as at the start, or needs-triage when the start of triage set it (`ResolveConflict`, `ConfirmOverride`, `Direct`, `Redirect`, `AnswerRound`, `ConfirmTransition`) |
| the claim is not confirmed | `claimUnconfirmed` to `Redirect`: `directionKept`, `directionChanged` or `declined` |
| success: ready for an agent | end `readyForAgent`: ready-for-agent is the only state role (from a brief, or an override without one) |
| success: ready for a human | end `readyForHuman`: ready-for-human is the only state role, brief posted |
| success: closed | end `wontfix`: item closed, wontfix the only state role, on every route with the reason's comment |
| success: waiting | end `waitingForReporter`: needs-info only, triage notes with questions posted |
| success: kept | end `keptInTriage`: needs-triage is the only state role |
| a guide is missing | `guideMissing` end: the maintainer is told, no comment, not closed, directed role not applied |
| the `.out-of-scope/` entry cannot be pushed | `notPushed` to end `rejectionNotPushed`: maintainer told, no comment, item not closed |
| a result fails its check | `revise` back to the same step; `checkFailed` on the third attempt. Bounded to 3 for each of `TellSetup`, `Interpret`, `ListAttention`, `ReadItem`, `ResumeNotes`, `Gather`, `Recommend`, `Verify`, `Grill`, `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `ApplyNeedsTriage`, `CloseImplemented`, `CloseRejectedBug`, `RecordRejection`, `CloseRejectedEnhancement` |
| the agent fails or runs out of time | `failed`, `timedOut` ends |
| grilling rounds | `questionsAsked` to `AnswerRound`, `answered` back to `Grill` (loop, unbounded: the maintainer ends it with `grillingEnded` or declines); `shaped` leaves it |
| waiting for the reporter | loop needs-info to needs-triage across runs (unbounded: the run ends at `waitingForReporter`, and a later run resumes it) |

## Outside resources and fakes

| resource | fake |
| --- | --- |
| issue tracker | `fixtures/.server/tracker.mjs` behind `fixtures/bin/tracker`, with items, labels and switches in `fixtures/.server/` |
| issue-tracker config (with the role-to-label mapping) | `fixtures/docs/tracker.md`, variant `fixtures/docs/tracker-issues-only.md` |
| codebase and its remote | `fixtures/repo/`, set up by `fixtures/setup.sh`; PR files under `fixtures/.server/prs/` |
| domain glossary | `fixtures/repo/GLOSSARY.md` |
| ADRs | `fixtures/repo/docs/adr/` |
| `.out-of-scope/` knowledge base | `fixtures/repo/.out-of-scope/` |
| AGENT-BRIEF.md guide | `fixtures/docs/AGENT-BRIEF.md` |
| OUT-OF-SCOPE.md guide | `fixtures/docs/OUT-OF-SCOPE.md` |
| grilling and domain-modeling skills | stubs in `fixtures/repo/.claude/skills/` |
| setup-matt-pocock-skills skill | none: the run only names it |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `PickItem`, `ResolveConflict`, `ConfirmOverride`, `Direct`, `Redirect`, `AnswerRound`, `ConfirmTransition` | `picked`, `declined`, `roleChosen`, `confirmed`, `directedReadyForAgent`, `directedReadyForHuman`, `directedNeedsInfo`, `directedWontfix`, `directedNeedsTriage`, `directionKept`, `directionChanged`, `grillingEnded`, `answered` |
| triage agent | `TellSetup`, `Interpret`, `ListAttention`, `ReadItem`, `ApplyOverride`, `StartTriage`, `ResumeNotes`, `Gather`, `Recommend`, `Verify`, `Grill`, `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `ApplyNeedsTriage`, `CloseImplemented`, `CloseRejectedBug`, `RecordRejection`, `CloseRejectedEnhancement` | `told`, `interpreted`, `itemsListed`, `nothingListed`, `read`, `pictured`, `gathered`, `recommended`, `claimConfirmed`, `claimUnconfirmed`, `questionsAsked`, `shaped`, `briefPosted`, `notesPosted`, `keptForTriage`, `closed`, `notPushed` |
| reporter (out of run) | - | - |
| AFK agent (out of run) | - | - |
| human implementer / merger (out of run) | - | - |
| (check, decision, clock) | `Triage`, `CheckMapping`, `RouteRequest`, `ShowAttention`, `Listed`, `CheckConflict`, `RouteOverride`, `Override`, `CheckBrief`, `ReadyWithoutBrief`, `GatherContext`, `RouteStart`, `CheckNotes`, `SettleDirection`, `CheckShape`, `CheckTransition`, `DirectionSettled`, `ApplyOutcome`, `RouteOutcome`, `CloseItem`, `RouteWontfix`, `SetupNeeded`, `ReadyForAgent`, `ReadyForHuman`, `NeedsInfo`, `NeedsTriage`, `Wontfix`, `RejectionNotPushed` | `mappingPresent`, `mappingMissing`, `setupNeeded`, `listRequested`, `itemNamed`, `unlisted`, `listed`, `conflicting`, `unambiguous`, `notCarried`, `overrideRequested`, `triageRequested`, `incomplete`, `briefWanted`, `briefWaived`, `otherRoleDirected`, `applied`, `readyForAgent`, `markDue`, `roleKept`, `markedInTriage`, `notesFound`, `noNotes`, `grillingNeeded`, `wellShaped`, `unusual`, `usual`, `settled`, `agentBriefDue`, `humanBriefDue`, `triageNotesDue`, `closingDue`, `needsTriageDue`, `guideMissing`, `alreadyImplemented`, `bugRejected`, `enhancementRejected`, `recorded`, `readyForHuman`, `waitingForReporter`, `keptInTriage`, `wontfix`, `rejectionNotPushed`, `revise`, `checkFailed` |
| (handler, join) | - | - |

## Goals

- `Triage`, "the item is left ready for an agent, ready for a human, closed as wontfix, waiting for its reporter or kept in triage": `ReadyForAgent` or `ReadyWithoutBrief` (`readyForAgent`), `ReadyForHuman` (`readyForHuman`), `Wontfix` (`wontfix`), `NeedsInfo` (`waitingForReporter`), `NeedsTriage` (`keptInTriage`).
- `Triage`, "the list was shown without a pick": `Listed` (`listed`). "The maintainer was told to run the setup": `SetupNeeded` (`setupNeeded`).
- `Triage`, "a guide is missing": `PostAgentBrief`, `PostHumanBrief`, `RecordRejection` (`guideMissing`). "A rejection could not be pushed": `RejectionNotPushed` (`rejectionNotPushed`).
- `Triage`, "the maintainer declined at the state declinedAt names": the forms in the Cast (`declined`). "A step failed": any agent step (`checkFailed`, `failed`, `timedOut`).
- `ShowAttention`, "the maintainer picked an item, or the list was presented and none picked, or listing failed": `PickItem`, `Listed`, `ListAttention`.
- `Override`, "the maintainer confirmed the move": `ConfirmOverride`; "the item carries ready-for-agent without a brief": `ApplyOverride`, `ReadyWithoutBrief`; "or directionState goes on to be applied": `CheckBrief`.
- `GatherContext`, "context.md names the code, the redundancy search and the prior rejections": `Gather`; "an untriaged or answered item carries needs-triage": `StartTriage`.
- `SettleDirection`, "directionState and directionCategory hold the maintainer's direction": `Direct`, `Redirect`, `AnswerRound`; "its transition usual or confirmed": `CheckTransition`, `ConfirmTransition`, `DirectionSettled`.
- `ApplyOutcome`, "the item carries directionState as its only state role with its comment": `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `ApplyNeedsTriage`, `CloseItem`.
- `CloseItem`, "the item is closed and carries wontfix, its comment fitting the reason": `CloseImplemented`, `CloseRejectedBug`, `CloseRejectedEnhancement`; "or the guide is missing or the entry not pushed, the item left open": `RecordRejection`.
