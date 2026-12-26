# MAPPING: to-tickets

Process `ToTickets`, from the skill `to-tickets`. The owner's answers are q1 to q4 of the analysis. Every state's events are a CEL table in `processes/ToTickets/process.fsm.json`; there is no trigger or handler code.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, …" | `CheckSetup` | a decision from data |
| "tell the user to run `/setup-matt-pocock-skills`" | `TellSetup` | a person's step: a notice to acknowledge |
| "Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | `GatherContext` | agent work, checked, bounded |
| "Explore the codebase (optional)"; "If you have not already explored the codebase, do so" | `CheckExplored` | a decision from data (`codebaseNotes` given or not) |
| "to understand the current state of the code"; "Look for opportunities to prefactor the code to make the implementation easier." | `ExploreCodebase` | agent work, checked, bounded |
| "Break the work into **tracer bullet** tickets."; "Give each ticket its **blocking edges**" | `DraftSlices` | agent work, checked, bounded; visited again with the user's feedback |
| "Present the proposed breakdown as a numbered list."; "Ask the user: …"; "Iterate until the user approves the breakdown." | `QuizUser` | a person's step: the list composed into `breakdown.md` and shown, three questions and a decision |
| "**How** depends on the tracker `/setup-matt-pocock-skills` configured" | `ChooseTracker` | a decision from data |
| "**Local files** → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order (blockers first)." | `WriteLocalTickets` | agent work on the repository |
| "**A real issue tracker (GitHub, Linear, …)** → publish one issue per ticket in dependency order (blockers first)" | `PublishIssues` | agent work on the tracker, tickets one after another |
| (engine) the owner's "the user is told which were published and which were not", for whatever reason publishing stopped (q3): a publishing step that broke off leaves no usable record | `TakeStock` | agent work, read only: reads back what is out |
| (owner, q3) "the user is told which were published and which were not" | `TellIncomplete` | a person's step: the record composed into `publication.md`, a notice to acknowledge |

## Required contents

| source | carried by | checked by |
| --- | --- | --- |
| "Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests)" | `prompts/DraftSlices.md` | `layers` returned per ticket: a slice names at least two, tests counting as one (nearest checkable fact); the user at `QuizUser` |
| "A completed slice is demoable or verifiable on its own" | `prompts/DraftSlices.md` | `acceptance` has at least one criterion; the user |
| "Each slice is sized to fit in a single fresh context window" | `prompts/DraftSlices.md` | the user's granularity answer |
| "Any prefactoring should be done first"; "Make the change easy, then make the easy change." | `prompts/ExploreCodebase.md`, `prompts/DraftSlices.md` | `drafted`: prefactor tickets are numbered before all others |
| "the other tickets that must complete before it can start"; "A ticket with no blockers can start immediately" | `blockedBy` in `tickets` | `drafted`: only lower numbers, so no gap and no cycle (G11) |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." | `codebase.md` (`## Glossary`, `## ADRs`) or `codebaseNotes`, to `prompts/DraftSlices.md` | the headings; the wording by the user |
| "sequence it as **expand–contract**" (expand, migrate in batches, contract) | `prompts/DraftSlices.md`; `kind` and `refactor` in `tickets` | `drafted`: a refactor has all three, each migrate blocked by its expand, contract by every migrate |
| "let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there" | `prompts/DraftSlices.md`, kind `integrate` | `drafted`: blocked by every migrate, the last of its refactor |
| "**Title**", "**Blocked by**", "**What it delivers**" | `breakdown.md`, composed by `QuizUser`; acceptance criteria are not shown, the source lists three items | the `write` |
| "Does the granularity feel right?", "Are the blocking edges correct …?", "Should any tickets be merged or split further?" | the `quiz` form's fields `granularity`, `blockingEdges`, `mergeOrSplit` | `changesAsked` needs one of them to ask for something |
| the local ticket template; "one ticket per file, never a single combined file" | `prompts/WriteLocalTickets.md` | the record: a path of its own per ticket, its number, `label` `ready-for-agent`, `edges` `text` |
| the issue template, "omit this section" for Parent and Blocked by | `prompts/PublishIssues.md` | the record: label, edges, sub-issue link |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's "Blocked by" to the blocking issues." | `tracker.nativeBlocking` (else the tracker doc), `prompts/PublishIssues.md` | `edges` agrees with `nativeBlocking` when it is given |
| "If the source was an existing issue, make each ticket its sub-issue" | `sourceIssue` from `GatherContext` | `subIssue` true on every published ticket |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `triageLabels`, `labelInstruction` | `label` equals the instruction when given, else the vocabulary's |
| "avoid specific file paths or code snippets", and the prototype's exception | `prompts/DraftSlices.md`; the two publishing prompts copy it | not checked: a judgment |
| "Do NOT close or modify any parent issue." | `prompts/PublishIssues.md`, `prompts/GatherContext.md` | the fake tracker's log shows a close or an edit; not checkable by a table |

## Moved, read or left out

| source | where and why |
| --- | --- |
| "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | out of scope: guidance for whoever implements the tickets, after the end (q4) |
| "disable-model-invocation: true", the front matter's name | out of scope: only for the source's own runtime |
| running `/setup-matt-pocock-skills` | out of scope: another skill the user runs after `setupNeeded`; a new run then starts |
| "make each ticket its sub-issue" and "Do NOT close or modify any parent issue" | the more specific wins: the link is made, nothing else of the parent changes (G5) |
| "Blocked by" in the issue template and "Omit this section when blockers were set as native edges" | one or the other, never both (G6) |
| "unless instructed otherwise" | the parameter `labelInstruction`, on a real tracker only: the local template fixes its status (G7) |
| "(optional)" and "If you have not already explored the codebase, do so" | the text is more specific: skipped only when `codebaseNotes` is given (G8) |
| "The issue tracker and triage label vocabulary should have been provided" | either one missing counts as not provided, for local files too (G10); a real tracker without its project is not provided |
| no time limits in the source | each agent state has an engine time limit of one hour, assumed, ending `timedOut` or, when publishing, read back by `TakeStock` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the setup was not provided | `CheckSetup` `notConfigured`, `TellSetup`, end `setupNeeded`; closing or declining the notice too |
| neither conversation nor reference, or an unreadable reference (q2) | `GatherContext` `sourceUnavailable`, the reason in `unavailableReason` and the step's reason |
| the user drops the breakdown, at any round (q1) | `QuizUser` `cancelled`; nothing published, `breakdown.md` kept |
| "change" with nothing to change, or "approve" together with a requested change | `QuizUser` `reask`, the message saying what to give |
| gathering, exploring or drafting fails, or breaks its check a third time | end `failed`; nothing published |
| gathering, exploring or drafting runs out of time | end `timedOut`; nothing published |
| some ticket cannot be published (q3) | `publishingStopped` to `TellIncomplete`, end `failed`; what is out stays |
| a publishing step fails, times out, or its record breaks its check twice | `TakeStock` reads back into `found`: all out (`stock` `allFound`), `published` with that record; some missing (`someMissing`), `foundIncomplete` to `TellIncomplete` |
| `TakeStock` cannot read back | `TellIncomplete`, which says so and lists every ticket to look for: it reads only `confirmedPublication`, set from a record that passed its check, never a rejected one; end `failed` |
| success | end `published`: the user approved, and every approved ticket is out once, named in `publication` |

| loop | bound |
| --- | --- |
| "Iterate until the user approves the breakdown": `QuizUser` `changesAsked` to `DraftSlices` | none; the user approves or drops it (q1) |
| `revise` on `GatherContext`, `ExploreCodebase`, `DraftSlices` | three calls, then `failed` |
| `revise` on `WriteLocalTickets`, `PublishIssues`, `TakeStock` | two calls (one re-read to correct the record), then `recordUnusable` |

## Outside

| resource | parameter | fake |
| --- | --- | --- |
| the codebase, with its glossary, ADRs and tracker doc; read only, but for `.scratch/` with local files | `repository` | `fixtures/repos/shop` |
| the reference: a spec file, an issue or a URL; read only | `reference` | `docs/specs/wishlist.md` in the shop, issue `#12` of the fake tracker |
| the issue tracker | `tracker`, `triageLabels` | `fixtures/bin/gh`, state and log in `fixtures/.server/` |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `TellSetup`, `QuizUser`, `TellIncomplete` | `approved`, `changesAsked`, `cancelled`, `setupNeeded` |
| ticket writer (assumed name; the source's "you") | `GatherContext`, `ExploreCodebase`, `DraftSlices`, `WriteLocalTickets`, `PublishIssues`, `TakeStock` | `gathered`, `sourceUnavailable`, `explored`, `drafted`, `published`, `publishingStopped`, `foundIncomplete` |
| implementing agents | out of run (`published`) | |
| (decision) | `CheckSetup`, `CheckExplored`, `ChooseTracker` | `configured`, `notConfigured`, `alreadyExplored`, `notExplored`, `localFiles`, `realTracker` |
| (check) | the agent states, `QuizUser` | `revise`, `recordUnusable`, `reask` |

## Goals

- "Every approved ticket is published once, blockers first, with its blocking edges, and publication names its file or issue" (`published`): `DraftSlices` (the tickets and edges), `QuizUser` (the approval), `WriteLocalTickets` or `PublishIssues` (the publishing and the record), `TakeStock` (the record when the step broke off).
- "nothing was published because the setup was missing" (`setupNeeded`): `CheckSetup`, `TellSetup`.
- "the source was unavailable" (`sourceUnavailable`): `GatherContext`.
- "the user dropped the breakdown" (`cancelled`): `QuizUser`.
- "the drafting failed" (`failed`, `timedOut`): `GatherContext`, `ExploreCodebase`, `DraftSlices`.
- "publishing stopped partway and the user was told what is out" (`failed`): `WriteLocalTickets`, `PublishIssues`, `TakeStock` (the record), `TellIncomplete` (the telling).
- Action "tell the user to run `/setup-matt-pocock-skills`": `TellSetup`, shown to the user.
- Action "publish one issue per ticket", "write one file per ticket": `PublishIssues`, `WriteLocalTickets`, by the ticket writer.
