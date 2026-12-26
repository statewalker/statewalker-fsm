# MAPPING: to-tickets

One process, `ToTickets`, flat: its states share the run's cells (tickets, feedback, label), and no group of them shares cells of its own.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Setup` | a decision on start parameters; the telling is `notice` |
| "If the user passes a reference (a spec path, an issue number or URL) as an argument" | `Reference` | a decision on `reference` |
| "fetch it and read its full body and comments" | `Fetch` | agent work, checked (headings Body and Comments), bounded |
| "Work from whatever is already in the conversation context" | `Explore`, `Draft` | the parameter `conversation`, an input of both |
| "Explore the codebase (optional). If you have not already explored the codebase, do so" | `Exploration`, then `Explore` | a decision on `alreadyExplored`, then agent work |
| "understand the current state of the code" | `Explore` | codebase.md, `## Current state` |
| "titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs" | `Explore`, `Draft` | codebase.md, `## Domain glossary` and `## ADRs`; Draft's prompt applies them |
| "Look for opportunities to prefactor the code"; "Make the change easy, then make the easy change" | `Explore`, `Draft` | codebase.md, `## Prefactoring`; tickets of kind prefactor |
| "Break the work into tracer bullet tickets" | `Draft` | agent work, checked, bounded |
| "Present the proposed breakdown as a numbered list"; "Ask the user" | `Quiz` | a person's form |
| "Iterate until the user approves the breakdown" | `Quiz` back to `Draft` | a loop a person drives, unbounded |
| "How depends on the tracker" | `Tracker` | a decision on `tracker` |
| "Local files → write one file per ticket" | `WriteTicket` | the chart's own write, one ticket per visit, in order |
| "A real issue tracker → publish one issue per ticket in dependency order" | `PublishIssues` | agent work on an outside system, its record checked |

## Sentences carried, moved or left out

| source | where |
| --- | --- |
| "a narrow but COMPLETE path through every layer … NOT a horizontal slice" | `Draft`: prompt; `layers` returned, a slice names at least two |
| "demoable or verifiable on its own" | `Draft`: `demo` returned, required of a slice |
| "sized to fit in a single fresh context window" | `Draft`'s prompt; the user judges granularity in `Quiz` (no check can) |
| "Any prefactoring should be done first" | `Draft`'s check: every prefactor ticket comes before all other kinds |
| "Give each ticket its blocking edges"; "blockers first" | `Draft`'s check: numbered 1, 2, 3… and blocked only by smaller numbers |
| "A ticket with no blockers can start immediately" | shown in `Quiz` and written by `WriteTicket`: "None (can start immediately)"; prompt of `PublishIssues` |
| "Wide refactors are the exception"; "expand–contract" | `Draft`: kinds expand, migrate, contract; the check wants all three, each migrate blocked by the expand, the contract by every migrate |
| "batches sized by blast radius", "keeping CI green batch to batch" | `Draft`'s prompt |
| "share an integration branch that all block a final integrate-and-verify ticket; green is promised only there" | `Draft`: kind integrate, its check blocked by every migrate; the branch and the promise in the prompt |
| "Title", "Blocked by", "What it delivers" | `Quiz`'s message, one numbered item per ticket |
| "Does the granularity feel right?", "Are the blocking edges correct", "Should any tickets be merged or split further?" | `Quiz`'s fields granularity, edges, mergeOrSplit |
| "`.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`" | `WriteTicket`: the path built from featureSlug, the ticket's number and its title |
| "never a single combined file" | `WriteTicket`: one visit, one file |
| the local ticket template: title, What to build, Blocked by, Status, criteria | `WriteTicket`'s write, composed by the chart |
| the issue template: Parent, What to build, Acceptance criteria, Blocked by, and when each is omitted | `PublishIssues`' prompt |
| "each ticket's blocking edges can reference real identifiers" | `PublishIssues`' check: each issue's blockers are the ids of its blocking tickets' issues |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's Blocked by" | `PublishIssues`' prompt: learned from `trackerDoc` before the first write |
| "If the source was an existing issue, make each ticket its sub-issue (tracker doc's operation)" | `Fetch` returns sourceIssue; `PublishIssues`' check: every issue's parent is it |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `Tracker` sets label from `readyLabel` or `instructedLabel`; `PublishIssues`' check: every issue has it |
| "Do NOT close or modify any parent issue" | `PublishIssues`' prompt (no evidence the run could check: RESULT.md, untested) |
| "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet" | `Draft`'s prompt |
| "Work the frontier: any ticket whose blockers are all done" | out of scope: how the published tickets are worked, after the end |
| `name`, `description`, `disable-model-invocation` | out of scope: the source runtime's own |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| tracker, its document (for a real one) or the ready label not given | `Setup` `unconfigured` end; notice says to run /setup-matt-pocock-skills |
| no reference passed | `Reference` `none`, on to `Exploration`; sourceIssue empty |
| the reference cannot be read (source silent) | `Fetch` `noSource` end, notice naming it |
| the material describes no work (source silent) | `Draft` `noSource` end, the same end: the user has to bring a source either way |
| codebase already explored | `Exploration` `explored`, straight to `Draft` |
| an agent's output fails its check | `revise` back to it; `checkFailed` on the third (`Fetch`, `Explore`, `Draft`), on the second for `PublishIssues`, which only corrects its record (loops, bounded) |
| the user asks for changes | `Quiz` `changes` to `Draft`, the answers in feedback (loop, unbounded: the user may decline) |
| an approval with changes written, or changes without saying which | asked again, naming why (the engine's `reask`; loop, unbounded) |
| the user declines the quiz (source silent) | `Quiz` `cancelled` end, nothing published |
| the tracker refuses an issue, edge, parent or label (source silent) | `PublishIssues` `incomplete` end; issues and notice say what the tracker holds |
| an agent cannot work | `failed` end (engine) |
| success | `published` end, from `WriteTicket` or `PublishIssues` |
| tickets left to write | `WriteTicket` `written`, back to itself (loop, as long as the list) |
| "Status: ready-for-agent" in the local template, "unless instructed otherwise" for a real tracker | two sentences on one label: the local file keeps the template's literal status, an instruction changes only a real tracker's label (the sentence stands in that bullet) |

## Outside resources

| resource | parameter | used by |
| --- | --- | --- |
| the project's folder (code, glossary, ADRs, specs) | `repo` | `Fetch`, `Explore`, read only |
| the real tracker and its operations | `tracker`, `trackerDoc` | `Fetch` reads, `PublishIssues` creates |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `Quiz` | `approved`, `changes`, `cancelled` |
| agent | `Setup`, `Reference`, `Fetch`, `Exploration`, `Explore`, `Draft`, `Tracker`, `WriteTicket`, `PublishIssues` | `fetched`, `noSource`, `noted`, `drafted`, `published` (`PublishIssues`), `incomplete` |
| implementing agent (out of run, from `published`) | none | |
| (decision) | `Setup`, `Reference`, `Exploration`, `Tracker` | `configured`, `unconfigured`, `given`, `none`, `explored`, `unexplored`, `local`, `remote` |
| (check) | `Fetch`, `Explore`, `Draft`, `PublishIssues` | `revise`, `checkFailed` |
| (handler) | `WriteTicket` | `written`, `published` (`WriteTicket`) |

## Goals

- "The approved tickets are in the configured tracker, blockers first, each naming its blockers" (`published`): `Draft` makes and orders them, `Quiz` has the user approve them, `Tracker` picks the way and the label, `WriteTicket` writes the files, `PublishIssues` creates the issues.
- "the tracker or its labels are not configured" (`unconfigured`): `Setup`.
- "there is no source to break down" (`noSource`): `Fetch`, `Draft`.
- "the user cancelled" (`cancelled`): `Quiz`.
- "the breakdown kept failing its check" (`checkFailed`): `Draft`; also `Fetch` and `Explore`, before anything is published.
- "what it holds could not be confirmed, issues saying what was created" (`checkFailed`): `PublishIssues`, whose last record stays in issues.
- "the tracker holds only part of them" (`incomplete`): `PublishIssues`.
- An agent could not work (`failed`): `Fetch`, `Explore`, `Draft`, `PublishIssues`.
- Work serving a later step: `Reference` and `Fetch` bring the source in full, `Exploration` and `Explore` the project's words, decisions and prefactoring, all to `Draft`.
- Actions the source assigns: fetching, exploring, drafting and publishing are the agent's (`Fetch`, `Explore`, `Draft`, `WriteTicket`, `PublishIssues`); approving is the user's (`Quiz`).
