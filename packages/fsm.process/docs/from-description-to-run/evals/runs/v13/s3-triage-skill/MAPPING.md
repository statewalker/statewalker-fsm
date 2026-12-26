# MAPPING

The Draw stage failed, so no process library exists. This maps the source to the **model** (states, ends, loops) and the plan's phases (`Intake`, `Decide`, `Apply`). Nothing here has been checked against a chart, and there are no event keys.

## Stages

| source | state | kind |
| --- | --- | --- |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | `Intake/CheckSetup` | a decision |
| "Interpret the request and act" | `Intake/InterpretRequest`, `Intake/RouteRequest` | agent work, then a decision |
| (engine) "Interpret the request and act": a query such as "What's ready for agents to pick up?" | `Intake/AnswerQuery` | agent work |
| "Query the issue tracker and present three buckets, oldest first" (with "include external PRs in these buckets and tag each line `[PR]` or `[issue]`" "Discovery surfaces only *external* PRs (the tracker config defines who counts as external), so a collaborator's in-flight PR is not triage work. This filter is discovery-only; an explicitly named PR is always triaged regardless of author" "Show counts and a one-line summary per item") | `Intake/ListAttention` | agent work |
| "Let the maintainer pick" | `Intake/PickItem` | a person's step |
| "Resolve a bare `#42` to an issue or PR per the tracker config" | `Intake/ResolveItem` | agent work |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `Intake/CheckRoleConflict`, `Intake/SettleConflict` | a decision, then a person's step |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" "Parse any prior triage notes so you don't re-ask resolved questions" "Explore the codebase using the project's domain glossary, respecting ADRs in the area" "**redundancy**: search for an existing implementation of the requested behavior by domain concept (not just the request's wording), and report where you looked" "**prior rejection**: read `.out-of-scope/*.md` and surface any that resembles this request" "If prior triage notes exist on the issue or PR, read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing" | `Decide/GatherContext` | agent work |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary relevant to the request (including whether it's already implemented)" | `Decide/Recommend` | agent work |
| "Wait for direction" | `Decide/Direct` | a person's step |
| "Before any grilling, check that the claim holds up" "For a bug, reproduce it from the reporter's steps" "For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands" "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" | `Decide/VerifyClaim` | agent work |
| "If the request needs fleshing out" | `Decide/DecideGrilling` | a decision |
| "grill it into shape a round of questions at a time" "sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" "call the Skill tool twice, for "grilling" and "domain-modeling"" | `Decide/Grill`, `Decide/AnswerRound` | agent work and a person's step (loop) |
| "**Apply the outcome:**" | `Decide/ChooseOutcome`, `Apply/RouteOutcome` | a person's step, then a decision |
| "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly" "Skip grilling" | `Decide/PrepareOverride` | agent work |
| "Confirm what you're about to do (role changes, comment, close), then act" "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `Decide/ConfirmOverride` | a person's step |
| "`ready-for-agent`: post an agent brief comment" | `Apply/PostAgentBrief` | agent work |
| "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly" | `Apply/ApplyReadyForAgent` | agent work |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated (judgment calls, external access, design decisions, manual testing)" | `Apply/PostHumanBrief` | agent work |
| "`needs-info`: post triage notes (template below)" "Capture everything resolved during grilling under "established so far" so the work isn't lost" "Questions must be specific and actionable, not "please provide more info"" | `Apply/PostTriageNotes` | agent work |
| "For `wontfix`, close the issue, with the comment depending on *why*" "**Already implemented**: the change already exists in the codebase. Point to where it lives; do **not** write to `.out-of-scope/`" "**Rejected (bug)**: give a polite explanation, then close" "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close" | `Apply/CloseWontfix` | agent work |
| "`needs-triage`: apply the role. Optional comment if there's partial progress" | `Apply/ApplyNeedsTriage` | agent work |
| "`needs-info`: waiting on reporter for more information" "`needs-info` returns to `needs-triage` once the reporter replies" | moved: the reply is taken up by a later `/triage` request | a wait, out of scope of one run (the reporter is out of run) |
| "an unlabeled issue normally goes to `needs-triage` first; from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`" | moved: `needs-triage` is treated as the session state; the tracker changes only when the outcome is applied | a rule (answer `states:needs-triage-first:GatherContext`) |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | `Apply/PostAgentBrief`, `Apply/PostHumanBrief`, `Apply/PostTriageNotes`, `Apply/CloseWontfix`, `Apply/ApplyNeedsTriage`, `Decide/ConfirmOverride` | a rule on every comment |
| "Don't re-ask resolved questions" | `Decide/GatherContext`, `Decide/Grill` | a rule |
| "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding" | `Decide/Recommend`, `Decide/Direct`, `Decide/ChooseOutcome`, `Decide/PrepareOverride`, `Decide/ConfirmOverride` | a rule: unusual transitions are flagged |
| "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs" "[OUT-OF-SCOPE.md](OUT-OF-SCOPE.md): how the `.out-of-scope/` knowledge base works" | out of scope: the two references are not given with the source; read at run time from a path | context |
| "`/setup-matt-pocock-skills`" | out of scope: the user runs the setup skill; the run only tells them to | context |
| "A confirmed verification makes a much stronger agent brief" | `Decide/VerifyClaim` | context |
| "Move issues and external PRs through a state machine of triage roles" | the whole process `Triage`: phases `Intake`, `Decide`, `Apply` | context |

## Done when

| done when | checking state |
| --- | --- |
| CheckSetup: The route is taken on labelMapping: given, or not given. | `Intake/CheckSetup` |
| InterpretRequest: intent is attention, query, triage or override; when the request does not say clearly what is wanted, intent is attention; when triage or override, itemRef names the issue or PR; when override, targetRole is one of the five state roles. | `Intake/InterpretRequest` |
| RouteRequest: The route is taken on intent: attention, query, triage or override. | `Intake/RouteRequest` |
| AnswerQuery: The list shown to the maintainer holds the issues and PRs the request asks for. | `Intake/AnswerQuery` |
| ListAttention: The attention list holds three buckets (unlabeled; needs-triage; needs-info with reporter activity since the last triage notes), each oldest first, with its count and a one-line summary per item; when the tracker config puts PRs in scope, it includes external PRs only and tags each line [PR] or [issue]. | `Intake/ListAttention` |
| PickItem: itemRef names one item of the list and intent is triage. | `Intake/PickItem` |
| ResolveItem: item holds its number, its kind (issue or PR), its category roles and its state roles, as canonical role names, and, when it is a PR, whether the tracker config treats external PRs as a request surface (the PR's author does not matter); or item says the tracker has no such number. | `Intake/ResolveItem` |
| CheckRoleConflict: The route is taken on the number of item.stateRoles (more than 1 is a conflict) and on intent. | `Intake/CheckRoleConflict` |
| SettleConflict: currentRole is the one state role the maintainer says holds. | `Intake/SettleConflict` |
| GatherContext: The context holds what the body, comments, labels, author and dates say (for a PR, the diff too), a codebase summary in the project's domain glossary, whether the requested behaviour is already implemented, where that was looked for and, when found, where it lives, and each .out-of-scope entry that resembles the request; when prior triage notes exist, it holds the resolved questions, which outstanding ones the reporter has answered, and the updated picture. | `Decide/GatherContext` |
| Recommend: The recommendation holds one category role, one state role, the reasoning and a brief codebase summary saying whether the request is already implemented; when it is, the state role is wontfix with the reason already implemented, where it was looked for and where the implementation lives; when the skill does not list the transition, it is flagged as unusual; when prior triage notes exist, it presents the updated picture. | `Decide/Recommend` |
| Direct: direction is goOn or applyNow; when applyNow, outcome holds one category role, one state role and, for wontfix, the reason (already implemented or rejected). | `Decide/Direct` |
| VerifyClaim: verification.result is confirmed, failed or insufficientDetail, with a report of what happened; when confirmed, it names the code path; verification.needsGrilling is true or false: whether the request needs fleshing out; the updated recommendation holds one category role and one state role. | `Decide/VerifyClaim` |
| DecideGrilling: The route is taken on verification.needsGrilling: true or false. | `Decide/DecideGrilling` |
| Grill: The grilling record holds every decision made so far, and either the next round of questions, none of them already resolved, or no open question; when no question is open, the updated recommendation holds one category role and one state role; when a decision sharpens a domain term or an architectural choice, GLOSSARY.md or an ADR holds it in the working copy, and the record names the file changed. | `Decide/Grill` |
| AnswerRound: The answers to the round's questions are recorded. | `Decide/AnswerRound` |
| ChooseOutcome: outcome holds one category role, one state role and, for wontfix, the reason (already implemented or rejected). | `Decide/ChooseOutcome` |
| PrepareOverride: The plan names the role changes, ending with targetRole as the one state role and one category role, and the comment and the close when there is one; for wontfix it names the reason (already implemented or rejected), or says it cannot be inferred; when the skill does not list the transition, it is flagged as unusual. | `Decide/PrepareOverride` |
| ConfirmOverride: The plan is confirmed: outcome holds one category role, its state role and, for wontfix, the reason (already implemented or rejected); when the state role is ready-for-agent, briefWanted is true or false. | `Decide/ConfirmOverride` |
| RouteOutcome: The route is taken on outcome.stateRole (one of the five state roles) and, for ready-for-agent by override, on briefWanted. | `Apply/RouteOutcome` |
| PostAgentBrief: The item carries an agent brief comment that starts with the AI disclaimer, and exactly one category role and the one state role ready-for-agent; when grilling changed GLOSSARY.md or an ADR, the maintainer is told which files to commit. | `Apply/PostAgentBrief` |
| ApplyReadyForAgent: The item carries exactly one category role and the one state role ready-for-agent. | `Apply/ApplyReadyForAgent` |
| PostHumanBrief: The item carries a comment that starts with the AI disclaimer, has an agent brief's structure and notes why the work can't be delegated, and exactly one category role and the one state role ready-for-human; when grilling changed GLOSSARY.md or an ADR, the maintainer is told which files to commit. | `Apply/PostHumanBrief` |
| PostTriageNotes: The item carries a triage notes comment that starts with the AI disclaimer, lists what is established so far (when there was grilling, everything it resolved) and asks the reporter specific, actionable questions, and exactly one category role and the one state role needs-info; when grilling changed GLOSSARY.md or an ADR, the maintainer is told which files to commit. | `Apply/PostTriageNotes` |
| CloseWontfix: The item is closed and carries exactly one category role, the one state role wontfix and a comment that starts with the AI disclaimer; when already implemented, the comment points to where the change lives and nothing is written to .out-of-scope/; when a rejected bug, the comment is a polite explanation; when a rejected enhancement, .out-of-scope/ holds the rejection in the working copy, the comment links to it, and the maintainer is told that the link resolves only once the file is pushed; when the run changed files in the repository, the maintainer is told which to commit. | `Apply/CloseWontfix` |
| ApplyNeedsTriage: The item carries exactly one category role and the one state role needs-triage; when a comment is posted, it starts with the AI disclaimer; when grilling changed GLOSSARY.md or an ADR, the maintainer is told which files to commit. | `Apply/ApplyNeedsTriage` |

## Otherwise

| state | otherwise / route |
| --- | --- |
| `Intake/CheckSetup` | labelMapping is not given → setupNeeded; labelMapping is given → InterpretRequest |
| `Intake/InterpretRequest` | intent is set → RouteRequest; its check failed, up to 3 tries in all → InterpretRequest |
| `Intake/RouteRequest` | intent is attention → ListAttention; intent is query → AnswerQuery; intent is triage or override → ResolveItem |
| `Intake/AnswerQuery` | the list is shown → listed; its check failed, up to 3 tries in all → AnswerQuery |
| `Intake/ListAttention` | the list holds an item → PickItem; every bucket is empty → listed; its check failed, up to 3 tries in all → ListAttention |
| `Intake/PickItem` | an item was picked → ResolveItem; declined → listed |
| `Intake/ResolveItem` | the item is an issue, or a PR and the tracker config covers PRs → CheckRoleConflict; the item is a PR and the tracker config does not cover PRs → prsNotCovered; the tracker has no such number → itemNotFound; its check failed, up to 3 tries in all → ResolveItem |
| `Intake/CheckRoleConflict` | item.stateRoles has more than one role → SettleConflict; item.stateRoles has at most one role and intent is triage → GatherContext; item.stateRoles has at most one role and intent is override → PrepareOverride |
| `Intake/SettleConflict` | a role was chosen and intent is triage → GatherContext; a role was chosen and intent is override → PrepareOverride; declined → stopped |
| `Decide/GatherContext` | the context passed its check → Recommend; its check failed, up to 3 tries in all → GatherContext |
| `Decide/Recommend` | the recommendation passed its check → Direct; its check failed, up to 3 tries in all → Recommend |
| `Decide/Direct` | direction is goOn → VerifyClaim; direction is applyNow → RouteOutcome; declined → stopped |
| `Decide/VerifyClaim` | the verification report passed its check → DecideGrilling; its check failed, up to 3 tries in all → VerifyClaim |
| `Decide/DecideGrilling` | verification.needsGrilling is true → Grill; verification.needsGrilling is false → ChooseOutcome |
| `Decide/Grill` | the record holds a round of open questions → AnswerRound; the record holds no open question → ChooseOutcome; its check failed, up to 3 tries in all → Grill |
| `Decide/AnswerRound` | answered → Grill; declined → stopped |
| `Decide/ChooseOutcome` | an outcome was chosen → RouteOutcome; declined → stopped |
| `Decide/PrepareOverride` | the plan passed its check → ConfirmOverride; its check failed, up to 3 tries in all → PrepareOverride |
| `Decide/ConfirmOverride` | confirmed → RouteOutcome; declined → stopped |
| `Apply/RouteOutcome` | outcome.stateRole is ready-for-agent, and intent is triage or briefWanted is true → PostAgentBrief; outcome.stateRole is ready-for-agent, intent is override and briefWanted is false → ApplyReadyForAgent; outcome.stateRole is ready-for-human → PostHumanBrief; outcome.stateRole is needs-info → PostTriageNotes; outcome.stateRole is wontfix → CloseWontfix; outcome.stateRole is needs-triage → ApplyNeedsTriage |
| `Apply/PostAgentBrief` | the brief is posted and the roles are applied → readyForAgent; its check failed, up to 3 tries in all → PostAgentBrief |
| `Apply/ApplyReadyForAgent` | the roles are applied → readyForAgent; its check failed, up to 3 tries in all → ApplyReadyForAgent |
| `Apply/PostHumanBrief` | the brief is posted and the roles are applied → readyForHuman; its check failed, up to 3 tries in all → PostHumanBrief |
| `Apply/PostTriageNotes` | the notes are posted and the roles are applied → needsInfo; its check failed, up to 3 tries in all → PostTriageNotes |
| `Apply/CloseWontfix` | the item is commented, labelled and closed → wontfix; its check failed, up to 3 tries in all → CloseWontfix |
| `Apply/ApplyNeedsTriage` | the roles are applied → needsTriage; its check failed, up to 3 tries in all → ApplyNeedsTriage |

## Ends

| end | what the source requires on every route in | routes in |
| --- | --- | --- |
| `readyForAgent` | The item carries exactly one category role and the one state role ready-for-agent; an agent brief comment is posted, except when an override's maintainer wanted none | `Apply/PostAgentBrief`, `Apply/ApplyReadyForAgent` |
| `readyForHuman` | The item carries exactly one category role, the one state role ready-for-human and a brief noting why the work can't be delegated | `Apply/PostHumanBrief` |
| `needsInfo` | The item carries exactly one category role, the one state role needs-info and triage notes with questions for the reporter | `Apply/PostTriageNotes` |
| `wontfix` | The item is closed with exactly one category role, the one state role wontfix and a comment that fits the reason; .out-of-scope/ holds the rejection in the working copy when, and only when, an enhancement was rejected | `Apply/CloseWontfix` |
| `needsTriage` | The item carries exactly one category role and the one state role needs-triage | `Apply/ApplyNeedsTriage` |
| `listed` | The list asked for was shown to the maintainer, no item was picked, and the run changed nothing on the tracker | `Intake/AnswerQuery`, `Intake/ListAttention`, `Intake/PickItem` |
| `setupNeeded` | The maintainer was told to run /setup-matt-pocock-skills, and the run changed nothing on the tracker | `Intake/CheckSetup` |
| `itemNotFound` | The maintainer was told the tracker has no such number, and the run changed nothing on the tracker | `Intake/ResolveItem` |
| `prsNotCovered` | The maintainer was told that the tracker config does not cover PRs, and the run changed nothing on the tracker | `Intake/ResolveItem` |
| `stopped` | status names the state at which the maintainer declined and, when grilling changed GLOSSARY.md or an ADR, the files changed; the run changed nothing on the tracker | `Intake/SettleConflict`, `Decide/Direct`, `Decide/AnswerRound`, `Decide/ChooseOutcome`, `Decide/ConfirmOverride` |

## Loops

| loop | bound |
| --- | --- |
| `Intake/PickItem` back to `Intake/ResolveItem`: "`needs-info` returns to `needs-triage` once the reporter replies" | none (a person ends it) |
| `Decide/AnswerRound` back to `Decide/Grill`: "grill it into shape a round of questions at a time" | none (a person ends it) |
| every agent state back to itself when its check fails | 3 tries in all (answer `states:bound:agentChecks`); the model names no end for a third failure |

## Outside resources

| outside resource | fake |
| --- | --- |
| issue tracker | a script standing in for the tracker's CLI, answering in the CLI's output format, with issues, PRs, diffs and labels in a state folder and every call logged |
| issue-tracker config | a folder holding the config files, with variants for PRs in scope, PRs out of scope and no label mapping |
| agent brief reference (AGENT-BRIEF.md) | a folder holding a stand-in file |
| out-of-scope reference (OUT-OF-SCOPE.md) | a folder holding a stand-in file |
| setup skill (/setup-matt-pocock-skills) | none needed: the test reads the message to the user |
| codebase | a plain git repository with source, tests, GLOSSARY.md and ADRs, with a branch for a PR's diff |
| .out-of-scope/ knowledge base | a .out-of-scope/ folder of markdown files inside the fake git repository |
| grilling and domain-modeling skills | two short stand-in skill files in a folder, with scripted maintainer answers |

## Conflicts

| conflict | order chosen |
| --- | --- |
| I4, I37 | Settled by gap:conflict:I4+I37: neither overrides the other. I4 decides whether PRs are covered at all; I37 lifts only the author filter. Where PRs are in scope, a named PR is triaged whoever wrote it and the attention list shows only external ones; where they are not, the maintainer is told the config does not cover PRs and the run ends (prsNotCovered). |
| I45, I48, I49 | Settled by gap:conflict:I45+I48+I49: the already-implemented wontfix is recommended, saying where it was looked for and where the implementation lives, and waits for direction. If the maintainer agrees, it is applied at once without verification or grilling; if not, triage goes on normally. |
| I69, I29, I70 | Settled by gap:conflict:I69+I29+I70: one confirmation that carries any unusual-transition flag, then act, with no grilling or verification. |
| I60, I19, I72 | Settled by gap:conflict:I60+I19+I72: the more specific I72 wins for an override, where the role is applied without a brief if the maintainer declines one; on the full triage path a brief is always posted for ready-for-agent. |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `PickItem`, `SettleConflict`, `Direct`, `AnswerRound`, `ChooseOutcome`, `ConfirmOverride` | no event keys: the charts were not drawn |
| triage agent | `InterpretRequest`, `AnswerQuery`, `ListAttention`, `ResolveItem`, `GatherContext`, `Recommend`, `VerifyClaim`, `Grill`, `PrepareOverride`, `PostAgentBrief`, `ApplyReadyForAgent`, `PostHumanBrief`, `PostTriageNotes`, `CloseWontfix`, `ApplyNeedsTriage` | no event keys: the charts were not drawn |
| reporter (out of run) | | |
| AFK agent (out of run) | | |
| human implementer / merger (out of run, assumed) | | |
| (check, decision, clock) | `CheckSetup`, `RouteRequest`, `CheckRoleConflict`, `DecideGrilling`, `RouteOutcome` | no event keys: the charts were not drawn |

## Goals

- Root `Triage`, "The maintainer's triage request is handled: what was asked for is shown, or the item carries the role the maintainer decided". Ends it can end on: `readyForAgent` (`PostAgentBrief`, `ApplyReadyForAgent`), `readyForHuman` (`PostHumanBrief`), `needsInfo` (`PostTriageNotes`), `wontfix` (`CloseWontfix`), `needsTriage` (`ApplyNeedsTriage`), `listed` (`AnswerQuery`, `ListAttention`, `PickItem`), `setupNeeded` (`CheckSetup`), `itemNotFound` (`ResolveItem`), `prsNotCovered` (`ResolveItem`), `stopped` (`SettleConflict`, `Direct`, `AnswerRound`, `ChooseOutcome`, `ConfirmOverride`). Engine ends (`failed`, `checkFailed`) are not settled: no chart was drawn.
- `Intake`: One covered issue or PR with at most one state role in force is named for triage or override, or the run has ended with nothing changed. Produced by `ResolveItem`, `SettleConflict` (the named item); `AnswerQuery`, `ListAttention` (the list).
- `Decide`: The item has a category role, a state role and, for wontfix, a reason that the maintainer chose or confirmed, not yet applied. Produced by `Direct`, `ChooseOutcome`, `ConfirmOverride`.
- `Apply`: The item carries exactly one category role and the chosen state role, with the comment that state asks for, and is closed when wontfix. Produced by `PostAgentBrief`, `ApplyReadyForAgent`, `PostHumanBrief`, `PostTriageNotes`, `CloseWontfix`, `ApplyNeedsTriage`.
