# MAPPING: To Tickets

Source: the agent skill `to-tickets`. One process, `ToTickets`; no children: tickets are published in one ordered pass, since a ticket's edges need the identifiers of the blockers published before it.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not" | `CheckSetup` | a decision on `tracker` and `labels`; either missing counts as not provided |
| "tell the user to run `/setup-matt-pocock-skills`" | `TellSetup` | code: `setup-needed.md` |
| "Work from whatever is already in the conversation context. If the user passes a reference … fetch it and read its full body and comments" | `Gather/GatherContext` | agent work: `work.md`, `parentIssue` |
| (engine) serves "fetch it": a source that cannot be used (owner, q1) | `Gather/AskSource` | a person's step, repeated until a source is usable |
| "Explore the codebase (optional)", "If you have not already explored the codebase, do so" | `Breakdown/CheckExplored` | a decision on `explored` |
| "understand the current state of the code", "Look for opportunities to prefactor the code" | `Breakdown/ExploreCodebase` | agent work: `codebase.md` |
| "Break the work into **tracer bullet** tickets", "Give each ticket its **blocking edges**" | `Breakdown/DraftTickets` | agent work, checked, bounded: `tickets` |
| "Present the proposed breakdown as a numbered list", "Ask the user", "Iterate until the user approves the breakdown" | `Breakdown/QuizUser` | a person's approval with feedback |
| "**How** depends on the tracker `/setup-matt-pocock-skills` configured" | `ChooseTracker` | a decision on `tracker.kind` |
| "**Local files** → write one file per ticket" | `PublishLocal` | agent work, an outside effect in the code base |
| "**A real issue tracker (GitHub, Linear, …)** → publish one issue per ticket in dependency order" | `PublishIssues` | agent work, an outside effect on the tracker |
| (engine) serves "Publish the approved tickets": stopped part-way (owner, q3) | `TellUnpublished` | code: `unpublished.md` |

The publishing states sit in the root, not in a composite: they share only the record, and read most of the run's data (validate D5).

## Required contents

| source | carried by |
| --- | --- |
| "**Title**", "**Blocked by**", "**What it delivers**" | `tickets` (`title`, `blockedBy`, `delivers`), shown by `QuizUser`'s message |
| "Does the granularity feel right?", "Are the blocking edges correct", "Should any tickets be merged or split further?" | `QuizUser`'s message, and one feedback field each, into `feedback` |
| "a narrow but COMPLETE path through every layer" | `DraftTickets` prompt; the check asks a slice for at least two `layers` |
| "A completed slice is demoable or verifiable on its own" | `check` of each ticket, asked by the check |
| "sized to fit in a single fresh context window" | `DraftTickets` prompt; no trigger can judge it, the user does in the quiz |
| "Any prefactoring should be done first" | `kind` `prefactor`, before all others in the check |
| "A ticket with no blockers can start immediately" | an empty `blockedBy`, shown as "None (can start immediately)" |
| expand, migrate, contract, "a final integrate-and-verify ticket" | `kind` and `refactor`; the check asks each migrate its expand, and the contract and integrate tickets every migrate |
| "should use the project's domain glossary vocabulary, and respect ADRs" | `codebase.md` sections, then the `DraftTickets` prompt |
| the local ticket template and the issue template | the `PublishLocal` and `PublishIssues` prompts, word for word in shape |
| "avoid specific file paths or code snippets", and its prototype exception | the `DraftTickets`, `PublishLocal` and `PublishIssues` prompts |
| "numbered from `01` in dependency order (blockers first)" | ticket numbers in dependency order (`DraftTickets` check), the file number equal to it (`PublishLocal` check) |
| "Use the platform's native blocking relationship where it has one; otherwise …" | `edges` in `published.json`, learned before the first issue |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `label` in `published.json`, checked against `labels` when `labelInstruction` is empty |
| "If the source was an existing issue, make each ticket its sub-issue" | `parentIssue`, and `parent` in `published.json`, checked equal |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| tracker or labels not provided | `setupMissing` end; nothing is read or published |
| the reference cannot be read, or nothing to break up | `sourceUnusable` to `AskSource`; `sourceGiven` back to `GatherContext` (loop, unbounded: the user may decline); never drafted from a source not read |
| an answer with neither a reference nor a text | `reask` of `AskSource` |
| the user asks for changes | `changesRequested` to `DraftTickets`, the feedback in `feedback` (loop, unbounded: "Iterate until the user approves") |
| changes asked with nothing said | `reask` of `QuizUser` |
| the user declines a form | `cancelled` end; the source names no such end, nothing is published |
| an output fails its check | `revise` back to the same agent state; the third failure of `GatherContext`, `ExploreCodebase` or `DraftTickets` is `failed` (loop, bounded) |
| a publication record fails its check | `revise` once, to correct the record only and publish nothing again; then `checkFailed` to `TellUnpublished` (loop, bounded) |
| a ticket cannot be published (owner, q3) | `publishingStopped` to `TellUnpublished`, then the `failed` end; what is published is kept |
| a publishing state fails or runs out of time | `failed`, `timedOut` to `TellUnpublished`, then the `failed` end |
| another agent state fails or runs out of time | `failed`, `timedOut` ends; nothing is published |
| ticket files already in the folder (owner, q4) | `PublishLocal` prompt: a new feature slug, numbered from `01`; nothing overwritten |
| success | `published` |

## Two sentences on one case

| sentences | order chosen |
| --- | --- |
| "Do NOT close or modify any parent issue" and "make each ticket its sub-issue" | the link is made; the parent's title, body, labels, comments and state stay untouched (`PublishIssues` prompt) |
| "vertical, NOT a horizontal slice" and "**Wide refactors are the exception to vertical slicing.**" | expand–contract for a wide refactor only; the layers rule applies to `slice` tickets |
| "set each ticket's "Blocked by"" and "Omit this section when blockers were set as native edges" | the section stands only where there are no native links |
| "(optional)" and "If you have not already explored the codebase, do so" | skipped only when `explored` is given |
| "unless instructed otherwise" and the template's "**Status:** ready-for-agent" | the instruction changes a real tracker's label; a local file keeps its status line |

## Moved or left out

| source | where, why |
| --- | --- |
| "Work the **frontier**: any ticket whose blockers are all done." | out of scope: the order the published tickets are picked up in afterwards (owner, q2) |
| "Make the change easy, then make the easy change." | the `ExploreCodebase` prompt; a maxim, no stage |
| "Trim to the decision-rich parts" | the `DraftTickets` prompt, where the text of a ticket is made |
| "disable-model-invocation: true" | out of scope: a setting of the source's own runtime |
| "keeping CI green batch to batch" | what the migrate tickets promise, not a step of this run |

## Outside

| resource | parameter | done by | fake |
| --- | --- | --- | --- |
| the reference | `reference` | `GatherContext` reads it | `fixtures/repo/docs/`, issue 12 of the fake `gh` |
| the code base, its glossary and ADRs | `codebase` | `ExploreCodebase` reads it; `PublishLocal` writes `.scratch/` in it | `fixtures/repo`, `repo-used` (an earlier run's tickets) |
| a real issue tracker | `tracker`, `labels` | `PublishIssues` creates issues, links and labels | `fixtures/bin/gh`: `acme/shop` (native links), `acme/legacy` (none), `acme/locked` (refuses the third issue) |

The stand-ins write no ticket outside the run: `published.json` says what a real agent would have published.

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `TellSetup`, `AskSource`, `QuizUser`, `TellUnpublished` | `sourceGiven`, `approved`, `changesRequested`, `cancelled` |
| ticket agent | `GatherContext`, `ExploreCodebase`, `DraftTickets`, `PublishLocal`, `PublishIssues` | `gathered`, `sourceUnusable`, `codeExplored`, `drafted`, `published`, `publishingStopped` |
| tracker | `GatherContext`, `PublishLocal`, `PublishIssues` | - |
| implementing agent (out of run: takes the tickets after `published`) | - | - |
| (check, decision) | `CheckSetup`, `CheckExplored`, `ChooseTracker`, the agent states | `setupPresent`, `setupAbsent`, `alreadyExplored`, `notExplored`, `localFiles`, `issueTracker`, `revise`, `checkFailed` |
| (handler) | `TellSetup`, `TellUnpublished` | `setupMissing`, `failed` (`TellUnpublished`) |

## Goals

- `ToTickets`'s outcome "the user approved the breakdown" (`published`): `QuizUser`; "every approved ticket is in the configured tracker, blockers first, each with its blocking edges" (`published`): `PublishLocal` or `PublishIssues`, chosen by `ChooseTracker`; "the user is told what to run" (`setupMissing`): `TellSetup`; "nothing is published" (`cancelled`): `AskSource`, `QuizUser`; "the user is told which tickets are published and which are not" (`failed`): `TellUnpublished`; an agent state out of time before publishing (`timedOut`): `GatherContext`, `ExploreCodebase`, `DraftTickets`.
- `Gather`'s outcome "work.md holds the work to break up with the reference's full body and comments": `GatherContext`; "parentIssue names the source issue": `GatherContext`; a usable source when the first was not: `AskSource`.
- `Breakdown`'s outcome "tickets holds the breakdown the user approved": `DraftTickets` (the tickets), `QuizUser` (the approval), `CheckExplored` and `ExploreCodebase` (what is known of the code).
- Actions: "fetch it": `GatherContext`, ticket agent; "Publish the approved tickets": `PublishLocal`, `PublishIssues`, ticket agent; "tell the user to run": `TellSetup`, to the user.

## Departures and readings (for RESULT.md)

- **"COMPLETE path through every layer"**: a table cannot know a project's layers. The check asks each slice for at least two `layers`; the prompt asks for every one, and the user judges in the quiz.
- **"sized to fit in a single fresh context window"**, the glossary, the ADRs and "avoid specific file paths or code snippets": in the prompts only, untested by a rule.
- **What the tracker holds** is checked through `published.json`, the agent's own record: no table can read the tracker or the code base. No rule can check a label that `labelInstruction` asks for.
- **Never overwriting ticket files** (owner, q4) is the `PublishLocal` prompt's; the record shows the folder taken, not what was there before.
- **An unusable source** also writes `work.md`, holding only what was tried, so that every route gives `work.md` a writer.
- **The analysis's `told`** is the end itself: `TellSetup` sends `setupMissing`, `TellUnpublished` sends `failed`; `ticketsPublished` is `published`. `checkFailed` is added for a publication record that fails its check twice.
- **Stand-in rows keyed on the path**: `GatherContext`'s first two, for `smoke-ToTickets-cancelled`, `-cancelled-4` and `-published-3`. All smoke paths start with the same reference, so no input tells an unreachable tracker from a reachable one.
- **Not reached by a smoke path**: the routes ending `failed` or `timedOut`, `TellUnpublished` among them, and the `revise` rounds. Rules and routes are proved statically. Scratch runs on the scripted stand-ins with `tracker.location` `acme/locked` and `acme/missing` ended `failed` with the expected `unpublished.md`.
- **Not run with a real agent**; the fake `gh` was tried by hand only (reading an issue, creating one, its id, a sub-issue link, the 404 of a repository without native links).
