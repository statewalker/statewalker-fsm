# MAPPING

One process, `Triage`. Source: `source.md`, the `/triage` skill.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The maintainer invokes `/triage` and describes what they want in natural language" | `Triage/Interpret` | the run's `request` parameter starts it; the composite interprets it |
| "Resolve a bare `#42` to an issue or PR per the tracker config" | `Triage/ReadConfig`, `Triage/InterpretRequest` | agent work, checked, bounded: the config is read, then the number resolved |
| "The mapping should have been provided to you" | `Triage/Configure`, `Triage/CheckMapping` | a decision: `mapped` with a label for all seven roles, else `unmapped` |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | `Triage/TellSetup` | agent work, checked, bounded; then the end `setupNeeded` |
| "Interpret the request and act" | `Triage/InterpretRequest`, `Triage/RouteRequest` | agent work, then a decision: `attention`, `readyList`, `triage`, `override`, `unclear` |
| (engine) serves "Interpret the request and act": a request that fits no route | `Triage/AskRephrase` | a person's step |
| "What's ready for agents to pick up?" | `Triage/ListReady` | agent work, checked, bounded |
| "Query the issue tracker and present three buckets, oldest first" | `Triage/ShowAttention`, `Triage/ListAttention` | agent work, checked (buckets, counts, order), bounded |
| "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`" | `Triage/ListAttention` | agent work; the check refuses a collaborator's PR, any PR when out of scope, and a line without its tag |
| "Show counts and a one-line summary per item" | `Triage/ListAttention` | the same check |
| "Let the maintainer pick" | `Triage/PickItem` | a person's step |
| (engine) serves "Let the maintainer pick": a declined pick still ends on a list that was shown | `Triage/NothingPicked` | pass-through |
| "an explicitly named PR is always triaged regardless of author" | `Triage/OpenItem`, `Triage/ReadItem` | agent work: no author filter |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" | `Triage/ReadItem` | agent work, checked, bounded |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `Triage/CheckStateRoles`, `Triage/SettleStateRole` | a decision, then a person's choice |
| (engine) serves "before doing anything else": one exit per route once the state role is settled | `Triage/TriageCleared`, `Triage/OverrideCleared` | pass-through |
| "If prior triage notes exist on the issue or PR" | `Triage/Evaluate`, `Triage/CheckPriorNotes` | a decision |
| "read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing" | `Triage/ResumeNotes` | agent work, checked, bounded; the picture is shown in the `Triage/Direct` form |
| "`needs-info` returns to `needs-triage` once the reporter replies" | `Triage/ResumeNotes` | agent work: the label changes when the maintainer picks the item up |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area" | `Triage/GatherContext` | agent work, checked, bounded |
| "search for an existing implementation of the requested behavior by domain concept (not just the request's wording), and report where you looked" | `Triage/GatherContext` | agent work; the check wants every place searched named |
| "read `.out-of-scope/*.md` and surface any that resembles this request" | `Triage/GatherContext`, `Triage/Recommend` | agent work |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Triage/Recommend` | agent work, checked, bounded |
| "Wait for direction" | `Triage/Direct` | a person's step, no deadline |
| "If found, it's an already-implemented `wontfix` (step 5)" | `Triage/CheckImplemented` | a decision: only when the maintainer directs `wontfix` too |
| "Before any grilling, check that the claim holds up" | `Triage/VerifyClaim`, `Triage/ChooseVerification` | a decision: `pullRequest`, `bugIssue`, `enhancementIssue` |
| "For a bug, reproduce it from the reporter's steps" | `Triage/ReproduceBug` | agent work, checked, bounded |
| "For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands" | `Triage/ConfirmDiff` | agent work, checked, bounded |
| "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" | `Triage/CheckVerification` | a decision: `confirmed`, `refuted`, `insufficient` |
| (engine) serves "Report what happened": the maintainer directs again when the claim is not confirmed | `Triage/RedirectClaim` | a person's step |
| (engine) serves "Before any grilling": one exit for every claim that may go on | `Triage/ClaimSettled` | pass-through |
| "If the request needs fleshing out" | `Triage/ShapeRequest`, `Triage/CheckShape` | a decision from the recommendation's open questions |
| "call the Skill tool twice, for \"grilling\" and \"domain-modeling\"" | `Triage/GrillRound` | agent work, checked, bounded |
| "sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `Triage/GrillRound` | agent work: commits and pushes |
| "grill it into shape a round of questions at a time" | `Triage/AnswerRound` | a person's step |
| (engine) serves "grill it into shape": one exit for grilled, ended and already shaped requests | `Triage/Shaped` | pass-through |
| "Apply the outcome" | `Triage/RouteOutcome` | a decision from the maintainer's latest direction |
| "`ready-for-agent`: post an agent brief comment" | `Triage/PostAgentBrief` | agent work, checked, bounded |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Triage/PostHumanBrief` | agent work, checked, bounded |
| "`needs-info`: post triage notes (template below)" | `Triage/PostTriageNotes` | agent work, checked against the template, bounded |
| "For `wontfix`, close the issue, with the comment depending on *why*" | `Triage/CloseItem`, `Triage/RouteWontfix` | a decision: `implemented`, `bugRejected`, `enhancementRejected` |
| "**Already implemented**: the change already exists in the codebase. Point to where it lives" | `Triage/CloseImplemented` | agent work, checked, bounded |
| "**Rejected (bug)**: give a polite explanation, then close" | `Triage/RejectBug` | agent work, checked, bounded |
| "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close" | `Triage/RejectEnhancement` | agent work, checked, bounded |
| "`needs-triage`: apply the role. Optional comment if there's partial progress" | `Triage/KeepInTriage` | agent work, checked, bounded |
| "trust them and apply the role directly" | `Triage/Override`, `Triage/ApplyOverride` | agent work, checked, bounded; no evaluation |
| "flag transitions that look unusual and ask before proceeding" | `Triage/CheckTransition`, `Triage/AskUnusual` | a decision (`unusual`, `usual`), then a person's approval |
| "Confirm what you're about to do (role changes, comment, close), then act" | `Triage/ConfirmOverride`, `Triage/AskUnusual` | a person's approval of the plan; one form or the other, never both |
| "Skip grilling" | `Triage/Override` | no transition leads from it to `ShapeRequest` |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `Triage/CheckBriefNeeded`, `Triage/AskBrief` | a decision, then a person's choice |
| (engine) serves "Apply the outcome": each end records its `status` | `Triage/ReadyForAgent`, `Triage/ReadyForHuman`, `Triage/InfoRequested`, `Triage/Wontfix`, `Triage/KeptInTriage` | pass-through |
| (engine) serves the lists, the missing mapping and a declined question: each end records its `status` | `Triage/Listed`, `Triage/SetupNeeded`, `Triage/Stopped` | pass-through |

## Moved or left out

| source | where and why |
| --- | --- |
| "an unlabeled issue normally goes to `needs-triage` first" | left out: triage applies the final outcome's label only, so an unlabeled item is not labelled `needs-triage` on the way. A run stopped midway leaves it unlabeled |
| "`needs-info`: waiting on reporter for more information" | out of scope: the wait lies between runs, with no deadline. A new run reads the reply in `ResumeNotes` |
| the model's item lifecycle: `Unlabeled`, `NeedsTriage`, `NeedsInfo` | not states of the chart: they are the item's label on the tracker between runs. `ReadItem` reads it, and `ResumeNotes`, the outcome states and `ApplyOverride` change it |
| "ready for an AFK agent" and "needs human implementation" | out of scope: the work after the run belongs to the roles the ends hand to |
| "Every comment or issue posted" | comments only: no step of the source creates an issue |
| "The maintainer can override at any time" | moved: an override is a run of its own, not an interruption of a triage. Inside a triage, `Direct`, `RedirectClaim` and `AnswerRound` let the maintainer change the state |
| "A confirmed verification makes a much stronger agent brief" | moved into the checks of `PostAgentBrief` and `PostHumanBrief`: a confirmed code path must be in the brief |
| "disable-model-invocation: true" | out of scope: a setting of the source's own runtime |

## Done when

| source | checking state |
| --- | --- |
| "**must** start with this disclaimer" | `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseImplemented`, `RejectBug`, `RejectEnhancement`, `KeepInTriage`, `ApplyOverride`: the comment file's first line |
| "exactly one category role and one state role" | the same states check the state role in the agent's own reading of the item (`appliedRoles`). The category is checked in triage only: an override leaves category labels alone |
| "so you don't re-ask resolved questions" | `Recommend`, `GrillRound`, `PostTriageNotes`: a resolved question may not come back in the same wording |
| "note why it can't be delegated" | `PostHumanBrief`: a section "Why this can't be delegated" |
| "do **not** write to `.out-of-scope/`" | `CloseImplemented` by its prompt; the check does not look for a record |
| "Capture everything resolved during grilling under \"established so far\"" | `PostTriageNotes`: every recorded decision's answer is in that section |
| "Questions must be specific and actionable, not \"please provide more info\"" | `PostTriageNotes`: at least one question, and none of the "more info" form |
| "link to it from a comment, then close" | `RejectEnhancement`: the comment holds the record's link, a commit id is given and the item is reported closed |

## Otherwise

| row | route |
| --- | --- |
| the mapping is missing or lacks a role | `CheckMapping` `unmapped`, `TellSetup` `told`, end `setupNeeded`; path `setup-missing` `route` |
| the request fits no route | `RouteRequest` `unclear` to `AskRephrase`; path `rephrase-once` `route` |
| no item needs attention | `ListAttention` `nothingFound`, end `listed`; path `attention-empty` `route` |
| the maintainer picks nothing | `PickItem` `declined`, `NothingPicked`, end `listed`; path `attention-declined` `route` |
| the number picked is not in the list | `PickItem` `notListed`, asked again; path `attention-not-listed` `route` |
| the state role named is not one the item carries | `SettleStateRole` `notCarried`, asked again; path `conflict-not-carried` `route` |
| an implementation exists, but the maintainer directs another state | `CheckImplemented` `notImplemented`: triage goes on; path `implemented-overruled` `route` |
| the claim fails or lacks detail | `RedirectClaim`: `outcomeDirected` applies a state now (path `pr-refuted` `route`), `evaluationContinued` goes on (path `refuted-go-on` `route`) |
| the maintainer ends the grilling early | `AnswerRound` `grillingEnded`; path `grill-ended-needs-info` `route` |
| the maintainer declines any other question | `declined`, end `stopped`; `declinedQuestion` names the form. Rejecting an override's confirmation counts as declining; path `override-rejected` `route` |
| no brief is wanted | `AskBrief` `briefWaived` to `ApplyOverride`; path `override-without-brief` `route` |
| a brief is wanted | `AskBrief` `briefWanted` to `PostAgentBrief`; path `override-with-brief` `route` |
| work breaks its check | `revise`, then `checkFailed` on the third failure; path `close-refused` `route` |
| an agent state fails or runs past its time limit | ends `failed` and `timedOut`; path `repository-missing` `route` shows `failed` |

## Ends

| end | what the source requires on every route in |
| --- | --- |
| `readyForAgent` | `ready-for-agent` is the only state role. From `PostAgentBrief` there is a brief; from `ApplyOverride` there is none, because the maintainer waived it or the item was already grilled |
| `readyForHuman` | `ready-for-human` is the only state role. From `PostHumanBrief` a brief says why it can't be delegated; an override adds none |
| `infoRequested` | `needs-info` is the only state role. From `PostTriageNotes` the notes put questions to the reporter; an override adds none |
| `wontfix` | `wontfix` is the only state role and the item is closed. From `CloseItem` a comment says why; an override posts only the comment the maintainer confirmed, and writes no record |
| `keptInTriage` | `needs-triage` is the only state role, from `KeepInTriage` or `ApplyOverride` |
| `listed` | the list was shown and no item changed, from `ListReady`, `ListAttention` or `NothingPicked` |
| `setupNeeded` | the maintainer was told to run `/setup-matt-pocock-skills` |
| `stopped` | the maintainer declined; no comment, no close. Two changes may remain: a replied-to item back in `needs-triage` (`ResumeNotes`), and glossary or ADR commits already pushed (`GrillRound`) |
| `checkFailed`, `failed`, `timedOut` | (engine) a step did not finish. A step that had already acted may leave its change on the tracker |

## Loops

| loop | bound |
| --- | --- |
| `revise`: every agent state back to itself | bounded: `checkFailed` on the third failure |
| "grill it into shape a round of questions at a time": `AnswerRound` `answered` back to `GrillRound` | none: the maintainer may end or decline; path `grill-two-rounds` `visits` |
| `AskRephrase` `rephrased` back to `InterpretRequest` | none: the maintainer may decline; path `rephrase-repeat` `visits` |
| `PickItem` `notListed` back to itself | none: the maintainer may decline; path `attention-not-listed` `visits` |
| `SettleStateRole` `notCarried` back to itself | none: the maintainer may decline; path `conflict-not-carried` `visits` |
| "`needs-info` returns to `needs-triage` once the reporter replies" | the model's item lifecycle, `NeedsInfo` back to `NeedsTriage`: across runs, no bound. A run ends on `infoRequested`, the reporter replies, and a new run relabels the item in `ResumeNotes`; path `reply-settles` `route`. Without a reply, the maintainer may move it back by an override (`ApplyOverride` `needsTriage`); path `override-to-triage` `route` |

## Outside resources

| resource | fake |
| --- | --- |
| "the project issue tracker" | `fixtures/bin/gh`, a stand-in for `gh` whose data is `fixtures/.server/tracker.json` and which logs every call |
| "the issue-tracker config" and the role-to-label mapping | Markdown files in the fixture repository's `docs/agents/`: PRs in scope, PRs out of scope, a tracker with nothing open, and the labels |
| "the codebase" | the small `garden` repository, built with a bare origin and pull request heads by `fixtures/setup.sh` |
| "`GLOSSARY.md`/ADRs" | `GLOSSARY.md` and `docs/adr/0001-plans-are-files.md` in that repository |
| "the `.out-of-scope/` knowledge base" | `.out-of-scope/native-app.md` in that repository |
| "[AGENT-BRIEF.md](AGENT-BRIEF.md)" and "[OUT-OF-SCOPE.md](OUT-OF-SCOPE.md)" | short invented guides in `fixtures/skills/triage/`: the source gives only their names |
| "\"grilling\" and \"domain-modeling\"" | stub skills in `fixtures/skills/` |
| "`/setup-matt-pocock-skills`" | none: the run only names it |

## Conflicts

| source | order chosen |
| --- | --- |
| "If found, it's an already-implemented `wontfix` (step 5)" against "Wait for direction" | direction first: `Recommend`, `Direct`, then `CheckImplemented` |
| "apply the role directly" against "Confirm what you're about to do" | confirm first: `ConfirmOverride`, then `ApplyOverride`; "directly" means without evaluation or grilling |
| "trust them and apply the role directly" against "flag transitions that look unusual and ask before proceeding" | the flag is part of the one confirmation: `AskUnusual` replaces `ConfirmOverride` |
| "`ready-for-agent`: post an agent brief comment" against "ask whether they want to write an agent brief" | an override asks (`AskBrief`), a triage always posts (`PostAgentBrief`) |
| "`needs-info` returns to `needs-triage` once the reporter replies" against "`needs-info` with reporter activity since the last triage notes" | the list changes no label; the item returns when it is picked up (`ResumeNotes`) |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `AskRephrase`, `PickItem`, `SettleStateRole`, `Direct`, `RedirectClaim`, `AnswerRound`, `AskUnusual`, `ConfirmOverride`, `AskBrief` | `rephrased`, `picked`, `notListed`, `settledForTriage`, `settledForOverride`, `notCarried`, `directed`, `outcomeDirected`, `evaluationContinued`, `answered`, `grillingEnded`, `confirmed` (`AskUnusual`, `ConfirmOverride`), `briefWanted`, `briefWaived`, `declined` |
| triage agent | `ReadConfig`, `TellSetup`, `InterpretRequest`, `ListReady`, `ListAttention`, `ReadItem`, `ResumeNotes`, `GatherContext`, `Recommend`, `ReproduceBug`, `ConfirmDiff`, `GrillRound`, `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseImplemented`, `RejectBug`, `RejectEnhancement`, `KeepInTriage`, `ApplyOverride` | nothing itself: the check of its work sends the event |
| reporter (out of run) | after `InfoRequested`; the reply is read by `ResumeNotes` in a later run | nothing |
| AFK agent (out of run) | after `ReadyForAgent` | nothing |
| human implementer / merger (out of run) | after `ReadyForHuman` | nothing |
| (check, decision, clock) | `ReadConfig`, `CheckMapping`, `TellSetup`, `InterpretRequest`, `RouteRequest`, `ListReady`, `ListAttention`, `ReadItem`, `CheckStateRoles`, `CheckPriorNotes`, `ResumeNotes`, `GatherContext`, `Recommend`, `CheckImplemented`, `ChooseVerification`, `ReproduceBug`, `ConfirmDiff`, `CheckVerification`, `CheckShape`, `GrillRound`, `RouteOutcome`, `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `RouteWontfix`, `CloseImplemented`, `RejectBug`, `RejectEnhancement`, `KeepInTriage`, `CheckTransition`, `CheckBriefNeeded`, `ApplyOverride`, `NothingPicked`, `TriageCleared`, `OverrideCleared`, `ClaimSettled`, `Shaped`, `ReadyForAgent`, `ReadyForHuman`, `InfoRequested`, `Wontfix`, `KeptInTriage`, `Listed`, `SetupNeeded`, `Stopped` | `configRead`, `mapped`, `unmapped`, `told`, `interpreted`, `attention`, `readyList`, `triage`, `override`, `unclear`, `listed`, `itemsFound`, `nothingFound`, `read`, `conflicting`, `consistentForTriage`, `consistentForOverride`, `notesFound`, `noNotes`, `resumed`, `gathered`, `recommended`, `implemented`, `notImplemented`, `pullRequest`, `bugIssue`, `enhancementIssue`, `verified`, `confirmed` (`CheckVerification`), `refuted`, `insufficient`, `questionsOpen`, `inShape`, `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage`, `posted`, `bugRejected`, `enhancementRejected`, `closed`, `kept`, `unusual`, `usual`, `briefUndecided`, `briefNotNeeded`, `revise`, `checkFailed`, `timedOut`, `nothingPicked`, `triageCleared`, `overrideCleared`, `claimSettled`, `shaped`, `infoRequested`, `keptInTriage`, `setupNeeded`, `stopped` |
| (handler, join) | none: handlers only open the maintainer's forms, and there is no join | `failed` (engine), when an agent state fails |

## Goals

- `Triage`, "left ready-for-agent" (`readyForAgent`): `PostAgentBrief` or `Override`.
- `Triage`, "left ready-for-human" (`readyForHuman`): `PostHumanBrief` or `Override`.
- `Triage`, "left needs-info" (`infoRequested`): `PostTriageNotes` or `Override`.
- `Triage`, "left needs-triage" (`keptInTriage`): `KeepInTriage` or `Override`.
- `Triage`, "closed as wontfix" (`wontfix`): `CloseItem` or `Override`.
- `Triage`, "the list asked for was shown" (`listed`): `ListReady` or `ShowAttention`.
- `Triage`, "the label mapping is missing and the maintainer was told to set it up" (`setupNeeded`): `Configure`.
- `Triage`, "the maintainer declined a question" (`stopped`): `Interpret`, `OpenItem`, `Evaluate`, `VerifyClaim`, `ShapeRequest` or `Override`.
- `Triage`, "a step of the triage agent failed" (`failed`), "failed its check three times" (`checkFailed`), "ran out of time" (`timedOut`): any agent state.
- `Configure`: "a label for each of the seven roles", `ReadConfig` and `CheckMapping`; "the maintainer was told", `TellSetup`.
- `Interpret`: "route, with the item named", `InterpretRequest` and `RouteRequest`; "declined to rephrase", `AskRephrase`.
- `ShowAttention`: "itemNumber names a listed item", `PickItem`; "the list was shown and nothing was picked", `ListAttention` and `NothingPicked`.
- `OpenItem`: "item.json holds the full item", `ReadItem`; "currentState is one state role or none", `CheckStateRoles` or `SettleStateRole`; "for triage or for an override", `TriageCleared` and `OverrideCleared`; "declined to settle", `SettleStateRole`.
- `Evaluate`: "on a recommendation", `ResumeNotes`, `GatherContext` and `Recommend`; "a category and a state chosen by the maintainer" or "declined to direct", `Direct`.
- `VerifyClaim`: "confirmed", `ReproduceBug` or `ConfirmDiff` with `CheckVerification`; "needs no verification", `ChooseVerification`; "directed to go on", "to an outcome now" or "declined", `RedirectClaim`.
- `ShapeRequest`: "no question is open", `CheckShape` or `GrillRound`; "ended the grilling" or "declined a round", `AnswerRound`; "direction.state is the state to apply", `Direct`, `RedirectClaim` or `AnswerRound`.
- `CloseItem`: "naming the existing implementation", `CloseImplemented`; "explaining a rejected bug", `RejectBug`; "linking the record of a rejected enhancement", `RejectEnhancement`.
- `Override`: "carries requestedState as its only state role", `ApplyOverride`; "wants an agent brief written first", `AskBrief`; "declined", `AskUnusual`, `ConfirmOverride` or `AskBrief`.
