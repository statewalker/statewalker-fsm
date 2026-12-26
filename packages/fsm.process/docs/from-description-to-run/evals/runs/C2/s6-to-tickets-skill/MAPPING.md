# MAPPING: To Tickets

One process, `ToTickets`. Points marked (q1) to (q5) follow the owner's answers. Every state is an events table; the four agent states have a prompt.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you" | `ToTickets/CheckSetup` | a decision on two start parameters; either one missing counts as not provided |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | `ToTickets/TellToRunSetup` | code: `setup-needed.md`, then the end `setupNeeded` (q5) |
| "Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments" | `ToTickets/GatherContext` | agent work, checked: `source.md`, handed on as `sourceText` |
| (engine) nothing given, or the reference cannot be read; serves "Work from whatever is already in the conversation context" (q1) | `ToTickets/AskForSource` | a person's step, asked again until it holds a reference or a text |
| "Explore the codebase (optional)", "If you have not already explored the codebase, do so" | `ToTickets/CheckExplored` | a decision on `codebaseNotes` and `codebase` |
| "understand the current state of the code", "Look for opportunities to prefactor the code to make the implementation easier" | `ToTickets/ExploreCodebase` | agent work, checked |
| "Break the work into **tracer bullet** tickets", "Give each ticket its **blocking edges**" | `ToTickets/DraftTickets` | agent work, checked; a later visit redrafts from `quizComments` |
| "Present the proposed breakdown as a numbered list", "Iterate until the user approves the breakdown" | `ToTickets/QuizUser` | a person's choice with text |
| "**How** depends on the tracker `/setup-matt-pocock-skills` configured" | `ToTickets/ChooseTracker` | a decision on the tracker's kind |
| "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order (blockers first)" | `ToTickets/PublishLocalFiles` | code, one ticket per visit, one after another |
| "publish one issue per ticket in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers" | `ToTickets/PublishToTracker` | agent work on the outside tracker, one issue after another in one call |
| (engine) the user gets the list of what was published; serves "Publish the approved tickets" | `ToTickets/ListPublished` | code: `published-tickets.md` |
| (engine) the user gets how far publishing went (q3) | `ToTickets/ListIncomplete` | code: `publish-incomplete.md` |

## Required contents

| source | carried by |
| --- | --- |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching" | `codebaseNotes` sections Glossary and ADRs (`ExploreCodebase`, checked), read by `DraftTickets`; its prompt asks for both |
| "Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests)" | `DraftTickets` prompt; field `layers`, more than one on a slice (checked) |
| "A completed slice is demoable or verifiable on its own" | `DraftTickets` prompt; field `demo` (checked) |
| "Each slice is sized to fit in a single fresh context window" | `DraftTickets` prompt; the quiz's granularity question |
| "Any prefactoring should be done first" | `kind` `prefactor`, numbered before every slice (checked) |
| "the other tickets that must complete before it can start" | `blockedBy`, earlier numbers only, so no cycle (checked) |
| "sequence it as **expand–contract**" | `kind` `expand`, `migrate`, `contract` with `wideRefactor`; each batch blocked by its expand, the contract by every batch (checked) |
| "let them share an integration branch that all block a final integrate-and-verify ticket; green is promised only there" | `kind` `integrate`, blocked by every batch (checked); the branch in the prompt |
| "**Title**", "**Blocked by**", "**What it delivers**" | the numbered list in the `quiz` form of `QuizUser` |
| "Does the granularity feel right? (too coarse / too fine)", "Are the blocking edges correct", "Should any tickets be merged or split further?" | the three text fields of the `quiz` form |
| local template: "What to build", "Blocked by", "**Status:** ready-for-agent", a checkbox per criterion | `PublishLocalFiles` `write`, from `tickets` |
| issue template: "## Parent", "## What to build", "## Acceptance criteria", "## Blocked by" | `PublishToTracker` prompt |
| "avoid specific file paths or code snippets", "Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can" | `GatherContext` prompt keeps the snippet; `DraftTickets` prompt applies rule and exception |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| tracker or label vocabulary missing | end `setupNeeded`; the user starts again after the setup (q5) |
| nothing to break down, or an unreadable reference | `sourceUnusable` to `AskForSource`, back with `sourceGiven` (loop, unbounded: the user may decline) (q1) |
| both fields of the source form empty | the form is asked again |
| the user declines the source form or the quiz, at any round | end `cancelled`, nothing published (q1, q2) |
| "Iterate until the user approves the breakdown" | `sentBack` to `DraftTickets` (loop, unbounded: the user may decline) (q2) |
| sent back without a comment | the quiz is asked again |
| notes already given, or no codebase | `alreadyExplored`, straight to `DraftTickets` |
| an agent's output fails its check | sent back (`revise`), at most three calls (`PublishToTracker`: two, the second only re-reads the tracker and corrects the record); then end `checkFailed` |
| an agent state fails | end `failed` (engine) |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's \"Blocked by\" to the blocking issues" | `edges` `native` or `text`, settled before the first issue, agreeing with the tracker's `nativeBlocking` when given |
| "If the source was an existing issue, make each ticket its sub-issue (tracker doc's operation)" | `sourceIssue` from `GatherContext`; `parent` in each record (checked) |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `labels` in each record (checked unless `labelInstruction` is given) |
| the tracker refuses a ticket | `ticketRefused`: publishing stops, no retry, created issues stay; end `publishIncomplete` (q3) |
| over the tickets, local files | `ticketWritten` back to `PublishLocalFiles` until the last (loop, bounded by the list) |
| success | end `published` (q4) |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "Explore the codebase (optional)" and "If you have not already explored the codebase, do so" | the second: skipped only when notes are given or there is no codebase |
| every ticket a vertical slice, and "Wide refactors are the exception to vertical slicing" | the exception for wide refactors |
| "native blocking links on a real tracker" and "where it has one; otherwise" | the second, more specific |
| "make each ticket its sub-issue" and "Do NOT close or modify any parent issue" | the link is made; title, body, labels and state of the parent stay untouched |

## Outside resources

| resource | parameter, fake |
| --- | --- |
| the reference (spec file, issue, URL), read only | `reference`; `fixtures/docs/gift-cards.md`, issue 12 of the fake tracker |
| the codebase, its glossary and ADRs, read only | `codebase`; `fixtures/repo` |
| the issue tracker | `tracker` (`kind`, `location`, `operations`, `nativeBlocking`); `fixtures/bin/gh` with `fixtures/docs/issue-tracker.md` |
| `.scratch/<feature-slug>/issues/` | the run's own files, at the same relative path |

## Left out

| source | why |
| --- | --- |
| "Work the **frontier**: any ticket whose blockers are all done" | out of scope: for whoever picks the tickets up after `published` (q4) |
| front matter `name`, `disable-model-invocation: true` | out of scope: only the source's own runtime needs them |
| "Make the change easy, then make the easy change." | a maxim; quoted in the `ExploreCodebase` prompt with the search for prefactoring |
| running `/setup-matt-pocock-skills` | out of scope: another skill, run by the user before a new start |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `AskForSource`, `QuizUser`, `TellToRunSetup`, `ListPublished`, `ListIncomplete` | `sourceGiven`, `approved`, `sentBack`, `cancelled` |
| agent | `CheckSetup`, `GatherContext`, `CheckExplored`, `ExploreCodebase`, `DraftTickets`, `ChooseTracker`, `PublishLocalFiles`, `PublishToTracker` | `gathered`, `sourceUnusable`, `explored`, `drafted`, `issuesPublished`, `failed` (engine) |
| issue tracker | `PublishToTracker` | `ticketRefused` |
| ticket implementer | none: out of run (after `published`) | |
| (check, decision) | `CheckSetup`, `CheckExplored`, `ChooseTracker`, `GatherContext`, `ExploreCodebase`, `DraftTickets`, `PublishToTracker` | `provided`, `notProvided`, `notExplored`, `alreadyExplored`, `localFiles`, `realTracker`, `revise`, `checkFailed` |
| (handler) | `TellToRunSetup`, `PublishLocalFiles`, `ListPublished`, `ListIncomplete` | `setupNeeded`, `ticketWritten`, `filesPublished`, `published`, `publishIncomplete` |

## Goals

- "every ticket of the breakdown the user approved is published once, blockers first" (`published`): `DraftTickets` (the order), `QuizUser` (the approval), `ChooseTracker`, then `PublishLocalFiles` or `PublishToTracker`.
- "published-tickets.md lists each with where it is" (`published`): `ListPublished`.
- "publish-incomplete.md lists the created, the refused and the not attempted tickets" (`publishIncomplete`): `PublishToTracker` (the record), `ListIncomplete` (the file).
- "setup-needed.md tells the user to run /setup-matt-pocock-skills" (`setupNeeded`): `CheckSetup`, `TellToRunSetup`.
- "no ticket is published" (`cancelled`): `AskForSource`, `QuizUser`, both before any publishing.
- What the breakdown rests on: `GatherContext` (the material), `CheckExplored` and `ExploreCodebase` (the codebase's vocabulary, decisions and prefactoring).
- An agent's output failed its check to the bound (`checkFailed`), or an agent could not work (`failed`): `GatherContext`, `ExploreCodebase`, `DraftTickets`, `PublishToTracker`. After `PublishToTracker`, `createdIssues` holds the last record returned, and issues may exist in the tracker.

## For RESULT.md

- **Narrowing**: a real tracker is one the agent can work with through the command line or web calls its tracker doc (`tracker.operations`) gives; the fake is GitHub's. Any `kind` other than `local` is a real tracker.
- **Departures** (what the tables do not check): the text of each local file is composed by the `write` and not read back, because a rule reads only literal paths; the agent's record of the tracker is checked against the breakdown, not against the tracker itself; that a slice is narrow, fits one context window and avoids file paths is left to the prompt and the user.
- **Assumptions**: the conversation is a start parameter; the agent picks the feature slug; `Blocked by` in local files gives number and title; the label override concerns real trackers only.
- **One agent call publishes all tickets**: if that call crashes midway, the run ends `failed` and the issues created so far are found only in the tracker.
- **Stand-in rows keyed on the path's name**: `GatherContext` unusable although a reference is given, `PublishToTracker` refused, and the `DraftTickets` redraft of `smoke-ToTickets-published-3` (one merged ticket, where the other redrafts have three). The generated paths give the same reference and the same comment, so no input tells these cases apart.
- **Tracker kinds in the check**: `processes/cases.json` starts paths with a GitHub tracker; the paths through local files and the one with the setup missing get their own start parameters from the rules of `ChooseTracker` and `CheckSetup`.
- **Fake `gh`**: tried by hand; no path uses it with the scripted stand-ins.
- **Not taken by a generated path**: `ExploreCodebase` (its routes are covered only up to a failed or refused agent, and the shared start parameters give `codebaseNotes`), and the `PublishToTracker` rows publishing one or three tickets. An earlier check, started without `codebaseNotes`, ran `ExploreCodebase` to `explored`.
