# MAPPING

One process, `Triage`: one run handles one request of the maintainer. An item keeps its state between runs in its tracker labels. Composites: `ShowList`, `Evaluate` (with `Grill` inside), `Override`, `PrepareOutcome`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Triage/CheckSetup`; without it `Triage/SetupMissing` | agent work, checked; an end |
| "describes what they want in natural language. Interpret the request and act" | `Triage/InterpretRequest` | agent work, checked |
| (engine) the route of "Interpret the request and act" | `Triage/RouteRequest` | a decision from data |
| (engine) a request that fits no example of "Interpret the request and act" (answer Q11) | `Triage/ClarifyRequest` | a person's choice, re-asked until it names what the action needs |
| "Query the issue tracker" | `ShowList/QueryTracker` | agent work, checked |
| "What's ready for agents to pick up?" | `ShowList/QueryTracker`, `ShowList/PresentList` (route `roleList`) | agent work, checked, read-only |
| "include external PRs in these buckets and tag each line `[PR]` or `[issue]`" | `ShowList/QueryTracker`, `ShowList/PresentList` | agent work, checked |
| "present three buckets, oldest first"; "Show counts and a one-line summary per item" | `ShowList/PresentList` | agent work, checked |
| "Let the maintainer pick" | `ShowList/PickItem` | a person's choice, re-asked while the number is not on the list |
| (engine) one exit for a list that is the whole result, of "present three buckets" | `ShowList/Listed` | pass-through |
| "Resolve a bare `#42` to an issue or PR per the tracker config"; "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" | `Triage/FetchItem` | agent work, checked |
| "If state roles conflict" | `Triage/CheckRoles` | a decision from data |
| "flag it and ask the maintainer before doing anything else" | `Triage/SettleConflict` | a person's choice |
| "If prior triage notes exist on the issue or PR" | `Evaluate/CheckPriorNotes` | a decision from data |
| "read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing" | `Evaluate/ReviewPriorNotes` | agent work, checked |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area"; "**redundancy**"; "**prior rejection**" | `Evaluate/GatherContext` | agent work, checked |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Evaluate/Recommend` | agent work, checked |
| "Wait for direction" | `Evaluate/GiveDirection` | a person's choice with text, no deadline |
| "Before any grilling, check that the claim holds up"; "Report what happened" | `Evaluate/VerifyClaim` | agent work, checked |
| "confirmed (with code path), failed, or insufficient detail"; "If the request needs fleshing out" | `Evaluate/CheckVerification` | a decision from data |
| (engine) the maintainer decides after a claim that is "failed, or insufficient detail" (answer Q3) | `Evaluate/RedirectAfterVerification` | a person's choice with text |
| "call the Skill tool twice, for "grilling" and "domain-modeling"" | `Grill/AskRound` | agent work, checked, repeated per round |
| "a round of questions at a time" | `Grill/AnswerRound` | a person's step, re-asked until there is one answer per question |
| "sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `Grill/RecordRound` | agent work, checked, repeated per round |
| (engine) one exit for every direction, before "Apply the outcome" | `Evaluate/Directed` | pass-through |
| "If the maintainer says "move #42 to ready-for-agent", trust them" | `Override/AssessOverride` | agent work, checked |
| (engine) whether there is anything to ask, for "ask before proceeding" and "ask whether they want to write an agent brief" | `Override/CheckOverrideQuestions` | a decision from data |
| "flag transitions that look unusual and ask before proceeding"; "ask whether they want to write an agent brief" | `Override/AnswerOverrideQuestions` | a person's step, re-asked until every open question has its answer |
| "Confirm what you're about to do (role changes, comment, close), then act" | `Override/AnnounceChanges` | code: states the changes, waits for nobody |
| "Apply the outcome" | `PrepareOutcome/ChooseOutcome` | a decision from data |
| "`ready-for-agent`: post an agent brief comment" | `PrepareOutcome/WriteAgentBrief` (draft), `Triage/ApplyOutcome` (post) | agent work, checked |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `PrepareOutcome/WriteHumanBrief`, `Triage/ApplyOutcome` | agent work, checked |
| "`needs-info`: post triage notes (template below)" | `PrepareOutcome/WriteTriageNotes`, `Triage/ApplyOutcome` | agent work, checked |
| "with the comment depending on *why*" | `PrepareOutcome/ChooseWontfixReason` | a decision from data |
| "**Already implemented**"; "Point to where it lives" | `PrepareOutcome/PointToImplementation` | agent work, checked |
| "**Rejected (bug)**: give a polite explanation, then close" | `PrepareOutcome/ExplainRejection`, `Triage/ApplyOutcome` | agent work, checked |
| "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close" | `PrepareOutcome/RecordRejection`, `Triage/ApplyOutcome` | agent work, checked |
| "Optional comment if there's partial progress" | `PrepareOutcome/CheckProgress`, `PrepareOutcome/WriteProgress` | a decision from data; agent work, checked |
| (engine) one exit for every draft, before the one step that writes to the tracker | `PrepareOutcome/OutcomePrepared` | pass-through |
| "apply the role"; "close the issue"; "then act" | `Triage/ApplyOutcome` | agent work, checked: the only state that writes to the tracker |
| "fully specified, ready for an AFK agent" | `Triage/ReadyForAgent` | an end, handed to the AFK agent |
| "needs human implementation"; "ready for a human to merge" | `Triage/ReadyForHuman` | an end, handed to a person |
| "waiting on reporter for more information" | `Triage/NeedsInfo` | an end; the reporter replies between runs |
| "will not be actioned" | `Triage/Wontfix` | an end |
| "maintainer needs to evaluate" | `Triage/NeedsTriage` | an end; a later run goes on |
| (engine) the maintainer declines a form, where the source says only "Wait for direction" | `Triage/Stopped` | an end |

## Moved, merged or left out

| source | where, and why |
| --- | --- |
| "an unlabeled issue normally goes to `needs-triage` first" | no write when triage starts (answer Q8): `GiveDirection` may direct `needs-triage`. On an override it is the only normal move from unlabeled, others are flagged by `AssessOverride` |
| "`needs-info` returns to `needs-triage` once the reporter replies" | between runs: `NeedsInfo` ends the run. The reply shows in the third bucket of `QueryTracker`, and `ReviewPriorNotes` reads it. The label itself changes only when the maintainer directs a state |
| The model's resting states of the item (Unlabeled, NeedsTriage, NeedsInfo) and the event "replied" | not waited on inside a run: the labels hold them. `FetchItem` reads the present one into `currentState`; `NeedsTriage` and `NeedsInfo` are ends |
| "for a PR, the same states read against the attached code" and other "for a PR" deltas | not a second process: the item's kind in `item.json` steers `FetchItem`, `VerifyClaim`, `WriteHumanBrief` and `ApplyOutcome` |
| "Discovery surfaces only *external* PRs" | checked in `QueryTracker`; `FetchItem` ignores the author, for "an explicitly named PR is always triaged regardless of author"; path `direction-decline` names a collaborator's PR, #49 |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | the check of each `Write…` state, `PointToImplementation`, `ExplainRejection` and `RecordRejection`, then again on the comment read back in `ApplyOutcome` |
| "Don't re-ask resolved questions" | the checks of `ReviewPriorNotes`, `AskRound` and `WriteTriageNotes` |
| "do **not** write to `.out-of-scope/`" | `PointToImplementation`: its check refuses a comment pointing into that folder; the prompt forbids the write, no check compares the folder |
| "or issue posted" | out of scope: no described flow creates an issue (answer Q-post-issue) |
| "`/setup-matt-pocock-skills`" | out of scope: the maintainer runs it; `CheckSetup` only names it |
| what the AFK agent, the implementer or the merger does next | out of scope: the source ends triage at the role |
| committing or pushing `GLOSSARY.md`, ADRs and `.out-of-scope/` | out of scope: files stay uncommitted, and `status` lists them (answer Q-repo-writes) |
| frontmatter ("disable-model-invocation: true") | out of scope: settings of the source's own runtime |

## Done when, and the state that checks it

| done when | checked in |
| --- | --- |
| "Every triaged issue should carry exactly one category role and one state role" | `ApplyOutcome`: one state role, and the directed category; the category is left as it was only when the maintainer refused the proposed one on an override; path `override-no-category` |
| "oldest first", the three buckets, the counts and tags | `QueryTracker` on `list.json`, `PresentList` on `list.md`; path `pick-decline`, its `files` `list.md` |
| "report where you looked" | `GatherContext` (each place with the concept searched), `Recommend` (its section "Where I looked") |
| "confirmed (with code path)" | `VerifyClaim`: a confirmed claim names its code path; `WriteAgentBrief` and `WriteHumanBrief` cite it |
| "Capture everything resolved during grilling under "established so far"" | `WriteTriageNotes`: every decision and answered question is there; path `grill-exit`, its `files` `comment.md` |
| "Questions must be specific and actionable, not "please provide more info"" | `WriteTriageNotes`: refuses the empty request for more information; how specific the others are is left to the prompt |
| a brief as AGENT-BRIEF.md says | `WriteAgentBrief`: the guide's or the standard sections, with acceptance criteria |
| "note why it can't be delegated" | `WriteHumanBrief`: a filled section saying why |
| "give a polite explanation" | `ExplainRejection`: thanks the reporter and gives a reason |
| "link to it from a comment" | `RecordRejection`: the record names the item, the comment names the record's path |
| "then close" | `ApplyOutcome`: closed for wontfix, open for every other state |

## Otherwise

| case | route |
| --- | --- |
| a setup file or label mapping is missing | `CheckSetup` `setupIncomplete` to `SetupMissing`; paths `setup-missing`, `setup-no-labels` |
| the request is unclear | `RouteRequest` `unclear` to `ClarifyRequest`: `listChosen`, `itemNamed` or `declined`; paths `clarify-list`, `clarify-item`, `clarify-decline` |
| an answer leaves something out | `unusable` back to the same form: `ClarifyRequest`, `PickItem`, `AnswerRound`, `AnswerOverrideQuestions` |
| the list is empty, or was asked by role | `PresentList` `emptyPresented` or `roleListPresented` to `Listed`; paths `empty-list`, `role-list` |
| the maintainer picks nothing | `PickItem` `declined` to `Listed`; path `pick-decline`, its `route` |
| the state roles conflict | `CheckRoles` `conflicting` to `SettleConflict`; paths `conflict-triage`, `conflict-override`, `settle-decline` |
| the behavior is already implemented | `Recommend` must say wontfix; the maintainer still directs; path `wontfix-implemented`, its `route` |
| the claim failed, or lacks detail | `CheckVerification` `unconfirmed` to `RedirectAfterVerification`; paths `needs-info`, `needs-triage-progress`, `redirect-decline` |
| the direction skips verification (wontfix, needs-triage) | `GiveDirection` `directedWithoutVerification` to `Directed`; path `needs-triage`, its `route` |
| the maintainer declines a form | `Stopped`, `status` naming the state: `ClarifyRequest`, `SettleConflict`, `GiveDirection`, `RedirectAfterVerification`, `AnswerRound`, `AnswerOverrideQuestions` |
| the maintainer refuses an unusual transition | `AnswerOverrideQuestions` `transitionRefused` to `Stopped`; path `override-refused`, its `route` |
| an agent's result misses its check | `revise` back to the same state; then `checkFailed` (see Loops) |
| the repository, tracker or item cannot be reached | `failed`; paths `missing-repository`, `missing-tracker`, `missing-item` |
| an agent state takes over 20 minutes | `timedOut`; no path takes it |

## Ends

| end | what every route in requires |
| --- | --- |
| `readyForAgent` | ready-for-agent is the only state role; an agent brief is posted, unless the maintainer refused one on an override (`agentRoleApplied`) |
| `readyForHuman` | ready-for-human is the only state role; a brief saying why it can't be delegated is posted, unless set by an override (`humanRoleApplied`) |
| `needsInfo` | needs-info is the only state role; triage notes are posted, unless set by an override (`infoRoleApplied`) |
| `wontfix` | wontfix is the only state role; the comment fitting the reason is posted, the item is closed (`closedAsWontfix`); on an override too |
| `needsTriage` | needs-triage is the only state role and the item is open; a comment only for partial progress (`triageRoleApplied`) |
| `listed` | `list.md` shows the asked list; nothing was changed on the tracker |
| `setupMissing` | `status` names `/setup-matt-pocock-skills`; nothing was changed on the tracker |
| `stopped` | `status` names the state where the maintainer declined; nothing was changed on the tracker |
| `checkFailed` | the last check's reason is in `status`; from `ApplyOutcome`, `status` also says what the tracker holds, since it may have been changed |
| `failed`, `timedOut` | the engine's ends; before `ApplyOutcome` nothing was changed on the tracker, from `ApplyOutcome` the tracker may be partly changed |

## Loops

| loop | bound |
| --- | --- |
| "a round of questions at a time": `RecordRound` `recordedUnshaped` back to `AskRound` | parameter `maxRounds`, 20 by default; then `roundsExhausted` goes on with the last direction given. The answer Q1 says "No fixed cap": the bound is the model's own safety limit. Path `grill-twice`, its `visits`; path `grill-bound`, its `visits` and `params` |
| "`needs-info` returns to `needs-triage` once the reporter replies": `NeedsInfo`, a later run, `ReviewPriorNotes` | none in the chart: one run is one turn. The model notes a bound of 20; the answer Q2 says no limit, and no state counts the turns. Paths `reply-twice`, `reply-bound`, `reply-exit` |
| `revise` of an agent state | `checkFailed` at the third failure |
| `revise` of `ApplyOutcome` | `checkFailed` at the second: the visit back only corrects the record; path `apply-bounced`, its `visits` |
| `unusable` of a form | unbounded: the maintainer may decline |

## Outside resources

| resource | states | fake |
| --- | --- | --- |
| issue tracker: GitHub Issues and PRs, by the `gh` CLI | `QueryTracker`, `FetchItem`, `ApplyOutcome` (the only writer) | `fixtures/bin/gh` over `fixtures/.server/`: state, call log, a label automation on #61 |
| issue-tracker config and label mapping | `CheckSetup` | `docs/agents/` in `fixtures/repos/`: `main` (PRs in scope, other label strings), `plain` (PRs out of scope), `moved` (tracker gone), `no-labels`, `no-setup` |
| codebase, a git repository | `GatherContext`, `VerifyClaim` (in a throwaway worktree) and the drafting states | `fixtures/repos/main`; `fixtures/setup.sh` builds the repository and an origin holding the PR heads |
| `GLOSSARY.md` and ADRs | read by `GatherContext`, `AskRound`; written by `RecordRound` | in `fixtures/repos/main`; `plain` has neither |
| `.out-of-scope/` | read by `GatherContext`, written by `RecordRejection` | `print-themes.md` in `fixtures/repos/main`; `plain` has no such folder |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `WriteAgentBrief`, `WriteHumanBrief`, `RecordRejection` | `fixtures/docs/` |
| Skill tool: grilling, domain-modeling | `AskRound`, `RecordRound` | two stub skills in `fixtures/repos/main/.claude/skills/` |
| `/setup-matt-pocock-skills` | none: only named | none needed |

A scripted run plays the agent from `processes/Triage/scripted/`, which reads a copy of these fakes and never calls the fake `gh`.

## Conflicts

| sentences | order chosen |
| --- | --- |
| "trust them and apply the role directly" and "flag transitions that look unusual and ask before proceeding" | the unusual transition is asked first (`AnswerOverrideQuestions`); any other is applied on trust; paths `override-unusual`, `override-human` |
| "apply the role directly" and "Confirm what you're about to do" | `AnnounceChanges` states the changes, then `ApplyOutcome` acts without waiting |
| "it's an already-implemented `wontfix` (step 5)" and "Wait for direction" | `Recommend`, then `GiveDirection`, and only then the wontfix |
| "`ready-for-agent`: post an agent brief comment" and "ask whether they want to write an agent brief" | the override asks (`briefAnnounced`, or `roleChangeAnnounced` without one); the normal flow always writes one; paths `override-brief`, `override-no-brief`, `agent-brief` |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `ClarifyRequest`, `PickItem`, `SettleConflict`, `GiveDirection`, `RedirectAfterVerification`, `AnswerRound`, `AnswerOverrideQuestions`, `NeedsTriage`, `SetupMissing` | `listChosen`, `itemNamed`, `unusable`, `declined`, `picked`, `settledForTriage`, `settledForOverride`, `directedWithVerification`, `directedWithoutVerification`, `directedWithGrilling`, `directedWithoutGrilling`, `answered`, `transitionRefused` |
| triage agent | `CheckSetup`, `InterpretRequest`, `QueryTracker`, `PresentList`, `FetchItem`, `ReviewPriorNotes`, `GatherContext`, `Recommend`, `VerifyClaim`, `AskRound`, `RecordRound`, `AssessOverride`, `WriteAgentBrief`, `WriteHumanBrief`, `WriteTriageNotes`, `PointToImplementation`, `ExplainRejection`, `RecordRejection`, `WriteProgress`, `ApplyOutcome` | `interpreted`, `pictureUpdated`, `gathered`, `recommended`, `reported`, `asked`, `assessed`, `written`, `failed` (engine) |
| reporter (out of run) | `NeedsInfo` | nothing in a run: the reply is read by the next one |
| AFK agent (out of run) | `ReadyForAgent` | nothing in a run |
| human implementer / merger (out of run) | `ReadyForHuman` | nothing in a run |
| (check, decision, clock) | `CheckSetup`, `InterpretRequest`, `RouteRequest`, `QueryTracker`, `PresentList`, `Listed`, `FetchItem`, `CheckRoles`, `CheckPriorNotes`, `ReviewPriorNotes`, `GatherContext`, `Recommend`, `VerifyClaim`, `CheckVerification`, `AskRound`, `RecordRound`, `Directed`, `AssessOverride`, `CheckOverrideQuestions`, `ChooseOutcome`, `WriteAgentBrief`, `WriteHumanBrief`, `WriteTriageNotes`, `ChooseWontfixReason`, `PointToImplementation`, `ExplainRejection`, `RecordRejection`, `CheckProgress`, `WriteProgress`, `OutcomePrepared`, `ApplyOutcome`, `ReadyForAgent`, `ReadyForHuman`, `NeedsInfo`, `Wontfix`, `NeedsTriage`, `SetupMissing`, `Stopped` | `revise`, `checkFailed`, `timedOut`, `setupComplete`, `setupIncomplete`, `listRequested`, `itemRequested`, `unclear`, `queried`, `attentionPresented`, `roleListPresented`, `emptyPresented`, `listed`, `fetched`, `conflicting`, `clearForTriage`, `clearForOverride`, `notesFound`, `noNotes`, `unconfirmed`, `confirmedUnshaped`, `confirmedInShape`, `recordedUnshaped`, `recordedInShape`, `roundsExhausted`, `outcomeDirected`, `questionsOpen`, `noQuestions`, `agentDirected`, `humanDirected`, `infoDirected`, `wontfixDirected`, `triageDirected`, `alreadyImplemented`, `bugRejected`, `enhancementRejected`, `recorded`, `progressFound`, `noProgress`, `prepared`, `agentRoleApplied`, `humanRoleApplied`, `infoRoleApplied`, `closedAsWontfix`, `triageRoleApplied`, `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage`, `setupMissing`, `stopped` |
| (handler) | `AnnounceChanges` | `closeAnnounced`, `briefAnnounced`, `roleChangeAnnounced` |

## Goals

- `Triage`, "the item carries exactly the state role the maintainer directed": `ApplyOutcome`, on `readyForAgent` (`ReadyForAgent`), `readyForHuman` (`ReadyForHuman`), `needsInfo` (`NeedsInfo`), `needsTriage` (`NeedsTriage`) and `wontfix` (`Wontfix`, closed).
- `Triage`, "one category role unless the maintainer refused it on an override": `GiveDirection` or `AssessOverride` with `AnswerOverrideQuestions`, applied by `ApplyOutcome`.
- `Triage`, "every comment posted starting with the AI disclaimer": `PrepareOutcome` drafts it, `ApplyOutcome` posts it and reads it back.
- `Triage`, "list.md shows the asked list": `ShowList`, on `listed`.
- `Triage`, "status says that the setup is missing": `CheckSetup`, on `setupMissing`; "or where the maintainer stopped": the declined form, on `stopped`; "with nothing changed on the tracker": no state before `ApplyOutcome` writes there.
- `Triage`, "a check or the work failed": on `checkFailed` (an agent's result missed its check for the last time), `failed` (the work could not be done) and `timedOut` (over 20 minutes in an agent state).
- `ShowList`, "every bucket with its count and one summary line per item, oldest first": `QueryTracker` and `PresentList`; "triageRequest names the item the maintainer picked": `PickItem` (`picked`); "or the request ends with the list": `Listed` (`listed`).
- `Evaluate`, "direction holds one category role and one state role, with the reason": `GiveDirection`, `RedirectAfterVerification` or `Grill`, out by `Directed`; "recommendation.md was shown before it": `Recommend`; "verification.json holds the claim's result": `VerifyClaim`; "rounds.json the decisions": `Grill`; "or the maintainer declined": `declined`.
- `Grill`, "every round with its questions, answers and decisions": `AskRound`, `AnswerRound`, `RecordRound`; "in shape or is round maxRounds": `recordedInShape` or `roundsExhausted`; "direction holds the state role to apply": `AnswerRound`, else the direction given before the grilling.
- `Override`, "announcement.md names the item, the roles, the comment, the close": `AnnounceChanges`; "no question in override.json is unanswered": `AssessOverride`, `CheckOverrideQuestions`, `AnswerOverrideQuestions`; "or the maintainer stopped the override": `transitionRefused`, `declined`.
- `PrepareOutcome`, "comment.md starts with the AI disclaimer and fits direction.state": `WriteAgentBrief`, `WriteHumanBrief`, `WriteTriageNotes`, `PointToImplementation`, `ExplainRejection`, `RecordRejection` or `WriteProgress`; "needs-triage without partial progress has no comment": `CheckProgress` (`noProgress`); out by `OutcomePrepared`.
