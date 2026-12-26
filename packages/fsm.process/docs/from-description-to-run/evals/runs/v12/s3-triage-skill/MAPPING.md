# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "Move issues and external PRs through a state machine of triage roles, categorise, verify, grill if needed, and write agent-ready briefs." | `Triage/Triage` (the root) | the process as a whole |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Triage/ReadSetup` | agent work, checked; end `setupNeeded` |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Triage/ReadRequest` | agent work, checked |
| (engine) a request fitting none of the four examples is asked about | `Triage/ChooseAction` | a person's step |
| "What's ready for agents to pick up?" | `Triage/ListReady` | agent work |
| "Query the issue tracker and present three buckets, oldest first" | `Triage/ListAttention` | agent work |
| "Show counts and a one-line summary per item." | `Triage/ListAttention` | agent work |
| "Let the maintainer pick." | `Triage/PickItem` | a person's step |
| "Resolve a bare `#42` to an issue or PR per the tracker config." | `Triage/ResolveItem` | agent work, then routed by the check |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Triage/SettleConflict` | a person's step |
| "an unlabeled issue normally goes to `needs-triage` first" | `Triage/OpenEvaluation` | agent work (also a `needs-info` item the reporter answered) |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes so you don't re-ask resolved questions." | `Triage/GatherContext` | agent work |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area." | `Triage/GatherContext` | agent work |
| "search for an existing implementation of the requested behavior by domain concept (not just the request's wording), and report where you looked." | `Triage/GatherContext`, `Triage/Recommend` | agent work |
| "read `.out-of-scope/*.md` and surface any that resembles this request." | `Triage/GatherContext` | agent work |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Triage/Recommend` | agent work |
| "Wait for direction." | `Triage/Direct` | a person's step (a wait) |
| "Before any grilling, check that the claim holds up." | `Triage/Verify` | agent work (reproduce a bug, run a PR's tests) |
| "If the request needs fleshing out" | `Triage/NeedsGrilling` | a decision |
| "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land." | `Triage/AskRound`, `Triage/AnswerRound` | agent work and a person's step, in a loop |
| (engine) after verification and grilling the maintainer settles the outcome (**Apply the outcome:**) | `Triage/ChooseOutcome` | a person's step |
| "flag transitions that look unusual and ask before proceeding." | `Triage/CheckTransition`, `Triage/ConfirmTransition` | a decision, then a person's step |
| (engine) a router for "**Apply the outcome:**" | `Triage/RouteOutcome` | a decision |
| "`ready-for-agent`: post an agent brief comment" | `Triage/PostAgentBrief` | agent work |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Triage/PostHumanBrief` | agent work |
| "`needs-info`: post triage notes (template below)." | `Triage/PostTriageNotes` | agent work |
| "**Already implemented**: the change already exists in the codebase. Point to where it lives; do **not** write to `.out-of-scope/`" | `Triage/CloseImplemented` | agent work |
| "**Rejected (bug)**: give a polite explanation, then close." | `Triage/CloseRejectedBug` | agent work |
| "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close" | `Triage/CloseRejectedEnhancement` | agent work |
| "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Triage/ApplyNeedsTriage` | agent work |
| "Confirm what you're about to do (role changes, comment, close), then act." | `Triage/PrepareOverride`, `Triage/ConfirmOverride` | agent work, then a person's step |
| "trust them and apply the role directly." | `Triage/ApplyRoleOnly`, `Triage/RouteOutcome` | agent work after the one confirmation |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Triage/ConfirmOverride` | a person's step (no brief goes to `ApplyRoleOnly`) |

## Moved or left out

| source | where and why |
| --- | --- |
| "disable-model-invocation: true" | out of scope: it says how the skill is invoked, not a step of the process |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer:" | a requirement on every state that posts (`PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseImplemented`, `CloseRejectedBug`, `CloseRejectedEnhancement`, `ApplyNeedsTriage`, and overrides through them) |
| "[AGENT-BRIEF.md](AGENT-BRIEF.md): how to write durable agent briefs" | a run parameter (`agentBriefDoc`), read by the brief states |
| "[OUT-OF-SCOPE.md](OUT-OF-SCOPE.md): how the `.out-of-scope/` knowledge base works" | a run parameter (`outOfScopeDoc`), read by `CloseRejectedEnhancement` |
| "These are canonical role names. The actual label strings used in the issue tracker may differ." | `ReadSetup` reads the mapping; the writing states use it |
| "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`." | a requirement on `ListAttention`'s listing |
| "This filter is discovery-only; an explicitly named PR is always triaged regardless of author." | `ResolveItem` takes any named PR |
| "`needs-info` returns to `needs-triage` once the reporter replies." | moved across runs: the run ends at `needsInfo`; a later run lists the item (`ListAttention`) and `OpenEvaluation` sets needs-triage |
| "Skip grilling." | the override route goes from `ResolveItem` to `PrepareOverride`, never to `AskRound` |
| "present an updated picture before continuing. Don't re-ask resolved questions." | `GatherContext` reads prior notes, `Recommend` presents them, `AskRound` does not repeat resolved questions |
| "A confirmed verification makes a much stronger agent brief." | `PostAgentBrief` reads the verification; no state of its own |

## Done when

| done when (the state's outcome, in short) | checking state |
| --- | --- |
| the mapping holds every role's label, or is missing | `ReadSetup` |
| the request names one of four actions, or is unclear | `ReadRequest` |
| every ready-for-agent item is listed | `ListReady` |
| three buckets, oldest first, with counts | `ListAttention` |
| the item and its roles are read, or the number names nothing | `ResolveItem` |
| the item carries its starting role | `OpenEvaluation` |
| the context holds content, redundancy check and prior rejections | `GatherContext` |
| one category, one state role, reasoning | `Recommend` |
| a verification result with a report | `Verify` |
| the next round, or in shape | `AskRound` |
| the planned actions, nothing changed | `PrepareOverride` |
| ready-for-agent is the only state role | `ApplyRoleOnly` |
| brief posted with disclaimer, roles applied | `PostAgentBrief` |
| brief with why not delegable, roles applied | `PostHumanBrief` |
| notes posted, needs-info applied | `PostTriageNotes` |
| commented, closed, `.out-of-scope/` unchanged | `CloseImplemented` |
| explained and closed | `CloseRejectedBug` |
| file written, linked, closed | `CloseRejectedEnhancement` |
| needs-triage applied | `ApplyNeedsTriage` |

## Otherwise

| row | route |
| --- | --- |
| the label mapping is missing | `ReadSetup` `setupNeeded` to the `setupNeeded` end |
| the request fits no action | `requestUnclear` to `ChooseAction` |
| all three buckets empty, or nothing picked | `listed` end |
| the number names nothing | `notFound` end |
| conflicting state roles | `SettleConflict`; declined ends `declined` |
| the maintainer stops at any question | `declined` (from `ChooseAction`, `SettleConflict`, `Direct`, `AnswerRound`, `ChooseOutcome`, `ConfirmTransition`, `ConfirmOverride`); `PickItem` declined is `listed` |
| an agent result fails its check | `revise` back to the same state; `checkFailed` on the third |
| the work fails or runs out of time | `failed`, `timedOut` ends |
| a form answer no rule takes | asked again (re-ask) |

## Ends

| end | required on every route in |
| --- | --- |
| `readyForAgent` | the item carries ready-for-agent as its only state role and one category role; an agent brief comment is posted unless the maintainer's override declined it; when the run wrote files in the repository, status names those the maintainer has to commit |
| `readyForHuman` | the item carries ready-for-human as its only state role and one category role, and a comment holds the brief with why the work can't be delegated; when the run wrote files in the repository, status names those the maintainer has to commit |
| `needsInfo` | the item carries needs-info as its only state role and one category role, and a comment holds the triage notes with the questions to the reporter; when the run wrote files in the repository, status names those the maintainer has to commit |
| `needsTriage` | the item carries needs-triage as its only state role and one category role; when the run wrote files in the repository, status names those the maintainer has to commit |
| `wontfix` | the item is closed, carries wontfix as its only state role and one category role, and a comment says why: where the change lives, a polite explanation, or a link to the .out-of-scope/ file by its path; when the run wrote files in the repository, status names those the maintainer has to commit |
| `listed` | listing holds what the maintainer asked to see (the three buckets, or what is ready for agents) and no item was picked |
| `setupNeeded` | the label mapping is missing and the user is told to run /setup-matt-pocock-skills |
| `notFound` | request.item names no issue or PR in the tracker, status says so, and nothing was changed |
| `declined` | status names the step at which the maintainer stopped, and no outcome was applied to the item; when the run wrote files in the repository, status names those the maintainer has to commit |
| `failed` | the work failed (engine) |
| `checkFailed` | a step failed its check three times in all |
| `timedOut` | a step ran out of time (engine) |

## Loops

| loop | bound |
| --- | --- |
| `PickItem` on to `ResolveItem` (a needs-info item the reporter answered comes back to triage) | none in the source; a person decides |
| `AnswerRound` back to `AskRound` | unbounded: the maintainer may end the grilling or decline |
| `ConfirmTransition` `refused` back to `ChooseOutcome` | unbounded: the maintainer may decline |
| `revise` on each agent state | bounded: 3 attempts, then `checkFailed` |
| re-ask of a form | unbounded: the person may decline |

## Outside resources

| resource | fake |
| --- | --- |
| issue-tracker | a script standing in for the tracker's command-line tool, answering in its output format from a state folder of issues and PRs (labels, comments, authors, dates, diffs) and logging every call |
| issue-tracker-config | a config file in the fixture folder, with variants with and without the PR surface and the label mapping |
| codebase | a plain git repository with a small program and tests, and a branch holding each PR's change |
| out-of-scope-knowledge-base | a .out-of-scope/ folder of markdown files in the fixture repository |
| glossary-and-adrs | GLOSSARY.md and an ADR folder in the fixture repository |
| agent-brief-reference | a short AGENT-BRIEF.md in the fixture folder |
| out-of-scope-reference | a short OUT-OF-SCOPE.md in the fixture folder |
| setup-skill | none needed: the run only mentions it |
| grilling-and-domain-modeling-skills | two short skill files in the fixture folder that the agent reads in place of the installed skills, and a variant without them |

## Conflicts

| sources | order chosen |
| --- | --- |
| "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." / "Confirm what you're about to do (role changes, comment, close), then act." | "Apply the role directly" against "confirm what you're about to do, then act": the confirmation comes first, in ConfirmOverride, then the role is applied; "directly" means without the full triage and grilling. |
| "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." / "flag transitions that look unusual and ask before proceeding." | "Trust them" against "flag transitions that look unusual and ask before proceeding": both hold; the flag is shown within the override's single confirmation, ConfirmOverride, and a yes applies it. |
| "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly." / "If state roles conflict, flag it and ask the maintainer before doing anything else." | An override of an item with conflicting state roles: the conflict is asked first, since it comes "before doing anything else"; nothing is changed before the answer, and the item ends with one state role. |
| "If found, it's an already-implemented `wontfix` (step 5)." / "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary relevant to the request (including whether it's already implemented)." / "Wait for direction." | An already implemented request goes to step 5, yet the recommendation says whether it is already implemented and waits for direction: Recommend and Direct come first; if the maintainer agrees, the verification and the grilling are skipped, else the normal triage continues. |
| "`ready-for-agent`: post an agent brief comment" / "`ready-for-agent` means a brief is attached and an agent should take the next step on the diff; `ready-for-human` means it's ready for a human to merge." / "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | ready-for-agent comes with a brief, yet an override to it asks whether to write one: the override rule wins for overrides, so it may end readyForAgent without a brief; the full triage always posts one. |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `ChooseAction`, `PickItem`, `SettleConflict`, `Direct`, `AnswerRound`, `ChooseOutcome`, `ConfirmTransition`, `ConfirmOverride` | `attentionChosen` (`ChooseAction`), `readyListChosen` (`ChooseAction`), `itemChosen` (`ChooseAction`), `declined`, `itemPicked` (`PickItem`), `listed` (`PickItem`), `triageSettled` (`SettleConflict`), `overrideSettled` (`SettleConflict`), `continued` (`Direct`), `outcomeGiven` (`Direct`), `answered` (`AnswerRound`), `grillingEnded` (`AnswerRound`), `chosen` (`ChooseOutcome`), `confirmed`, `refused` (`ConfirmTransition`), `roleOnlyConfirmed` (`ConfirmOverride`) |
| triage agent (does the work; its results are sent by the check) | `ReadSetup`, `ReadRequest`, `ListReady`, `ListAttention`, `ResolveItem`, `OpenEvaluation`, `GatherContext`, `Recommend`, `Verify`, `AskRound`, `PrepareOverride`, `ApplyRoleOnly`, `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseImplemented`, `CloseRejectedBug`, `CloseRejectedEnhancement`, `ApplyNeedsTriage` | none of its own |
| reporter (out of run) | none | none |
| AFK agent (out of run) | none | none |
| human implementer / merger (out of run) | none | none |
| (check, decision, clock) | `ReadSetup`, `ReadRequest`, `ListReady`, `ListAttention`, `ResolveItem`, `OpenEvaluation`, `GatherContext`, `Recommend`, `Verify`, `NeedsGrilling`, `AskRound`, `CheckTransition`, `PrepareOverride`, `ApplyRoleOnly`, `RouteOutcome`, `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseImplemented`, `CloseRejectedBug`, `CloseRejectedEnhancement`, `ApplyNeedsTriage` | `setupRead` (`ReadSetup`), `setupNeeded` (`ReadSetup`), `revise`, `checkFailed`, `timedOut`, `attentionAsked` (`ReadRequest`), `readyListAsked` (`ReadRequest`), `itemAsked` (`ReadRequest`), `requestUnclear` (`ReadRequest`), `listed` (`ListReady`), `listed` (`ListAttention`), `attentionListed` (`ListAttention`), `notFound` (`ResolveItem`), `conflictFound` (`ResolveItem`), `overrideAsked` (`ResolveItem`), `roleDue` (`ResolveItem`), `resolved` (`ResolveItem`), `triageRequested` (`OpenEvaluation`), `gathered` (`GatherContext`), `recommended` (`Recommend`), `verified` (`Verify`), `grillingDue` (`NeedsGrilling`), `grillingNotDue` (`NeedsGrilling`), `roundAsked` (`AskRound`), `shaped` (`AskRound`), `usual` (`CheckTransition`), `unusual` (`CheckTransition`), `prepared` (`PrepareOverride`), `readyForAgent`, `agentBriefDue` (`RouteOutcome`), `humanBriefDue` (`RouteOutcome`), `notesDue` (`RouteOutcome`), `implementedCloseDue` (`RouteOutcome`), `bugCloseDue` (`RouteOutcome`), `enhancementCloseDue` (`RouteOutcome`), `evaluationDue` (`RouteOutcome`), `readyForHuman` (`PostHumanBrief`), `needsInfo` (`PostTriageNotes`), `wontfix`, `needsTriage` (`ApplyNeedsTriage`) |
| (handler, join) | `ReadSetup`, `ReadRequest`, `ListReady`, `ListAttention`, `ResolveItem`, `OpenEvaluation`, `GatherContext`, `Recommend`, `Verify`, `AskRound`, `PrepareOverride`, `ApplyRoleOnly`, `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `CloseImplemented`, `CloseRejectedBug`, `CloseRejectedEnhancement`, `ApplyNeedsTriage` | `failed` |

## Goals

- `Triage`'s outcome, "the named item carries the settled state role with one category role, its comment posted, the item closed when wontfix":
  - `readyForAgent`: `PostAgentBrief`, or `ApplyRoleOnly` for an override without a brief.
  - `readyForHuman`: `PostHumanBrief`.
  - `needsInfo`: `PostTriageNotes`.
  - `needsTriage`: `ApplyNeedsTriage`.
  - `wontfix`: `CloseImplemented`, `CloseRejectedBug`, `CloseRejectedEnhancement`.
- "Else the run ended having shown what was asked": `listed`, from `ListReady`, `ListAttention`, `PickItem`.
- "or said why nothing was applied": `setupNeeded` (`ReadSetup`), `notFound` (`ResolveItem`), `declined` (the maintainer's forms).
- Engine ends: `failed` (any agent state), `checkFailed` (any agent state, third failed check), `timedOut` (any agent state).
