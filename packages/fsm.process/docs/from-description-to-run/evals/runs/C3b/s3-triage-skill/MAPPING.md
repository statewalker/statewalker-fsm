# MAPPING: triage

Source: `source.md`, the agent skill "triage". One process, `Triage`: one run handles one request of the maintainer. An "item" is an issue or a PR ("**a PR is an issue with attached code**"). The owner's answers are quoted as q1 to q8 from `model/analysis.md`.

The source's *state roles* (`needs-triage`, …) are labels on the item, so data (`currentRole`, `role`); its steps are the chart's states.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CheckMapping` | a decision on the start parameter `labelMapping` |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Intake/InterpretRequest` | agent work |
| (engine) a request that fits none of the four examples, or names an item the tracker lacks; serves "Interpret the request and act" | `Intake/ClarifyRequest` | a person's step, asked until clear (assumed) |
| "What's ready for agents to pick up?" | `Intake/ListReady` | agent work |
| "Query the issue tracker and present three buckets, oldest first" | `Intake/ListAttention` (query), `Intake/PickItem` (sorts, counts and shows) | agent work, a table's write |
| "Show counts and a one-line summary per item. Let the maintainer pick." | `Intake/PickItem` | a person's step |
| "Resolve a bare `#42` to an issue or PR per the tracker config"; "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" | `Intake/ReadItem` | agent work; the resolution needs the tracker, so it is made here, not in `InterpretRequest` |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `Intake/ResolveConflict` | a person's step |
| (engine) the item goes to triage or to the override; serves "Interpret the request and act" | `Intake/RouteItem` | a decision on `targetRole`: an override is a named item with the state role to move it to (`itemNamed` serves both) |
| "**Gather context.**" whole; "check whether the reporter has answered any outstanding questions, and present an updated picture before continuing" | `Evaluation/GatherContext` | agent work |
| "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies" | `Evaluation/GatherContext` (its first act, q8) | agent work on the tracker |
| "**Recommend.** Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … Wait for direction." | `Evaluation/GatherContext` (writes it), `Evaluation/DirectTriage` (shows it, waits) | agent work, a person's step |
| "**Verify the claim.** Before any grilling, check that the claim holds up." | `Evaluation/VerifyClaim` | agent work |
| "**Grill (if needed).** … grill it into shape a round of questions at a time" | `Evaluation/GrillRequest`, `Evaluation/AnswerQuestions` | agent work and a person's step, one visit each per round |
| "flag transitions that look unusual and ask before proceeding" | `Evaluation/SettleOutcome`, `Evaluation/ConfirmOutcome`; on an override `ConfirmOverride` | a decision, a person's step |
| "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act." | `PlanOverride`, `ConfirmOverride` | agent work, a person's step |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `ConfirmOverride`, field `writeBrief` | a person's step |
| "**Apply the outcome:**" with its list | `RouteOutcome` | a decision on `role`, `writeBrief` and whether the claim was verified |
| "`ready-for-agent`: post an agent brief comment"; "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `WriteBrief` | agent work |
| "`needs-info`: post triage notes (template below)" | `WriteTriageNotes` | agent work |
| "For `wontfix`, close the issue, with the comment depending on *why*" | `WriteClosing` (comment and entry), `ApplyOutcome` (close) | agent work |
| "`needs-triage`: apply the role. Optional comment if there's partial progress." | `WriteProgress` | agent work |
| "apply the role", "post …", "then close" | `ApplyOutcome` | agent work, the outside action |

## Rules and contents

| source | carried by |
| --- | --- |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | the four writers' prompts; each checks `comment.md` starts with it (`constants.disclaimer`); `ApplyOutcome` posts it word for word. No state posts an issue |
| "Every triaged issue should carry exactly one category role and one state role" | `ApplyOutcome`: `roleLabels` are exactly the two mapped labels, read back from the tracker |
| "The actual label strings used in the issue tracker may differ" | parameter `labelMapping`, an input of every state that reads or sets labels |
| "`bug`: something is broken", "`enhancement`: new feature or improvement", the five state roles' meanings and their PR readings | prompts of `GatherContext`, `PlanOverride` (categories) and `WriteBrief` (PR readings) |
| the three buckets: "never triaged", "evaluation in progress", "`needs-info` with reporter activity since the last triage notes" | prompt of `ListAttention`; titles in `constants.buckets` |
| "include external PRs in these buckets and tag each line `[PR]` or `[issue]`"; "Discovery surfaces only *external* PRs" | `ListAttention` returns `prsInScope` and `external`, its rule refuses any other PR; `PickItem` writes the tags |
| "an explicitly named PR is always triaged regardless of author" | prompt of `ReadItem`: no author filter there |
| "(a) **redundancy**: search … by domain concept (not just the request's wording), and report where you looked. If found, it's an already-implemented `wontfix`" | `GatherContext`: `searched` not empty, `implementedAt` makes the recommendation `wontfix`, `implemented` |
| "(b) **prior rejection**: read `.out-of-scope/*.md` and surface any that resembles this request" | `GatherContext`: `## Prior rejections` |
| "Parse any prior triage notes so you don't re-ask resolved questions"; "Don't re-ask resolved questions" | `GatherContext`: `## Established`; prompt of `GrillRequest` |
| "Explore the codebase using the project's domain glossary, respecting ADRs in the area" | prompt of `GatherContext` |
| "For a bug, reproduce it from the reporter's steps. For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands" | prompt of `VerifyClaim`; an enhancement issue is checked lightly (q3) |
| "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" | `VerifyClaim`: `verification`, `codePath`, `verification.md`; insufficient detail must propose `needs-info`. Told to the maintainer in `AnswerQuestions`, `ConfirmOutcome` or, when nothing more is asked, `result` (q2) |
| "A confirmed verification makes a much stronger agent brief" | `verification` and `codePath`, inputs of `WriteBrief` |
| "call the Skill tool twice, for "grilling" and "domain-modeling"" | prompt of `GrillRequest`, with how to work without them |
| "sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `GrillRequest` changes them in `repository` and records each change under `## Glossary and ADR changes` |
| "note why it can't be delegated (judgment calls, external access, design decisions, manual testing)" | `WriteBrief`: `humanReasons` from that list, heading `Why this needs a human` |
| the needs-info template; "Questions must be specific and actionable, not "please provide more info"" | prompt and rule of `WriteTriageNotes` |
| "Capture everything resolved during grilling under "established so far"" | `grilling.md` `## Resolved`, kept across rounds, an input of `WriteTriageNotes` |
| "**Already implemented** … Point to where it lives; do **not** write to `.out-of-scope/`" | `WriteClosing`: `livesAt` in the comment, `scopePath` empty |
| "**Rejected (bug)**: give a polite explanation, then close" | `WriteClosing`: `scopePath` empty |
| "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close" | `WriteClosing` drafts `scope-entry.md` and the link; `ApplyOutcome` writes it to the repository, comments, closes last |
| usual transitions: "an unlabeled issue normally goes to `needs-triage` first; from there it moves to `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`. `needs-info` returns to `needs-triage`" | `constants.usual`; keeping the current role is usual too; everything else is flagged |
| "The maintainer can override at any time" | `DirectTriage` and `ConfirmOutcome` take any outcome; an override is a run of its own. `ConfirmOutcome` names the usual next roles, so an unusual one chosen there is not asked about again |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "ask the maintainer before doing anything else" and "trust them and apply the role directly" | the conflict comes first, on an override too (`ReadItem` before `RouteItem`) |
| "trust them and apply the role directly" and "flag transitions that look unusual and ask before proceeding" | one go-ahead in `ConfirmOverride`, the flag a line in its message (q7) |
| "If found, it's an already-implemented `wontfix` (step 5)" and "Wait for direction" | it waits: `DirectTriage` presets `apply`, `wontfix`, `implemented` (q6) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no complete label mapping | `setupNeeded` end, `result` naming `/setup-matt-pocock-skills`; the tracker is not touched |
| nothing needs attention, none picked, or the ready list made | `listed` end, `result` holding the list; no item changed |
| the maintainer declines `ClarifyRequest`, `ResolveConflict`, `DirectTriage`, `ConfirmOutcome` or `ConfirmOverride` | `leftAsIs` end (assumed), `result` naming where; after `GatherContext` the item keeps `needs-triage` (q8) |
| the request is unclear, or the item does not exist | `ClarifyRequest`, then `InterpretRequest` again (loop, ended by the maintainer) |
| grilling, "a round of questions at a time" | `GrillRequest` and `AnswerQuestions` (loop, no maximum, q4), until `shaped`, `reporterNeeded`, or `grillingEnded` when the maintainer declines a round |
| the evidence or the grilling no longer fits the direction, or the transition is unusual | `confirmationNeeded` to `ConfirmOutcome`; otherwise applied without asking again (q2) |
| `ready-for-agent` without a wanted brief, `needs-triage` without verification | `roleOnly`: the role alone, no comment. "Partial progress" reads as: the claim was verified in this run |
| `needs-info`: "waiting on reporter" | `needsInfo` end; the reply starts a new run through the attention list (q1) |
| an agent's output fails its check three times (`ApplyOutcome`: twice, only correcting its record) | `revise` back to the same state, then the `checkFailed` end (engine) |
| an agent cannot work (tracker or repository unreachable) | `failed` end (engine) |
| success | `readyForAgent`, `readyForHuman`, `needsInfo`, `closedWontfix`, `needsTriage` |

## Outside

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker | `tracker` | `fixtures/bin/gh`, items in `.server/items.json` |
| issue-tracker config | `trackerConfig` | `fixtures/docs/issue-tracker.md` |
| label mapping | `labelMapping` | in `cases.json` |
| codebase, with `GLOSSARY.md`, ADRs, `.out-of-scope/` | `repository` | `fixtures/repos/notes` |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md`: referred to, not given | `briefGuide`, `scopeGuide` | `fixtures/docs/`, marked as written for the tests |

## Grouping

`Intake` and `Evaluation` are composites: their states share cells. The override (`PlanOverride`, `ConfirmOverride`) and the application (`RouteOutcome`, the writers, `ApplyOutcome`) stay leaves of the root: they read most of the item's record from outside and share little of their own, so a group would hide nothing (rule D5).

## Out of scope

| source | why |
| --- | --- |
| `name`, `disable-model-invocation: true`, the `/triage` command | the skill's own runtime; a run starts with `request` |
| what the agent, the human implementer or the reporter does next | after the end |
| "Show me anything …" then another item | one item per run (q5) |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `ClarifyRequest`, `PickItem`, `ResolveConflict`, `DirectTriage`, `AnswerQuestions`, `ConfirmOutcome`, `ConfirmOverride` | `clarified`, `picked`, `listed` (`PickItem`), `resolved`, `verificationAsked`, `outcomeSet`, `answered`, `grillingEnded`, `settled` (`ConfirmOutcome`), `overrideConfirmed`, `leftAsIs` |
| triage agent | `InterpretRequest`, `ListReady`, `ListAttention`, `ReadItem`, `GatherContext`, `VerifyClaim`, `GrillRequest`, `PlanOverride`, `WriteBrief`, `WriteTriageNotes`, `WriteClosing`, `WriteProgress`, `ApplyOutcome` | `attentionAsked`, `itemNamed`, `readyAsked`, `unclear`, `listed` (`ListReady`), `listed` (`ListAttention`), `attentionListed`, `itemRead`, `conflictFound`, `itemNotFound`, `recommended`, `grillingNeeded`, `verified`, `questionsAsked`, `shaped`, `reporterNeeded`, `planned`, `drafted`, `failed` (engine) |
| reporter (out of run: `needsInfo`) | | |
| AFK agent (out of run: `readyForAgent`) | | |
| human implementer / merger (out of run: `readyForHuman`) | | |
| (check) | `ApplyOutcome`, every agent state | `readyForAgent`, `readyForHuman`, `needsInfo`, `closedWontfix`, `needsTriage`, `revise`, `checkFailed` |
| (decision) | `CheckMapping`, `RouteItem`, `SettleOutcome`, `RouteOutcome` | `mappingGiven`, `setupNeeded`, `overrideDue`, `triageDue`, `settled` (`SettleOutcome`), `confirmationNeeded`, `briefDue`, `notesDue`, `closingDue`, `progressDue`, `roleOnly` |

## Goals

- `Triage`, "the item carries exactly one category role and one state role with the comment its outcome needs" (`readyForAgent`, `readyForHuman`, `needsInfo`, `closedWontfix`, `needsTriage`): `Evaluation` or `ConfirmOverride` decides them, `RouteOutcome` picks the comment, `WriteBrief`, `WriteTriageNotes`, `WriteClosing` or `WriteProgress` writes it, `ApplyOutcome` applies all.
- `Triage`, "the list asked for was made" (`listed`): `Intake`.
- `Triage`, "the maintainer declined and it is left as it is" (`leftAsIs`): `Intake`, `Evaluation`, `ConfirmOverride`.
- `Triage`, "no label mapping was given" (`setupNeeded`): `CheckMapping`.
- `Triage`, "result tells the maintainer which" (every end but `failed` and `checkFailed`): the state sending the end. An agent that could not work (`failed`) or whose output kept failing its check (`checkFailed`) leaves no `result`.
- `Intake`, "the list asked for was made": `ListReady`, `ListAttention`, `PickItem`; "itemRef names the item": `InterpretRequest`, `PickItem`; "item.md holds it in full": `ReadItem`; "currentRole its one state role": `ReadItem`, `ResolveConflict`; "targetRole": `InterpretRequest`; "the maintainer declined": `ClarifyRequest`, `ResolveConflict`.
- `Evaluation`, "category, role and closeReason": `DirectTriage`, `ConfirmOutcome`; "context.md": `GatherContext`; "verification.md when one was run": `VerifyClaim`; "grilling.md when there was any": `GrillRequest`; "the maintainer declined": `DirectTriage`, `ConfirmOutcome`.
- Actions the source assigns to the triage agent: "post an agent brief comment", "post triage notes", "close the issue": `ApplyOutcome`; "write to `.out-of-scope/`": `WriteClosing` drafts it, `ApplyOutcome` writes it; "updating `GLOSSARY.md`/ADRs": `GrillRequest`.

## Notes for the report

- Assumed: the clarifying form and the end for a maintainer who declines; "partial progress" read as "the claim was verified in this run"; the override form asks about the brief every time, since a run cannot know of an earlier grilling session.
- The start request is fixed in the smoke paths, so the stand-in of `InterpretRequest` is keyed on the path to play the different requests; so are the vanished item (`ReadItem`) and the empty list (`ListAttention`). Every other stand-in is keyed on its inputs, mostly the item.
- The real agent has not been run.
