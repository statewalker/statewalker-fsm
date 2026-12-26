# MAPPING

Source: the `triage` skill. Two processes: `Triage` (one `/triage` run) and `ItemRoles` (the role lifecycle of one item, which outlives a run). The source has no words "done when"; the "done when" of each state is the model's outcome, and each agent state is checked by its own check.

## Stages

| source | state | kind |
| --- | --- | --- |
| (engine) the root of one run; "The maintainer invokes `/triage` and describes what they want in natural language." | `Triage/Triage` | the root composite |
| (engine) composite for the setup check and reading the request, serving "Interpret the request and act." | `Triage/Prepare` | composite |
| "The mapping should have been provided to you." | `Triage/CheckMapping` | a decision |
| "If not, tell the user to run `/setup-matt-pocock-skills`." | `Triage/TellSetup` | agent work |
| "Interpret the request and act." with "Resolve a bare `#42` to an issue or PR per the tracker config." and "If this repo treats external pull requests as a request surface" | `Triage/InterpretRequest` | agent work |
| "Examples:" (a list, one item, an override) | `Triage/RouteRequest` | a decision |
| (engine) composite for "Show what needs attention" | `Triage/ShowItems` | composite |
| "Query the issue tracker and present three buckets, oldest first" and "Show counts and a one-line summary per item." | `Triage/ListItems` | agent work |
| "Let the maintainer pick." | `Triage/PickItem` | a person's step |
| (engine) composite for steps 1 and 2 of "Triage a specific issue or PR" | `Triage/Evaluate` | composite |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)." | `Triage/ReadItem` | agent work |
| "If state roles conflict" | `Triage/CheckRoleConflict` | a decision |
| "flag it and ask the maintainer before doing anything else." | `Triage/ResolveRoleConflict` | a person's step |
| "an unlabeled issue normally goes to `needs-triage` first" | `Triage/StartTriage` | agent work |
| "If prior triage notes exist on the issue or PR" | `Triage/CheckPriorNotes` | a decision |
| "read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing. Don't re-ask resolved questions." | `Triage/ResumeNotes` | agent work |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area." with checks "(a) **redundancy**" and "(b) **prior rejection**" | `Triage/GatherContext` | agent work |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Triage/Recommend` | agent work |
| "Wait for direction." | `Triage/GiveDirection` | a person's step |
| (engine) composite for steps 3 and 4 | `Triage/Shape` | composite |
| "Before any grilling, check that the claim holds up." (bug: reproduce; PR: run tests) | `Triage/VerifyClaim` | agent work |
| "confirmed (with code path), failed, or insufficient detail" and "If the request needs fleshing out" | `Triage/RouteVerified` | a decision |
| "Report what happened" (on a failure or too little detail the maintainer chooses again) | `Triage/ReviewVerification` | a person's step |
| "call the Skill tool twice, for \"grilling\" and \"domain-modeling\"" and "updating `GLOSSARY.md`/ADRs inline as decisions land" | `Triage/Grill` | agent work |
| "grill it into shape a round of questions at a time" | `Triage/AnswerGrilling` | a person's step |
| (engine) composite for "Quick state override" | `Triage/Override` | composite |
| "Confirm what you're about to do (role changes, comment, close)" | `Triage/PlanOverride` | agent work |
| "then act." (the maintainer's yes) | `Triage/ConfirmOverride` | a person's step |
| "trust them and apply the role directly." "Skip grilling." | `Triage/ApplyOverride` | agent work |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Triage/OfferBrief` | a person's step |
| (engine) composite for "**Apply the outcome:**" | `Triage/ApplyOutcome` | composite |
| "**Apply the outcome:**" (by chosen state) | `Triage/RouteOutcome` | a decision |
| "`ready-for-agent`: post an agent brief comment" | `Triage/PostAgentBrief` | agent work |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Triage/PostHumanBrief` | agent work |
| "`needs-info`: post triage notes" | `Triage/PostTriageNotes` | agent work |
| "For `wontfix`, close the issue, with the comment depending on *why*" | `Triage/RouteWontfix` | a decision |
| "Point to where it lives; do **not** write to `.out-of-scope/`" | `Triage/CloseImplemented` | agent work |
| "**Rejected (bug)**: give a polite explanation, then close." | `Triage/CloseRejectedBug` | agent work |
| "**Rejected (enhancement)**: write to `.out-of-scope/`" | `Triage/RecordRejection` | agent work |
| (engine) approval before anything is pushed, serving "link to it from a comment" | `Triage/ApprovePublish` | a person's step |
| (engine) commit and push of the entry, serving "link to it from a comment" | `Triage/PublishRejection` | agent work |
| "link to it from a comment, then close" | `Triage/CloseRejectedEnhancement` | agent work |
| "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Triage/ApplyNeedsTriage` | agent work |
| "Move issues on the project issue tracker through a small state machine of triage roles." | `ItemRoles/ItemRoles` | the root composite of the lifecycle |
| "an unlabeled issue" | `ItemRoles/Unlabeled` | a rest state the maintainer moves |
| "`needs-triage`: maintainer needs to evaluate" | `ItemRoles/NeedsTriage` | a person's step |
| "`needs-info`: waiting on reporter for more information" and "`needs-info` returns to `needs-triage` once the reporter replies." | `ItemRoles/NeedsInfo` | a wait |

## Sentences moved or left out

| source | where and why |
| --- | --- |
| "disable-model-invocation: true" | out of scope: how the skill is invoked; the run is started by a person with `request` |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | enforced in the prompts and checks of every state that posts: `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseImplemented`, `CloseRejectedBug`, `CloseRejectedEnhancement`, `ApplyNeedsTriage`, `ApplyOverride` |
| "[AGENT-BRIEF.md](AGENT-BRIEF.md)", "[OUT-OF-SCOPE.md](OUT-OF-SCOPE.md)" | read by the agent states that draft a brief or an entry, as parameters `agentBriefGuide` and `outOfScopeGuide` |
| "Two **category** roles", "Five **state** roles", "These are canonical role names." | the label mapping parameter; not a stage |
| "Every triaged issue should carry exactly one category role and one state role." | the checks of the posting and closing states require one state role; `CheckRoleConflict` covers the conflict |
| "For a PR, the same states read against the attached code" | the same states serve issues and PRs; the meaning is carried by the brief |
| "a collaborator's in-flight PR is not triage work" and "an explicitly named PR is always triaged regardless of author" | `ListItems` check (only external PRs); `ReadItem` has no author filter |
| "The maintainer can override at any time" | the `overrideAsked` route of a new run, and the maintainer's moves in `ItemRoles` |
| "flag transitions that look unusual and ask before proceeding" | `Recommend`, `PlanOverride`; the asking is `GiveDirection`, `ConfirmOverride` |
| "A confirmed verification makes a much stronger agent brief." | out of scope: a remark, not an instruction |
| "Capture everything resolved during grilling under \"established so far\"" and "Questions must be specific and actionable" | the prompt of `PostTriageNotes` |

## Done when

| done when | checked by |
| --- | --- |
| the setup message names `/setup-matt-pocock-skills` | `TellSetup` check |
| the request is read: kind, item, role, PR scope | `InterpretRequest` check |
| the list is oldest first with summaries, only external PRs | `ListItems` check |
| the item record has body, comments, labels, author, dates, and a PR's diff | `ReadItem` check |
| needs-triage is the only state role | `StartTriage` check |
| the updated picture lists answered and open questions | `ResumeNotes` check |
| the context holds the summary, places searched and resembling rejections | `GatherContext` check |
| the recommendation names one category and one state | `Recommend` check |
| the verification reports what was run and what happened | `VerifyClaim` check |
| the grilling record lists resolved and open points, none asked twice | `Grill` check |
| the override plan names changes, comment and close | `PlanOverride` check |
| the named role is the only state role | `ApplyOverride` check |
| the role and comment each outcome calls for are in place | `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseImplemented`, `CloseRejectedBug`, `CloseRejectedEnhancement`, `ApplyNeedsTriage` checks |
| the entry is written, then pushed | `RecordRejection`, `PublishRejection` checks |

## Otherwise

| row | route |
| --- | --- |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | `mappingMissing` to `TellSetup`, `setupNeeded`; else `mappingFound` |
| the request is a list, an item or an override | `listAsked`, `itemAsked`, `overrideAsked` |
| the list is empty, or no item is picked | `answered`; else `listed` then `picked` |
| conflicting state roles | `rolesConflicting`, then `resolved` or `declined`; else `rolesConsistent` |
| prior notes exist | `notesFound` to `ResumeNotes` (`resumed`); else `noNotes` |
| already implemented and the maintainer agrees | `implementedAgreed` to `ApplyOutcome`; else `directed` |
| the maintainer declines to direct, choose or answer | `needsTriage` |
| the claim failed or lacks detail | `unconfirmed`, then `roleChosen` |
| the request needs fleshing out | `grillingNeeded`; else `readyToApply` |
| the override is declined | `declined`; else `confirmed`, `applied` or `appliedReadyForAgent`, then `briefWanted` or `readyForAgent` |
| the push is not approved | `ApprovePublish` `declined` to `CloseRejectedEnhancement`; else `approved`, `published` |
| an agent's output breaks its check | `revise` back to the same state; `checkFailed` on the third |
| an agent fails or runs out of time | `failed`, `timedOut` |

## Ends

| end | required on every route in |
| --- | --- |
| `setupNeeded` | the mapping is missing and the maintainer was told the command |
| `answered` | the list was shown with counts, no item picked |
| `readyForAgent` | ready-for-agent is the only state role, with an agent brief unless declined on an override |
| `readyForHuman` | ready-for-human is the only state role, with a brief saying why, unless dropped |
| `needsInfo` | needs-info is the only state role, with triage notes unless dropped |
| `alreadyImplemented` | closed as wontfix, comment points to where it lives unless dropped |
| `rejectedBug` | closed as wontfix, comment explains unless dropped |
| `rejectedEnhancement` | an entry in `.out-of-scope/`, closed as wontfix, comment links it or gives reason and path unless dropped |
| `needsTriage` | needs-triage is the only state role |
| `declined` | nothing posted, no role changed |
| `checkFailed` | (engine) a check failed three times |
| `failed` | (engine) agent work failed |
| `timedOut` | (engine) agent work ran out of time |

## Loops

| loop | bound |
| --- | --- |
| `NeedsInfo` `replied` or `triageReopened` back to `NeedsTriage` | unbounded: each round needs the reporter or the maintainer |
| `AnswerGrilling` `answersGiven` back to `Grill` | unbounded: the maintainer can leave the questions (`leftToReporter`) or decline (`needsTriage`) |
| `revise` on every agent state | 3 rounds, then `checkFailed` |

## Outside resources

| resource | fake |
| --- | --- |
| issue tracker | `fixtures/bin/gh` over `fixtures/.server/` |
| tracker config and label mapping | parameters of each path, and `fixtures/repo/docs/agents/` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `fixtures/repo/.claude/skills/triage/` |
| `.out-of-scope/` | `fixtures/repo/.out-of-scope/`, pushed to a bare remote built by `fixtures/setup.sh` |
| codebase | the git repository `fixtures/repo`, with pull request branches |
| domain glossary and ADRs | `fixtures/repo/GLOSSARY.md`, `fixtures/repo/docs/adr/` |
| setup-matt-pocock-skills | none: the run only names the command |
| grilling and domain-modeling skills | `fixtures/repo/.claude/skills/grilling/`, `fixtures/repo/.claude/skills/domain-modeling/` |

## Conflicts

| conflict | order chosen |
| --- | --- |
| an already implemented request goes straight to wontfix, yet every recommendation waits for direction | wontfix is recommended and the maintainer still directs; agreement skips verification and grilling |
| ask about conflicting roles first, yet apply a named override directly | on an override the named role settles it, and the plan flags it; otherwise ask first |
| needs-info ends a run, yet the item returns on a reply | the run ends at `needsInfo`; the wait and return belong to `ItemRoles` |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) (starts the run: `ItemRoles`) | `PickItem`, `ResolveRoleConflict`, `GiveDirection`, `ReviewVerification`, `AnswerGrilling`, `ConfirmOverride`, `OfferBrief`, `ApprovePublish`, `Unlabeled`, `NeedsTriage`, `NeedsInfo` | `picked`, `answered` (`PickItem`), `resolved`, `declined` (`ResolveRoleConflict`, `ConfirmOverride`, `ApprovePublish`), `implementedAgreed`, `directed`, `needsTriage` (`GiveDirection`, `ReviewVerification`, `AnswerGrilling`, `NeedsTriage`), `roleChosen`, `answersGiven`, `leftToReporter`, `confirmed`, `briefWanted`, `readyForAgent` (`OfferBrief`, `Unlabeled`, `NeedsTriage`, `NeedsInfo`), `approved`, `triageStarted`, `movedToNeedsInfo`, `readyForHuman` (`Unlabeled`, `NeedsTriage`, `NeedsInfo`), `alreadyImplemented` (`Unlabeled`, `NeedsTriage`, `NeedsInfo`), `rejectedBug` (`Unlabeled`, `NeedsTriage`, `NeedsInfo`), `rejectedEnhancement` (`Unlabeled`, `NeedsTriage`, `NeedsInfo`), `triageReopened` |
| reporter (out of run) | `NeedsInfo` | `replied` |
| triage agent | `TellSetup`, `InterpretRequest`, `ListItems`, `ReadItem`, `StartTriage`, `ResumeNotes`, `GatherContext`, `Recommend`, `VerifyClaim`, `Grill`, `PlanOverride`, `ApplyOverride`, `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseImplemented`, `CloseRejectedBug`, `RecordRejection`, `PublishRejection`, `CloseRejectedEnhancement`, `ApplyNeedsTriage` | |
| AFK agent (out of run) | | |
| human implementer (out of run) | | |
| (check, decision, clock) | `CheckMapping`, `RouteRequest`, `CheckRoleConflict`, `CheckPriorNotes`, `RouteVerified`, `RouteOutcome`, `RouteWontfix`, the agent states above | `mappingMissing`, `mappingFound`, `setupNeeded`, `interpreted`, `listAsked`, `itemAsked`, `overrideAsked`, `listed`, `answered` (`ListItems`), `itemRead`, `rolesConflicting`, `rolesConsistent`, `started`, `notesFound`, `noNotes`, `resumed`, `gathered`, `recommended`, `verified`, `unconfirmed`, `grillingNeeded`, `readyToApply`, `questionsAsked`, `shaped`, `planned`, `appliedReadyForAgent`, `applied`, `agentBriefDue`, `humanBriefDue`, `triageNotesDue`, `refusalDue`, `triageKept`, `readyForAgent` (`PostAgentBrief`), `readyForHuman` (`PostHumanBrief`), `needsInfo`, `foundImplemented`, `bugRefused`, `enhancementRefused`, `alreadyImplemented` (`CloseImplemented`), `rejectedBug` (`CloseRejectedBug`), `recorded`, `published`, `rejectedEnhancement` (`CloseRejectedEnhancement`), `needsTriage` (`ApplyNeedsTriage`), `revise`, `checkFailed` |

## Goals

- `Triage`'s outcome, the list shown: `ListItems` and `PickItem` (`answered`).
- `Triage`'s outcome, the item carries one category and one state role with that role's comment: `PostAgentBrief` or `OfferBrief` (`readyForAgent`), `PostHumanBrief` (`readyForHuman`), `PostTriageNotes` (`needsInfo`), `CloseImplemented` (`alreadyImplemented`), `CloseRejectedBug` (`rejectedBug`), `CloseRejectedEnhancement` (`rejectedEnhancement`), `ApplyNeedsTriage`, `GiveDirection`, `ReviewVerification` or `AnswerGrilling` declining (`needsTriage`).
- `Triage`'s outcome, the end names what stopped the run: `TellSetup` (`setupNeeded`), `ResolveRoleConflict` or `ConfirmOverride` (`declined`), a check (`checkFailed`), an agent state (`failed`, `timedOut`).
- `Prepare`'s outcome: `InterpretRequest` (the request) or `TellSetup` (the command).
- `ShowItems`'s outcome: `PickItem` (the item) or `ListItems` (the shown list).
- `Evaluate`'s outcome: `GiveDirection`.
- `Shape`'s outcome: `RouteVerified`, `ReviewVerification`, `Grill` and `AnswerGrilling`.
- `Override`'s outcome: `ApplyOverride` or `ConfirmOverride`.
- `ApplyOutcome`'s outcome: the posting and closing children of `RouteOutcome`.
- `ItemRoles`'s outcome "ready-for-agent, ready-for-human or wontfix, or stays in needs-triage": `Unlabeled`, `NeedsTriage`, `NeedsInfo`, ending `readyForAgent`, `readyForHuman`, `alreadyImplemented`, `rejectedBug`, `rejectedEnhancement`, or `needsTriage`.
