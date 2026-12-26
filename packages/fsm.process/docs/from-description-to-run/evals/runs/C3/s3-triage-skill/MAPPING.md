# MAPPING: Triage

One process, `Triage`. One run handles one request of the maintainer: a list, or one issue or PR ("item") to one outcome. The owner's answers are marked `q1` to `q5` (see "Owner's answers").

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you" | `CheckSetup` | a decision on the parameter `labelMapping`: a label for all seven roles |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | `TellSetup` | a person's step (a notice), then the end `setupMissing` |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act" | `Request/InterpretRequest` | agent work on the parameter `request` |
| (engine) serves "Interpret the request": it is unclear, or its item was not found | `Request/ClarifyRequest` | a person's step, asked until clear |
| "Query the issue tracker and present three buckets, oldest first"; "What's ready for agents to pick up?" | `Request/ListItems` | agent work, read only: `query` is `attention` or `readyForAgent` |
| "Show counts and a one-line summary per item. Let the maintainer pick" | `Request/PickItem` | a person's step; the form counts and sorts each bucket itself |
| "Resolve a bare `#42` to an issue or PR per the tracker config"; "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" | `Request/ReadItem` | agent work, read only |
| "If state roles conflict, flag it and ask the maintainer before doing anything else"; "Quick state override" | `RouteItem` | a decision from data |
| "flag it and ask the maintainer" | `ResolveConflict` | a person's choice among the roles the item carries |
| "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies" (`q4`) | `MarkInTriage` | agent work on the tracker: one label |
| "Confirm what you're about to do (role changes, comment, close), then act"; "ask whether they want to write an agent brief" (`q2`) | `ConfirmMove` | a person's step; `moveConfirmed` leads to `WriteComment`, `moveWithoutComment` (no brief wanted, or `needs-triage` without a note) to `ApplyRole` |
| "Gather context"; "Run two checks against the codebase"; "read them, check whether the reporter has answered any outstanding questions" | `Evaluate/GatherContext` | agent work |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary"; "present an updated picture before continuing" | `Evaluate/Recommend` | agent work; the report `GiveDirection` shows |
| "Wait for direction" | `Evaluate/GiveDirection` | a person's step, no time limit |
| "Verify the claim. Before any grilling, check that the claim holds up" | `Evaluate/VerifyClaim` | agent work |
| "Grill (if needed)"; "Apply the outcome" (`q1`: the maintainer decides) | `Evaluate/DecideOutcome` | a person's choice |
| "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `Evaluate/AskRound` | agent work, one round a visit |
| "a round of questions at a time" | `Evaluate/AnswerRound` | a person's step |
| "flag transitions that look unusual and ask before proceeding" | `Evaluate/CheckTransition`, `Evaluate/ConfirmUnusual` | a decision, a person's approval |
| "Apply the outcome", the comment of each outcome | `WriteComment` | agent work: drafted and checked before anything is posted |
| "Apply the outcome" | `ApplyOutcome` | agent work on the tracker: record, comment, roles, close; one end per state role |
| "apply the role directly"; "`needs-triage`: apply the role. Optional comment" | `ApplyRole` | agent work on the tracker, for an outcome without a comment: the two labels only |

Two composites, each a phase whose states share cells: `Request` (the reading of the request) and `Evaluate` (steps 1 to 4 and the choice of outcome). Step 5 (`WriteComment`, `ApplyOutcome`, `ApplyRole`) stays in the root: a confirmed move without a comment enters it at `ApplyRole`, and its states read mostly what earlier phases wrote.

## Contents and rules

| source | carried by |
| --- | --- |
| "must start with this disclaimer" | `constants.disclaimer`; `WriteComment`'s prompt fixes the line, its rule checks the comment starts with it |
| "Every triaged issue should carry exactly one category role and one state role" | the rules of `ApplyOutcome` and `ApplyRole`: two labels of the mapping, those of the outcome |
| "The actual label strings used in the issue tracker may differ" | `labelMapping` in the root's inputs, shown to every agent; the rules of `MarkInTriage`, `ApplyOutcome` and `ApplyRole` read labels through it |
| "Unlabeled", "`needs-triage`", "`needs-info` with reporter activity since the last triage notes" | `items[].bucket`, checked against `query`; the last one's condition is in `ListItems`' prompt |
| "oldest first"; "Show counts" | `PickItem`'s form sorts by `openedAt` and counts |
| "tag each line `[PR]` or `[issue]`"; "Discovery surfaces only *external* PRs" | `prsInScope`: the form tags, the rule refuses a PR when out of scope; who is external: `ListItems`' prompt, from the tracker config |
| "an explicitly named PR is always triaged regardless of author" | `ReadItem`'s description and prompt |
| "Parse any prior triage notes so you don't re-ask resolved questions" | `context.md` section Prior triage notes, read by `AskRound` and `WriteComment` |
| "redundancy ... by domain concept (not just the request's wording), and report where you looked" | `context.md` section Redundancy, `searched` (not empty), `implementedAt` |
| "If found, it's an already-implemented `wontfix`" | `Recommend`'s rule: `implementedAt` forces that proposal |
| "read `.out-of-scope/*.md` and surface any that resembles this request" | `context.md` section Prior rejections; `Recommend`'s prompt puts it in `recommendation.md` |
| "using the project's domain glossary, respecting ADRs in the area" | `GatherContext`'s prompt |
| "For a bug, reproduce it"; "For a PR ... check it out, run the relevant tests or commands" | `VerifyClaim`'s prompt, by kind |
| "confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" | `verdict` (`confirmed` needs `codePath`; "failed" is `notConfirmed`; `insufficientDetail` must propose `needs-info`) |
| "call the Skill tool twice, for "grilling" and "domain-modeling"" | `AskRound`'s prompt calls both skills when available and says how to work without them |
| "`ready-for-agent`: post an agent brief comment" | `WriteComment`'s prompt for `stateRole` `ready-for-agent`, by the guide at `agentBriefGuide`; "for a PR", the next step on the diff |
| "note why it can't be delegated" | `WriteComment` for `ready-for-human`; `notDelegable` must stand in the comment |
| "post triage notes (template below)" | `WriteComment` for `needs-info`; the rule checks the heading, both parts and the reporter's handle |
| "Capture everything resolved during grilling under "established so far"" | `grilling.md` section Established so far, read by `WriteComment` |
| "Questions must be specific and actionable" | `WriteComment`'s prompt (a judgment no rule makes) |
| "Point to where it lives; do **not** write to `.out-of-scope/`" | `WriteComment` for `wontfixReason` `alreadyImplemented`; `implementedIn` must stand in the comment, `outOfScopePath` must be empty |
| "Rejected (bug): give a polite explanation, then close" | `WriteComment` for `rejected` and `bug`, `outOfScopePath` empty |
| "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `WriteComment` for `rejected` and `enhancement`: `out-of-scope.md`, `outOfScopePath` linked in the comment; `ApplyOutcome` saves, posts, sets roles, closes, in this order |
| "`needs-triage`: apply the role. Optional comment if there's partial progress" | `WriteComment` for `needs-triage`; `nothingToAdd` leads to `ApplyRole`, which posts none |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the request is unclear, or the tracker has no such item | `unclear`, `itemNotFound` to `ClarifyRequest`, `clarified` back to `InterpretRequest` (loop; the maintainer ends it with `leftUnchanged`) |
| an answer off the list, or a role the item does not carry | the same form again (`reask`) |
| nothing picked, or nothing to pick | `listed` |
| state roles conflict | `rolesConflict` to `ResolveConflict`, `resolved` back to `RouteItem` (once: the role chosen is the current one) |
| a move is asked for | `moveAsked` to `ConfirmMove`; no recommendation, no grilling, no other target |
| the evaluation starts (no state role, or `needs-info` with a reply) | `evaluationStarts` to `MarkInTriage`, then `Evaluate`; any other item goes to `Evaluate` as it is |
| an outcome chosen without verification | `outcomeChosen` from `GiveDirection`: "The maintainer can override at any time" |
| grilling | `questionsAsked`, `answered`, no maximum (`q3`); it ends with `shaped` or `grillingStopped`, both back to `DecideOutcome` |
| the change of role is unusual | `unusual` to `ConfirmUnusual`; `notConfirmed` goes back to the choice, at `DecideOutcome` |
| an agent's output fails its check | `revise`, three calls (two for `MarkInTriage`, `ApplyOutcome` and `ApplyRole`, whose work is the effect: the second call re-reads the item), then the end `checkFailed` |
| an agent fails or runs out of time | the ends `failed`, `timedOut` |
| the maintainer stops | `leftUnchanged` before anything was written, `leftWithoutOutcome` during the evaluation |
| success | `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage` |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "it's an already-implemented `wontfix` (step 5)" and "Wait for direction" | it is recommended, and the maintainer's choice at `GiveDirection` goes straight to step 5 |
| "an unlabeled issue normally goes to `needs-triage` first" and "apply the role directly" | the quick override goes straight to its target, flagged as unusual in `ConfirmMove` (`q2`, `q4`) |
| "flag transitions that look unusual and ask" and "trust them and apply the role directly" | one confirmation carries both: the flag is in `ConfirmMove`'s message |
| "Before any grilling, check that the claim holds up" and a choice refused at `ConfirmUnusual` before verification | at `DecideOutcome`, `grill` on an unverified item goes to `VerifyClaim` first (`verifyAsked`), then the maintainer is asked again |

## Readings the source leaves open

- Unusual: any change from `needs-info` without a reply, `ready-for-agent`, `ready-for-human` or `wontfix` to another role; and a direct move of an unlabeled item to anything but `needs-triage`. Keeping the same role is usual.
- An enhancement is verified by confirming in the code that what it asks for is missing.
- The maintainer answers the grilling; questions for the reporter go through `needs-info`.
- A direct move to `ready-for-human`, `needs-info` or `wontfix` still gets its step 5 comment, since the confirmation lists "comment, close"; only the agent brief is optional.
- `ConfirmMove` needs a category when the item does not carry exactly one, and the reason for `wontfix`.
- Two category roles are not a conflict to ask about ("If state roles conflict"); the outcome's category replaces them.
- A role chosen at `ResolveConflict` reaches the tracker at `MarkInTriage`, `ApplyOutcome` or `ApplyRole`; a run that stops before leaves the conflict there.
- `wontfix` closes a PR too: "a PR is an issue with attached code".
- An item moved out of `wontfix` is not reopened: the source does not say so.
- One item per run: "Let the maintainer pick". Picking from the ready-for-agents list is optional, like from the other.

## Out of scope

| source | why |
| --- | --- |
| "name: triage", "disable-model-invocation: true", "/triage" | only the source's own runtime needs them; the request is the parameter `request` |
| what the reporter, the AFK agent and the human implementer do next | it follows the end; the reporter's reply starts a new run ("Resuming a previous session"), so it is no wait |
| "Every comment or issue posted": new issues | no step of the source posts a new issue |

## Outside resources

| resource | parameter | touched by | fake |
| --- | --- | --- | --- |
| issue tracker, its config | `trackerConfig` | read: `ListItems`, `ReadItem`; written: `MarkInTriage`, `ApplyOutcome`, `ApplyRole` | `fixtures/docs/issue-tracker.md`, `fixtures/bin/gh` |
| codebase with `GLOSSARY.md`, ADRs, `.out-of-scope/` | `repo` | read: `GatherContext`, `VerifyClaim` (in a scratch copy), `WriteComment`; written: `AskRound` (glossary, ADRs), `ApplyOutcome` (`.out-of-scope/`) | `fixtures/repos/shop` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (not supplied with the source) | `agentBriefGuide`, `outOfScopeGuide` | `WriteComment`, `GatherContext` | `fixtures/docs/` |

## Owner's answers

- `q1`: the maintainer decides after verification and again after grilling, on the triager's proposal: `DecideOutcome`.
- `q2`: one yes, the decision not reopened; the brief is asked about and the role applied either way: `ConfirmMove`.
- `q3`: no maximum of rounds; what was resolved is kept: `AskRound`, `AnswerRound`, `grilling.md`.
- `q4`: `needs-triage` is set when the evaluation starts, never by listing or by a quick override: `RouteItem`, `MarkInTriage`.
- `q5`: nobody approves the comment's text: `WriteComment` leads to `ApplyOutcome`; its check replaces the approval.

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `TellSetup`, `ClarifyRequest`, `PickItem`, `ResolveConflict`, `ConfirmMove`, `GiveDirection`, `DecideOutcome`, `AnswerRound`, `ConfirmUnusual` | `setupMissing`, `clarified`, `leftUnchanged`, `picked`, `listed`, `resolved`, `moveConfirmed`, `moveWithoutComment`, `verifyAsked`, `outcomeChosen`, `leftWithoutOutcome`, `grillAsked`, `answered`, `grillingStopped`, `confirmed`, `notConfirmed` |
| triager | `InterpretRequest`, `ListItems`, `ReadItem`, `MarkInTriage`, `GatherContext`, `Recommend`, `VerifyClaim`, `AskRound`, `WriteComment`, `ApplyOutcome`, `ApplyRole` | `listAsked`, `itemNamed`, `unclear`, `itemsListed`, `itemRead`, `itemNotFound`, `marked`, `contextGathered`, `recommended`, `verified`, `questionsAsked`, `shaped`, `written`, `nothingToAdd`, `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage` |
| reporter (out of run: `needsInfo`) | | |
| AFK agent (out of run: `readyForAgent`) | | |
| human implementer (out of run: `readyForHuman`) | | |
| (check, decision) | `CheckSetup`, `RouteItem`, `CheckTransition` | `mappingGiven`, `mappingMissing`, `rolesConflict`, `moveAsked`, `evaluationStarts`, `triageAsked`, `usual`, `unusual`, `revise`, `checkFailed` |

## Goals

- `Triage`'s outcome "the item carries one category role and one state role" (`readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage`): `ApplyOutcome`; without a comment (`readyForAgent`, `needsTriage`), `ApplyRole`.
- "with the comment its outcome asks for" (the same five; none on a direct move to `ready-for-agent` whose brief was declined, nor for `needs-triage` without progress): `WriteComment` drafts it, starting with the disclaimer; `ApplyOutcome` posts it.
- "closed when it will not be actioned" (`wontfix`): `ApplyOutcome`; a rejected enhancement's `.out-of-scope/` record: `WriteComment` drafts it, `ApplyOutcome` saves it.
- "the list was shown and nothing picked" (`listed`): `Request`, its `ListItems` and `PickItem`; the tracker is unchanged.
- "the maintainer left the item unchanged" (`leftUnchanged`): `Request` (`ClarifyRequest`), `ResolveConflict`, `ConfirmMove`; nothing was written.
- "or stopped without an outcome" (`leftWithoutOutcome`): `Evaluate` (`GiveDirection`, `DecideOutcome`); an item marked by `MarkInTriage` stays `needs-triage`, glossary and ADR edits stay.
- "told to set the label mapping up first" (`setupMissing`): `CheckSetup`, `TellSetup`.
- "When a step fails, runs out of time or fails its check" (`failed`, `timedOut`, `checkFailed`): any agent state; after `ApplyOutcome` started, the tracker may hold part of the outcome.
- `Request`'s outcome "the item to work on is read": `ReadItem`; "target says whether it is to be triaged or moved": `InterpretRequest`; "the list was shown and nothing picked": `PickItem`; "gave up the request": `ClarifyRequest`.
- `Evaluate`'s outcome "hold the outcome the maintainer chose": `GiveDirection`, `DecideOutcome`; "confirmed when the change of role is unusual": `CheckTransition`, `ConfirmUnusual`; "context.md": `GatherContext` and `Recommend` which reads it; "verification.md": `VerifyClaim`; "grilling.md": `AskRound`, `AnswerRound`; "stopped without an outcome": `GiveDirection`, `DecideOutcome`.
- Action "Query the issue tracker": triager, `ListItems`; "Read the full issue or PR": triager, `ReadItem`; "reproduce it": triager, `VerifyClaim`; "updating `GLOSSARY.md`/ADRs": triager, `AskRound`; "post", "close", "write to `.out-of-scope/`": triager, `ApplyOutcome`.
