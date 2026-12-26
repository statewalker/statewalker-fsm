# MAPPING

One process, `Triage`. One run serves one `/triage` request. The source's state roles (`needs-triage`, `needs-info`, …) live on the tracker between runs, so each role a run leaves an item in is an end of that run, and the next request reads it back.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Move issues on the project issue tracker through a small state machine of triage roles." | `Triage/Triage` | the root: one request to one end |
| "If this repo treats external pull requests as a request surface (see the issue-tracker config), triage covers them too" | `Triage/ReadItem`, `Triage/ShowAttention` | agent work, reading `trackerConfig` |
| "Resolve a bare `#42` to an issue or PR per the tracker config." | `Triage/ReadItem` | agent work |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | `Triage/DraftComment`, `Triage/HandToAgent`, `Triage/HandToHuman`, `Triage/PostNotes`, `Triage/CloseImplemented`, `Triage/CloseRejectedBug`, `Triage/CloseRejectedEnhancement`, `Triage/KeepInTriage` | agent work, checked |
| "AGENT-BRIEF.md: how to write durable agent briefs" | `Triage/DraftComment`, `Triage/HandToAgent` | agent work, guide read from `agentBriefGuide` |
| "OUT-OF-SCOPE.md: how the `.out-of-scope/` knowledge base works" | `Triage/RecordRejection` | agent work, guide read from `outOfScopeGuide` |
| "Every triaged issue should carry exactly one category role and one state role." | `Triage/ChooseOutcome`, `Triage/GiveDirection`, `Triage/PlanOverride` | a person's decision or agent work that names one of each; the apply states check it |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Triage/CheckRoles`, `Triage/ResolveConflict` | a decision, then a person's step |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Triage/CheckMapping`, `Triage/TellSetup` | a decision, then agent work |
| "State transitions: … from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`." | `Triage/ChooseOutcome`, `Triage/RouteOutcome` | a person's choice, then a decision |
| "`needs-info` returns to `needs-triage` once the reporter replies." | `Triage/CheckNotes`, `Triage/ReviewNotes` | a wait across runs: the run ends on `needs-info` and a later request reads the reply; no state waits inside a run |
| "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding" | `Triage/RouteItem`, `Triage/CheckTransition`, `Triage/ConfirmUnusual` | a decision, then a person's step |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Triage/Invocation`, `Triage/InterpretRequest`, `Triage/RouteRequest` | agent work, then a decision |
| (engine) a request or change that is unclear, serving "Interpret the request and act" | `Triage/ClarifyRequest` | a person's step |
| "\"What's ready for agents to pick up?\"" | `Triage/AnswerQuery` | agent work, changes nothing |
| "Query the issue tracker and present three buckets, oldest first" (with "include external PRs … tag each line" and "Discovery surfaces only *external* PRs") | `Triage/Attention`, `Triage/ShowAttention` | agent work, checked |
| "Show counts and a one-line summary per item. Let the maintainer pick." | `Triage/ShowAttention`, `Triage/PickItem` | agent work, then a person's step |
| "an explicitly named PR is always triaged regardless of author" | `Triage/Reading`, `Triage/ReadItem` | agent work |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `Triage/ReadItem` | agent work |
| "Parse any prior triage notes so you don't re-ask resolved questions." | `Triage/ReviewNotes` | agent work |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area." with checks "(a) redundancy" and "(b) prior rejection" | `Triage/Assessment`, `Triage/GatherContext` | agent work |
| "If found, it's an already-implemented `wontfix` (step 5)." | `Triage/Recommend`, `Triage/GiveDirection` | agent work, then a person's choice (see conflicts) |
| "Tell the maintainer your category and state recommendation with reasoning … Wait for direction." | `Triage/Recommend`, `Triage/GiveDirection` | agent work, then a person's step |
| "Before any grilling, check that the claim holds up." (bug: reproduce; PR: check out and run tests; "Report what happened") | `Triage/Verification`, `Triage/VerifyClaim` | agent work, checked |
| "If the request needs fleshing out" | `Triage/CheckGrilling` | a decision |
| "call the Skill tool twice … grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Triage/AskRound`, `Triage/AnswerRound` | agent work and a person's step, looped |
| (engine) one exit whether grilled or not, serving "Grill (if needed)" | `Triage/ReadyToSettle` | pass-through |
| (engine) the maintainer settles the final state, serving "Apply the outcome" | `Triage/Settlement`, `Triage/ChooseOutcome` | a person's step |
| (engine) one exit for every agreed outcome, serving "flag transitions that look unusual" | `Triage/Settled` | pass-through |
| "Apply the outcome:" | `Triage/Application`, `Triage/DraftComment`, `Triage/RouteOutcome` | agent work (the draft), then a decision |
| "`ready-for-agent`: post an agent brief comment" | `Triage/HandToAgent` | agent work |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Triage/HandToHuman` | agent work |
| "`needs-info`: post triage notes", the "Needs-info template", "Capture everything resolved during grilling", "Questions must be specific and actionable" | `Triage/DraftComment`, `Triage/PostNotes` | agent work |
| "**Already implemented**: … Point to where it lives; do **not** write to `.out-of-scope/`" | `Triage/CloseImplemented` | agent work |
| "**Rejected (bug)**: give a polite explanation, then close." | `Triage/CloseRejectedBug` | agent work |
| "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close" | `Triage/RecordRejection`, `Triage/ApprovePush`, `Triage/PushRejection`, `Triage/ReferToEntry`, `Triage/CloseRejectedEnhancement` | agent work, a person's approval, then code that adds the link or path to the comment |
| "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Triage/KeepInTriage` | agent work |
| "If the maintainer says \"move #42 to ready-for-agent\", trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act." | `Triage/Override`, `Triage/PlanOverride`, `Triage/ConfirmOverride` | agent work, then a person's step |
| "Skip grilling." | `Triage/RouteItem` (the override path never reaches `Triage/AskRound`) | a decision |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Triage/PlanOverride`, `Triage/ConfirmOverride` | asked with the confirmation |
| "If prior triage notes exist on the issue or PR, read them … present an updated picture before continuing. Don't re-ask resolved questions." | `Triage/CheckNotes`, `Triage/ReviewNotes` | a decision, then agent work |
| "`ready-for-agent` means a brief is attached …; `ready-for-human` means it's ready for a human to merge." | `Triage/ReadyForAgent`, `Triage/ReadyForHuman` | ends |

## Left out or moved

| sentence | where and why |
| --- | --- |
| frontmatter `disable-model-invocation: true` | out of scope: how the skill is launched, not a step of the triage |
| the work an AFK agent or a human does after the hand-over | out of scope: triage ends once the role and comment are applied; nobody is assigned or tracked (assumption) |
| "`needs-info`: waiting on reporter" (the wait itself) | moved between runs: no timer, no automatic close; the reply shows in the attention list of a later run |
| "an unlabeled issue normally goes to `needs-triage` first" | no interim label is applied: a full triage counts as passing through `needs-triage` (assumption) |
| "`bug`: something is broken", "`enhancement`: new feature or improvement" and the five state definitions | data, not stages: the values `category` and `targetState` can take |
| "Run `/setup-matt-pocock-skills`" | the run only names the command; it does not call the skill |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| label mapping missing | `TellSetup`, `setupNeeded` |
| request unclear | `ClarifyRequest`, back to `InterpretRequest` (loop, unbounded: the maintainer may decline, giving `stopped`) |
| needs-info until the reporter replies | loop across runs, unbounded: end `waitingOnReporter`, later `ReviewNotes` |
| questions remain | `AnswerRound` back to `AskRound` (loop, unbounded: `grillingEnded` or `declined` leaves it) |
| attention list empty, or nothing picked | `listed` |
| maintainer declines at `ClarifyRequest`, `ResolveConflict`, `GiveDirection`, `AnswerRound`, `ChooseOutcome`, `ConfirmUnusual` or `ConfirmOverride` | `stopped`, tracker unchanged |
| maintainer declines the push | `CloseRejectedEnhancement`: the comment gives the reason and names the file path, then closes |
| an agent's output fails its check | `revise` back to the same state; `checkFailed` on the third |
| an agent's work fails or runs out of time | `failed`, `timedOut` ends |
| end `handedToAgent` | on every route in, the only state role is `ready-for-agent` |
| end `handedToHuman` | on every route in, the only state role is `ready-for-human` |
| end `waitingOnReporter` | the only state role is `needs-info` and the triage notes are posted |
| end `closedWontfix` | the item is closed and the only state role is `wontfix` |
| end `leftInTriage` | the only state role is `needs-triage` |
| end `listed` | what was asked for was shown, tracker unchanged |
| end `setupNeeded` | the user was told to run `/setup-matt-pocock-skills` |
| end `stopped` | the maintainer declined, tracker unchanged |

Each "done when" is checked at the state that produces it: the state's own outcome is checked before its event, with up to two revisions.

## Conflicts

| sentences | order chosen |
| --- | --- |
| "If found, it's an already-implemented `wontfix` (step 5)" against "Wait for direction" | recommend `wontfix` and wait; agreement is the final confirmation (`closeImplemented`), no verification or grilling |
| "trust them and apply the role directly" against "ask before proceeding" and "Confirm what you're about to do" | one confirmation at `ConfirmOverride`, which also carries the unusual-transition flag |
| "`ready-for-agent`: post an agent brief comment" against "ask whether they want to write an agent brief" | a full triage always posts the brief; an override without grilling asks |

## Outside resources

| resource | fake |
| --- | --- |
| issue tracker (GitHub reached with `gh` by default) | `fixtures/bin/gh` over `fixtures/.server/world.json`; scripted runs use `scripted/tracker.json` |
| issue-tracker config | the `trackerConfig` and `labelMapping` parameters of each path, and `fixtures/repo/docs/agents/issue-tracker.md` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `fixtures/docs/AGENT-BRIEF.md`, `fixtures/docs/OUT-OF-SCOPE.md` |
| `.out-of-scope/`, codebase, glossary, ADRs, git origin | `fixtures/repo`, turned into a git repository with a bare origin and PR refs by `fixtures/setup.sh` |
| grilling and domain-modeling skills | `fixtures/repo/.claude/skills/` |
| setup-matt-pocock-skills | none needed: the run only names it |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `ClarifyRequest`, `PickItem`, `ResolveConflict`, `GiveDirection`, `AnswerRound`, `ChooseOutcome`, `ConfirmUnusual`, `ConfirmOverride`, `ApprovePush` | `clarified`, `declined`, `picked`, `resolved`, `continued`, `closeImplemented`, `overridden`, `answered` (`AnswerRound`), `grillingEnded`, `chosen`, `confirmed`, `approved` |
| triage agent | `TellSetup`, `InterpretRequest`, `AnswerQuery`, `ShowAttention`, `ReadItem`, `ReviewNotes`, `GatherContext`, `Recommend`, `VerifyClaim`, `AskRound`, `PlanOverride`, `DraftComment`, `HandToAgent`, `HandToHuman`, `PostNotes`, `CloseImplemented`, `CloseRejectedBug`, `RecordRejection`, `PushRejection`, `CloseRejectedEnhancement`, `KeepInTriage` | `told`, `interpreted`, `answered` (`AnswerQuery`), `itemsListed`, `nothingListed`, `itemRead`, `reviewed`, `gathered`, `recommended`, `verified`, `questionsAsked`, `inShape`, `planned`, `drafted`, `handedOver`, `notesPosted`, `closed`, `recorded`, `pushed`, `kept` |
| reporter (out of run) | | |
| AFK agent (out of run) | | |
| human implementer / merger (out of run) | | |
| (check, decision, clock) | `CheckMapping`, `RouteRequest`, `CheckRoles`, `RouteItem`, `CheckNotes`, `CheckGrilling`, `CheckTransition`, `RouteOutcome` | `mappingMissing`, `mappingPresent`, `attentionAsked`, `queryAsked`, `itemNamed`, `unclear`, `conflicting`, `consistent`, `overrideAsked`, `triageAsked`, `notesFound`, `noNotes`, `grillingNeeded`, `grillingNotNeeded`, `usual`, `unusual`, `forAgent`, `forHuman`, `needsInfo`, `alreadyImplemented`, `bugRejected`, `enhancementRejected`, `needsTriage`, `revise`, `checkFailed`, `failed` |
| (handler, join) | `ReadyToSettle`, `Settled`, `ReferToEntry`, `ReadyForAgent`, `ReadyForHuman`, `NeedsInfo`, `Wontfix`, `NeedsTriage`, `SetupNeeded`, `Listed`, `Stopped` | `readyToSettle`, `settled`, `referred`, `handedToAgent`, `handedToHuman`, `waitingOnReporter`, `closedWontfix`, `leftInTriage`, `setupNeeded`, `listed`, `stopped` |

## Goals

- `Triage`, "the item is left in one state role": `ready-for-agent` by `HandToAgent` (`handedToAgent`); `ready-for-human` by `HandToHuman` (`handedToHuman`); `needs-info` with notes posted by `PostNotes` (`waitingOnReporter`); `needs-triage` by `KeepInTriage` (`leftInTriage`); `wontfix` and closed by `CloseImplemented`, `CloseRejectedBug`, `CloseRejectedEnhancement` (`closedWontfix`).
- `Triage`, "the list or answer asked for was shown": `ShowAttention`, `PickItem`, `AnswerQuery` (`listed`).
- `Triage`, "the user was told to set up the label mapping": `TellSetup` (`setupNeeded`).
- `Triage`, "the maintainer declined to go on": the form states of the maintainer (`stopped`).
- `Triage`, "an agent's work failed, ran out of time or kept failing its check": any agent state (`failed`, `timedOut`, `checkFailed`).
- `Invocation`'s outcome: `InterpretRequest` and `RouteRequest` (the intent), `TellSetup` (setup), `ClarifyRequest` (declined).
- `Attention`'s outcome: `PickItem` (the picked item), `ShowAttention` (an empty list).
- `Reading`'s outcome: `ReadItem`, `CheckRoles`, `ResolveConflict`, `RouteItem`.
- `Assessment`'s outcome: `GiveDirection`, after `CheckNotes`, `ReviewNotes`, `GatherContext`, `Recommend`.
- `Verification`'s outcome: `VerifyClaim` (the result), `CheckGrilling`, `AskRound`, `AnswerRound`, `ReadyToSettle`.
- `Settlement`'s outcome: `ChooseOutcome`, `CheckTransition`, `ConfirmUnusual`, `Settled`.
- `Override`'s outcome: `PlanOverride`, `ConfirmOverride`.
- `Application`'s outcome: `DraftComment`, `RouteOutcome` and the apply states.
