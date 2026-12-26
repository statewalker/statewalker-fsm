# MAPPING: triage

Source: the `triage` agent skill. One process, `Triage`: one run handles one request. "(engine)" marks a row the source does not name; q1 to q7 are the owner's answers.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CheckConfig`, `TellSetup` | a decision on `trackerConfig.labels`, a person told |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act" | `InterpretRequest` | agent work; the text is the start parameter `request` |
| (engine) serves "Interpret the request": an unclear request, or an item the tracker does not have | `ClarifyRequest` | a person's step |
| "Query the issue tracker and present three buckets, oldest first" | `ListAttention` | agent work, read only; the order is checked |
| "Show counts and a one-line summary per item. Let the maintainer pick" | `PickItem` | a person's step; the form composes the buckets, counts and tags; `ShowNothing` shows them empty |
| "What's ready for agents to pick up?" | `ListReady`, `ShowReady` | agent work, a person told |
| "Resolve a bare `#42` to an issue or PR per the tracker config"; "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)"; "Parse any prior triage notes"; "check whether the reporter has answered any outstanding questions" | `ReadItem` | agent work, one checklist |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `ReadItem` (`rolesConflict`), `ResolveConflict` | a check, a person's step, on both routes |
| (engine) "Quick state override" against "Triage a specific issue or PR" | `RouteItem` | a decision on `intent`; it also computes the override's flag |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area. Run two checks": "redundancy", "prior rejection" | `Evaluate/ExploreCodebase` | agent work |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary"; "present an updated picture before continuing" | `Evaluate/Recommend` | agent work |
| "Wait for direction" | `Evaluate/GiveDirection` | a person's choice |
| "Before any grilling, check that the claim holds up" | `Evaluate/VerifyClaim` | agent work |
| "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `Evaluate/Grill`, `AnswerRound` | agent work, a person's step, a loop |
| "Apply the outcome": the choice before it (q2) | `Evaluate/ChooseOutcome` | a person's step |
| "flag transitions that look unusual and ask before proceeding" (q6) | `Evaluate/CheckTransition`, `ConfirmUnusual`; the flag on `ConfirmOverride` | a decision, a person's approval |
| "trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act. Skip grilling"; "ask whether they want to write an agent brief" | `ConfirmOverride` | a person's step, one form, one yes (q5) |
| (engine) serves the list under "Apply the outcome:" | `Apply/RouteOutcome` | a decision; it gathers the reports into `findings.md` for the writers |
| "`ready-for-agent`: post an agent brief comment" | `Apply/WriteAgentBrief`, `ApplyOutcome` | agent work: written and checked, then posted |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Apply/WriteHumanBrief`, `ApplyOutcome` | the same |
| "`needs-info`: post triage notes (template below)" | `Apply/WriteTriageNotes`, `ApplyOutcome` | the same |
| "For `wontfix`, close the issue, with the comment depending on *why*" | `Apply/WriteClosingComment`, `ApplyOutcome` | the same, then closed |
| "`needs-triage`: apply the role. Optional comment if there's partial progress" | `Apply/WriteProgressNote`, `ApplyOutcome` | the same, the comment optional |
| "Every triaged issue should carry exactly one category role and one state role" | `Apply/ApplyOutcome` | agent work, the only state changing the tracker; its record is checked |
| (engine) the end is the state the item is left in | `Apply/Finish` | a decision |

## Sentences moved, narrowed or left out

| source | where, and why |
| --- | --- |
| "a PR is an issue with attached code" | one chart for both; `item.kind` carries the difference to each prompt, and `ReadItem`'s check asks a PR's diff |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | the root's constant `disclaimer`, tested by the rule of each state writing `comment.md`, before `ApplyOutcome` posts it unchanged. No state opens a new issue: the source orders none |
| "an unlabeled issue normally goes to `needs-triage` first" | q6: on the triage route the evaluation is that stage, so no flag; an override of an unlabeled item to another state is flagged by `RouteItem` |
| "`needs-info` returns to `needs-triage` once the reporter replies" | across runs (q1): the reply puts the item in the third bucket, and a new run reads the prior notes |
| "The maintainer can override at any time" | every form of `Evaluate` lets the maintainer settle the outcome, or stop the grilling and settle it; `overrideAsked` is a request of its own |
| "If found, it's an already-implemented `wontfix` (step 5)" against "Wait for direction" | step 2 names the case ("including whether it's already implemented"), so `Recommend` must recommend it and the maintainer directs; `outcomeDirected` then skips verification and grilling |
| "Discovery surfaces only *external* PRs"; "tag each line `[PR]` or `[issue]`" | the prompt of `ListAttention`; the form of `PickItem` |
| "an explicitly named PR is always triaged regardless of author" | the prompt of `ReadItem` |
| "do **not** write to `.out-of-scope/`" (already implemented); "give a polite explanation, then close" (a bug) | the rules of `WriteClosingComment` and `ApplyOutcome` refuse an entry in both cases |
| "write to `.out-of-scope/`, link to it from a comment, then close" | the text is drafted in `outOfScopeEntry`; `ApplyOutcome` writes the entry, posts, closes, in that order |
| "Don't re-ask resolved questions" | the prompts of `Recommend`, `Grill` and `WriteTriageNotes`; the notes are parsed into `item.md` |
| "A confirmed verification makes a much stronger agent brief" | `verification.md` reaches the brief writers in `findings.md` |
| "call the Skill tool twice, for "grilling" and "domain-modeling"" | the prompt of `Grill` names both skills and says how to work without them |
| the front matter, "disable-model-invocation: true" | out of scope: settings of the skill loader |
| running `/setup-matt-pocock-skills` | out of scope: the maintainer is only told to |
| what the reporter, the AFK agent or a human does next | out of scope: after the end |

## Required contents

| list | carried to its writer by |
| --- | --- |
| the seven canonical roles | the root's constants `states` and `categories`; label strings in `trackerConfig.labels` |
| the three buckets, counts, one-line summaries | `attention` (its schema and order rule); the counts by the form of `PickItem` |
| the recommendation: category, state, reasoning, codebase summary, whether already implemented, prior rejections, updated picture | the headings asked by the prompt of `Recommend` and tested by its rule |
| the verification report: "confirmed (with code path), failed, or insufficient detail" | the events of `VerifyClaim`; `codePath` tested for `confirmed` |
| the needs-info template | the prompt of `WriteTriageNotes`, its fixed lines tested by its rule |
| "Capture everything resolved during grilling under "established so far"" | `grilling.md`, "Established so far", through `findings.md`, an input of `WriteTriageNotes` |
| "why it can't be delegated (judgment calls, external access, design decisions, manual testing)" | `outcome.reason`, required for ready-for-human: typed on the form, or the recommendation's own when its state is kept |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no label mapping | `CheckConfig` `mappingMissing`, `TellSetup`, end `setupNeeded` |
| the request is unclear, or names no known item | `ClarifyRequest`, back to `InterpretRequest`; unbounded, the maintainer ends it by declining |
| nothing needs attention | `ListAttention` `nothingWaiting`, `ShowNothing`, end `listed` |
| the maintainer picks none of the list | end `listed` |
| an item picked that is not on the list | asked again by `PickItem` |
| the claim fails, or lacks detail (q3) | `ChooseOutcome`, skipping `Grill`; the updated recommendation is the default, nothing is set automatically |
| "Grill (if needed)" | `Grill` returns `shaped` at once when nothing needs asking |
| rounds of questions (q4) | `Grill`, `AnswerRound`, unbounded; a decline (`grillingStopped`) keeps `grilling.md` |
| an unusual change is not confirmed | `ConfirmUnusual` `flagDeclined`, back to `ChooseOutcome` |
| the override's brief is refused, or the question left empty (q5) | `RouteOutcome` `agentReadyNoBrief`, straight to `ApplyOutcome` |
| the maintainer declines a form, no other route named | end `stopped`: nothing posted, labelled or closed; documents updated while grilling stay |
| an agent's output fails its check | `revise`, three calls in all, then the engine end `checkFailed`; `ApplyOutcome` has one re-read that never acts twice, and `applied` then says what the tracker holds |
| an agent cannot work (the tracker or repository is missing) | the engine end `failed` |

Unusual changes (q6): leaving needs-info without a reply; leaving ready-for-agent, ready-for-human or wontfix; on an override also leaving unlabeled for anything but needs-triage. Keeping the same state is usual. The setters of the state judged: `GiveDirection` and `ChooseOutcome`, both followed by `CheckTransition`; `InterpretRequest`'s `targetState`, followed by `RouteItem`.

## Outside

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `tracker`, reached as `trackerConfig.access` says | `fixtures/tracker/`, a folder of Markdown items |
| the tracker config and label mapping | `trackerConfig` | `processes/cases.json`, `_params` |
| the codebase, `GLOSSARY.md`, ADRs, `.out-of-scope/` | `repo` | `fixtures/repo/`, a git repository made by `setup.sh` |
| AGENT-BRIEF.md | `agentBriefGuide` | `fixtures/docs/AGENT-BRIEF.md`: not supplied with the source, so a short fake |
| OUT-OF-SCOPE.md | `outOfScopeGuide` | `fixtures/docs/OUT-OF-SCOPE.md`: the same |

## Readings and departures

- The lists are no composites: their two states share one cell only.
- **Comments are drafted, checked, then posted.** The model's `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseWontfix`, `KeepInTriage` and `ApplyRoleOnly` are each a writer and the shared `ApplyOutcome`, so a comment sent back by a check is never posted twice.
- An override of an item needs a category, and for some states a reason or questions: asked on the one confirming form, never argued.
- "close the issue" closes a PR too.
- A category conflict is settled by the outcome forms, which set exactly one.
- `closed` is not required to be false outside wontfix: whether moving a closed item to another state reopens it, the source does not say; the item is left as it is.
- What no table can check: that every resolved point reached "established so far", that questions are "specific and actionable" beyond the forbidden phrase, that PRs listed are external. The prompts ask them.
- The maintainer's direction reaches the comment writers as `outcome.note`, the recommendation in `findings.md`.

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `TellSetup`, `ClarifyRequest`, `PickItem`, `ShowNothing`, `ShowReady`, `ResolveConflict`, `GiveDirection`, `AnswerRound`, `ChooseOutcome`, `ConfirmUnusual`, `ConfirmOverride` | `setupNeeded`, `clarified`, `stopped`, `picked`, `listed` (`PickItem`), `listed` (`ShowNothing`), `listed` (`ShowReady`), `resolved`, `verifyDirected`, `outcomeDirected`, `answered`, `grillingStopped`, `outcomeChosen`, `outcomeSettled` (`ConfirmUnusual`), `flagDeclined`, `overrideConfirmed` |
| triage agent | `InterpretRequest`, `ListAttention`, `ListReady`, `ReadItem`, `ExploreCodebase`, `Recommend`, `VerifyClaim`, `Grill`, `WriteAgentBrief`, `WriteHumanBrief`, `WriteTriageNotes`, `WriteClosingComment`, `WriteProgressNote`, `ApplyOutcome` | `attentionAsked`, `readyListAsked`, `itemNamed`, `overrideAsked`, `unclear`, `itemsWaiting`, `nothingWaiting`, `readyFound`, `itemRead`, `rolesConflict`, `notFound`, `explored`, `recommended`, `confirmed`, `claimFailed`, `insufficientDetail`, `notApplicable`, `roundAsked`, `shaped`, `agentBriefWritten`, `humanBriefWritten`, `notesWritten`, `closingWritten`, `progressWritten`, `noProgress`, `applied`, `failed` (engine) |
| (decision) | `CheckConfig`, `RouteItem`, `CheckTransition`, `RouteOutcome`, `Finish` | `configured`, `mappingMissing`, `triageWanted`, `overrideWanted`, `unusual`, `outcomeSettled` (`CheckTransition`), `agentReady`, `agentReadyNoBrief`, `humanReady`, `infoNeeded`, `wontfixChosen`, `triageKept`, `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage` |
| (check) | every agent state | `revise`, `checkFailed` |
| reporter | out of run (`needsInfo`) | |
| AFK agent | out of run (`readyForAgent`) | |
| human implementer / merger | out of run (`readyForHuman`) | |

## Goals

`Triage`:

- "one category role and one state role" (`readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage`): settled by `Evaluate` or `ConfirmOverride`, set by `Apply`.
- "the comment that state asks for" (`readyForAgent`, but for a brief the maintainer refused on an override; `readyForHuman`, `needsInfo`, `wontfix`; `needsTriage` when there is partial progress): `Apply`.
- "closed" (`wontfix`): `Apply`.
- "a list was shown" (`listed`): `ListAttention`, `PickItem`, `ShowNothing`; `ListReady`, `ShowReady`.
- "told to run the setup" (`setupNeeded`): `CheckConfig`, `TellSetup`.
- "the maintainer stopped and the tracker is unchanged" (`stopped`): `ClarifyRequest`, `ResolveConflict`, `Evaluate`, `ConfirmOverride`; every change to the tracker is after them.
- the engine's ends (`checkFailed`, `failed`): any agent state.
- The item every outcome is about: `InterpretRequest`, `ReadItem`, `RouteItem`.

`Evaluate`: "one category and one state": `GiveDirection`, `ChooseOutcome`; "an unusual change confirmed": `CheckTransition`, `ConfirmUnusual`; "context.md": `ExploreCodebase`; "verification.md": `VerifyClaim`; "grilling.md": `Grill`, from `AnswerRound`; the recommendation the choices start from: `Recommend`; "the maintainer stopped": `GiveDirection`, `ChooseOutcome`.

`Apply`: "the comment that outcome asks for": `RouteOutcome`, `WriteAgentBrief`, `WriteHumanBrief`, `WriteTriageNotes`, `WriteClosingComment`, `WriteProgressNote`; "one state role and one category role", "closed", "its entry in .out-of-scope/": `ApplyOutcome`; the end: `Finish`.

Actions the source assigns: "Run two checks against the codebase": `ExploreCodebase`, triage agent; "reproduce it", "check it out, run the relevant tests": `VerifyClaim`, triage agent; "updating `GLOSSARY.md`/ADRs inline": `Grill`, triage agent; "write to `.out-of-scope/`", "close the issue": `ApplyOutcome`, triage agent; "Let the maintainer pick": `PickItem`, maintainer; "Confirm what you're about to do": `ConfirmOverride`, maintainer.
