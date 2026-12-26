# MAPPING

The source is the triage skill (`Move issues and external PRs through a state machine of triage roles`). One process, `Triage`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Move issues on the project issue tracker through a small state machine of triage roles." | `Triage/Triage` | the whole process |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Triage/CheckSetup` | a decision from data |
| "Interpret the request and act." and "Resolve a bare `#42` to an issue or PR per the tracker config." | `Triage/ReadRequest` | agent work, checked, bounded |
| (engine) router for "Interpret the request and act." | `Triage/RouteRequest` | a decision |
| "## Show what needs attention" | `Triage/Attention` | group: the list and the pick |
| "Query the issue tracker and present three buckets, oldest first"; "Show counts and a one-line summary per item." | `Triage/ListAttention` | agent work, checked, bounded |
| "Let the maintainer pick." | `Triage/PickIssue` | a person's step |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `Triage/ReadIssue` | agent work, checked, bounded |
| (engine) router for "If state roles conflict, flag it and ask the maintainer before doing anything else." and the quick override | `Triage/CheckLabels` | a decision |
| "flag it and ask the maintainer before doing anything else" | `Triage/ResolveConflict` | a person's step |
| "an unlabeled issue normally goes to `needs-triage` first" | `Triage/StartEvaluation` | agent work, checked, bounded |
| "Gather context." and "Recommend." | `Triage/Assessment` | group: notes, codebase, recommendation |
| "If prior triage notes exist on the issue or PR" | `Triage/CheckNotes` | a decision from data |
| "read them, check whether the reporter has answered any outstanding questions, and present an updated picture"; "Parse any prior triage notes" | `Triage/ReviewNotes` | agent work, checked, bounded |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area." with "(a) redundancy" and "(b) prior rejection" | `Triage/ExploreCodebase` | agent work, checked, bounded |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Triage/Recommend` | agent work, checked, bounded |
| "Wait for direction." | `Triage/GiveDirection` | a person's step (a wait) |
| "Before any grilling, check that the claim holds up." | `Triage/VerifyClaim` | agent work, checked, bounded |
| "Report what happened: confirmed (with code path), failed, or insufficient detail"; "If the request needs fleshing out" | `Triage/RouteVerification` | a decision from data |
| "grill it into shape a round of questions at a time" | `Triage/Grilling` | group: question rounds |
| "call the Skill tool twice ... sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `Triage/Grill` | agent work, checked, bounded |
| "a round of questions at a time" (the answers) | `Triage/AnswerQuestions` | a person's step |
| "flag transitions that look unusual" | `Triage/CheckTransition` | a decision from data |
| "and ask before proceeding" | `Triage/ConfirmTransition` | a person's step |
| "Confirm what you're about to do (role changes, comment, close), then act." and "ask whether they want to write an agent brief" | `Triage/ConfirmOverride` | a person's step |
| "Apply the outcome:" | `Triage/RouteOutcome` | a decision |
| "`ready-for-agent`: post an agent brief comment" | `Triage/HandToAgent` | agent work, checked, bounded |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Triage/HandToHuman` | agent work, checked, bounded |
| "`needs-info`: post triage notes"; "Capture everything resolved during grilling"; "Questions must be specific and actionable" | `Triage/PostTriageNotes` | agent work, checked, bounded |
| "For `wontfix`, close the issue, with the comment depending on why" | `Triage/CloseIssue` | agent work, checked, bounded |
| "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Triage/KeepNeedsTriage` | agent work, checked, bounded |

## Sentences moved or left out

| sentence | where and why |
| --- | --- |
| "a PR is an issue with attached code" | the same states serve both; the target's kind is in `ReadRequest` and `PickIssue` |
| "Every comment or issue posted to the issue tracker during triage must start with this disclaimer" | a check on each posting state (`HandToAgent`, `HandToHuman`, `PostTriageNotes`, `CloseIssue`, `KeepNeedsTriage`). Opening new issues: out of scope, no step creates one |
| "For a PR, the same states read against the attached code" | out of scope as a state: it gives the meaning of the end labels |
| "These are canonical role names. The actual label strings used in the issue tracker may differ." | the parameter `labelMapping`, read by `CheckSetup` |
| "`needs-info` returns to `needs-triage` once the reporter replies." | moved: no state writes `needs-triage` on a replied `needs-info` item. A later run reads it, and `CheckTransition` treats a move from it as usual |
| "Discovery surfaces only external PRs"; "an explicitly named PR is always triaged regardless of author" | the content of `ListAttention`'s check; a named item goes to `ReadIssue` with no author filter |
| "Skip grilling." | the override route runs `ConfirmOverride`, `RouteOutcome`, with no `Grill` (path `override-no-brief` `route`) |
| "A confirmed verification makes a much stronger agent brief." | out of scope: a remark, no step |
| "Examples:" of requests | out of scope: examples of the parameter `request` |

## Done when

| done when | checking state |
| --- | --- |
| all seven roles have a label | `CheckSetup` |
| the request has an intent, and its item and state when needed | `ReadRequest` |
| the list is complete, ordered and tagged | `ListAttention` |
| the item is read, with its one state role, none or conflict | `ReadIssue` |
| the item carries `needs-triage` only | `StartEvaluation` |
| each note question is answered or outstanding | `ReviewNotes` |
| the search places, implementation and rejections are recorded | `ExploreCodebase` |
| one category, one state, reasoning; an existing implementation means wontfix | `Recommend` |
| a result, what was run, and whether to grill | `VerifyClaim` |
| a round of unresolved questions, or an empty round | `Grill` |
| brief posted (unless declined in an override) and labels set | `HandToAgent` |
| brief with why it can't be delegated, and labels set | `HandToHuman` |
| notes by the template with specific questions, and labels set | `PostTriageNotes` |
| commented by reason and closed, labels set | `CloseIssue` |
| `needs-triage` as only state role | `KeepNeedsTriage` |

## Otherwise

| otherwise | route |
| --- | --- |
| the mapping is missing or lacks a role | `CheckSetup` `setupMissing`: end `setupMissing` |
| an agent's work fails its check | `revise` back to the same state; `checkFailed` on the third round |
| a person's answer fails its check | `reask` the same form |
| the maintainer picks nothing | `PickIssue` `listed`: end `listed` |
| the maintainer declines to resolve, direct or confirm | `unchanged` from `ResolveConflict`, `GiveDirection`, `ConfirmTransition`, `ConfirmOverride`; path `override-refused` `route` |
| the maintainer declines a round of questions | `AnswerQuestions` `declined` to `KeepNeedsTriage`; path `grilling-declined` `route` |
| the claim is failed or insufficiently detailed | `claimUnconfirmed` back to `GiveDirection`; path `unconfirmed-repeat` `route` |
| the reporter has replied since the read | `GiveDirection` `rereadOrdered` to `ReadIssue`; path `reread-repeat` `route` |
| the needed guide can't be read | `RouteOutcome` `referenceMissing`: end `referenceMissing`, nothing applied; path `brief-guide-missing` `route` |
| the item can't be read | `ReadIssue` fails: end `failed`; path `item-missing` `route` |
| an agent runs out of time | end `timedOut` |

## Ends

| end | what the source requires on every route in |
| --- | --- |
| `setupMissing` | the mapping is incomplete, and the user is told to run `/setup-matt-pocock-skills` |
| `listed` | the list with counts and summaries was shown; nothing picked |
| `unchanged` | the maintainer declined; no label, comment or open state changed by this run, except `needs-triage` on a target that was unlabeled when evaluation started |
| `referenceMissing` | the maintainer is told the file and path; no comment posted, target not closed |
| `readyForAgent` | one category role, `ready-for-agent` only, with a brief unless declined |
| `readyForHuman` | one category role, `ready-for-human` only, with a brief saying why it can't be delegated |
| `needsInfo` | one category role, `needs-info` only, with triage notes asking specific questions |
| `wontfix` | closed, one category role, `wontfix` only, a comment giving the reason; `.out-of-scope/` written only for a rejected enhancement |
| `needsTriage` | one category role, `needs-triage` only |
| `checkFailed` | (engine) an agent's work failed its check three times |
| `failed` | (engine) an agent's work failed |
| `timedOut` | (engine) an agent ran out of time |

Where files were written (`writtenFiles`: `GLOSSARY.md`, ADRs, `.out-of-scope/`), the ends after them name them as uncommitted.

## Loops

| loop | bound |
| --- | --- |
| `GiveDirection` `rereadOrdered`, `ReadIssue`, back to `GiveDirection` | unbounded: the maintainer decides |
| `GiveDirection`, `VerifyClaim`, `RouteVerification` `claimUnconfirmed`, back to `GiveDirection` | unbounded: the maintainer may apply or decline |
| `Grill` `questionsAsked`, `AnswerQuestions` `answered`, back to `Grill` | unbounded: ends on an empty round or a decline |
| each agent state's `revise` | 3 rounds, then `checkFailed` |
| each form's `reask` | unbounded: the person may decline |

## Outside resources

| resource | fake |
| --- | --- |
| project issue tracker (`trackerCli`, default `gh`) | `fixtures/bin/gh` over `fixtures/.server/gh.js` and `fixtures/.server/issues.json` |
| issue-tracker config | `fixtures/config/issue-tracker.md` |
| `AGENT-BRIEF.md` | `fixtures/guides/AGENT-BRIEF.md`, a stand-in; missing in one path |
| `OUT-OF-SCOPE.md` | `fixtures/guides/OUT-OF-SCOPE.md`, a stand-in; missing in one path |
| codebase, glossary and ADRs | `fixtures/repo/` |
| `.out-of-scope/` | `fixtures/repo/.out-of-scope/dark-mode.md` |
| Skill tool (grilling, domain-modeling) | `fixtures/repo/.claude/skills/` |
| `/setup-matt-pocock-skills` | none: only named in the notice |

## Conflicts

| conflict | order chosen |
| --- | --- |
| unusual transition is asked about, but an override is applied directly | the override wins: the flag is shown in `ConfirmOverride`, no second question |
| override applied directly, but conflicting roles are asked about first | the conflict wins: `ResolveConflict`, then `ConfirmOverride` (path `override-conflict-wontfix` `route`) |
| `ready-for-agent` posts a brief, but without grilling the maintainer is asked | the question belongs to the quick override only |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `PickIssue`, `ResolveConflict`, `GiveDirection`, `AnswerQuestions`, `ConfirmTransition`, `ConfirmOverride` | `picked`, `listed`, `conflictResolved`, `overrideResumed`, `unchanged`, `verificationOrdered`, `applyOrdered`, `rereadOrdered`, `answered`, `declined`, `transitionConfirmed`, `overrideConfirmed` |
| triage agent | `ReadRequest`, `ListAttention`, `ReadIssue`, `StartEvaluation`, `ReviewNotes`, `ExploreCodebase`, `Recommend`, `VerifyClaim`, `Grill`, `HandToAgent`, `HandToHuman`, `PostTriageNotes`, `CloseIssue`, `KeepNeedsTriage` | `requestRead`, `attentionListed`, `issueRead`, `evaluationStarted`, `notesReviewed`, `explored`, `recommended`, `claimChecked`, `questionsAsked`, `grillingSettled`, `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage`, `failed` (engine), `timedOut` (engine) |
| reporter (out of run) | | |
| AFK agent (out of run) | | |
| human implementer (out of run) | | |
| (check, decision, clock) | `CheckSetup`, `RouteRequest`, `CheckLabels`, `CheckNotes`, `RouteVerification`, `CheckTransition`, `RouteOutcome` | `setupMissing`, `mappingFound`, `listRequested`, `itemRequested`, `conflictFound`, `overrideRequested`, `unlabeled`, `stateRoleFound`, `notesFound`, `noNotes`, `grillingNeeded`, `claimConfirmed`, `claimUnconfirmed`, `unusualMove`, `usualMove`, `referenceMissing`, `agentChosen`, `humanChosen`, `infoChosen`, `closeChosen`, `triageChosen`, `revise`, `checkFailed`, `reask` |

## Goals

- `Triage`, "the named item carries its triage roles with the comment they call for": `HandToAgent` (`readyForAgent`), `HandToHuman` (`readyForHuman`), `PostTriageNotes` (`needsInfo`), `CloseIssue` (`wontfix`), `KeepNeedsTriage` (`needsTriage`).
- `Triage`, "or the maintainer has the list of items needing attention": `Attention` (`listed`).
- `Triage`, "the files named in writtenFiles are left uncommitted": `Grill` and `CloseIssue`.
- `Triage` ends without the outcome: `setupMissing` (`CheckSetup`), `unchanged` (the maintainer declined), `referenceMissing` (`RouteOutcome`), `checkFailed`, `failed`, `timedOut` (an agent state).
- `Attention`, "the maintainer has seen the list and picked an item from it, if any": `ListAttention`, `PickIssue`.
- `Assessment`, "a recommendation resting on the earlier notes and the codebase": `CheckNotes`, `ReviewNotes`, `ExploreCodebase`, `Recommend`.
- `Grilling`, the request fleshed out: `Grill` (the record, glossary and ADRs), `AnswerQuestions` (the maintainer's answers).
