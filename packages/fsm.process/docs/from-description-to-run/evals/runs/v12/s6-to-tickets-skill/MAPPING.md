# MAPPING

The source is a skill that turns a plan, spec or conversation into tracer-bullet tickets and publishes them to the configured tracker. The process is `ToTickets`; its quotes below are those of the model's inventory.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you." | `ToTickets/CheckSetup` | agent work, checked (reads the setup; the model's decision) |
| "tell the user to run `/setup-matt-pocock-skills`" | `ToTickets/TellSetup` | code (writes `setup-notice.md`) |
| "Work from whatever is already in the conversation context." and "fetch it and read its full body and comments" | `ToTickets/GatherContext` | agent work, checked |
| "If you have not already explored the codebase" ... "do so to understand the current state of the code"; "Look for opportunities to prefactor the code to make the implementation easier." | `ToTickets/ExploreCodebase` | agent work, checked |
| "Break the work into **tracer bullet** tickets."; "Give each ticket its **blocking edges**"; "sequence it as **expand–contract**" | `ToTickets/DraftTickets` | agent work, checked, bounded |
| "Present the proposed breakdown as a numbered list."; "Ask the user:"; "Iterate until the user approves the breakdown." | `ToTickets/ReviewBreakdown` | a person's step (verdict and answers) |
| "Publish the approved tickets." | `ToTickets/PublishToTracker` | composite of the three rows below |
| "**How** depends on the tracker `/setup-matt-pocock-skills` configured" | `ToTickets/ChooseTracker` | a decision from data |
| "write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`" | `ToTickets/WriteTicketFiles` | agent work, checked |
| "publish one issue per ticket in dependency order (blockers first)" | `ToTickets/PublishIssues` | agent work, checked |

## Sentences moved or left out

| source | where and why |
| --- | --- |
| "Each slice cuts a narrow but COMPLETE path through every layer"; "A completed slice is demoable or verifiable on its own"; "Each slice is sized to fit in a single fresh context window"; "Any prefactoring should be done first" | `DraftTickets`: the agent's judgement, asked in its prompt; no rule checks it |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs" | `ExploreCodebase` records the glossary and ADRs; `DraftTickets` uses them; no rule checks it |
| "A ticket with no blockers can start immediately." | `DraftTickets` (the "None (can start immediately)" text of the numbered list) |
| "keeping CI green batch to batch because the old form still exists" | `DraftTickets`: shapes the tickets; CI itself is out of scope (the run implements nothing) |
| "Use the platform's native blocking relationship where it has one" | `PublishIssues`: the agent's work; the rules check only its report |
| "If the source was an existing issue, make each ticket its sub-issue" | `PublishIssues`: checked against `sourceIssue` in the report |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `PublishIssues` and `WriteTicketFiles` (parameter `triageLabel`) |
| "Do NOT close or modify any parent issue." | `PublishIssues`: the agent's prompt only; no rule can read the tracker |
| "avoid specific file paths or code snippets" | `WriteTicketFiles`, `PublishIssues`: the agent's prompt only |
| "Work the **frontier**: any ticket whose blockers are all done." | out of scope: whoever picks up the published tickets, after the run ends |

## Done when (outcomes and their checking states)

| done when | checking state |
| --- | --- |
| the tracker kind is known, or the setup is reported absent | `CheckSetup` (`provided`, `absent`) |
| the user is told to run the setup skill | `TellSetup` (`setupMissing`) |
| `context.md` holds the work, and any passed reference | `GatherContext` (`gathered`) |
| `exploration.md` holds the code's state, glossary, ADRs, prefactorings | `ExploreCodebase` (`explored`) |
| `breakdown.json` lists complete tickets and their blocking edges | `DraftTickets` (`drafted`) |
| the user approved, asked for changes or declined | `ReviewBreakdown` |
| one ticket file or issue per approved ticket, listed in `published.json` | `WriteTicketFiles`, `PublishIssues` (`published`) |

## Otherwise

| row | route |
| --- | --- |
| tracker or labels not provided | `CheckSetup` `absent` to `TellSetup`, `setupMissing` |
| tracker is local files / a real tracker | `ChooseTracker` `localFiles` to `WriteTicketFiles` / `issueTracker` to `PublishIssues` |
| the breakdown misses a field or a migrate ticket | `DraftTickets` `incomplete` back to `DraftTickets` |
| the breakdown file is empty, or an agent's result fails its check | `revise` back to the same state; `checkFailed` on the third |
| the user asks for changes | `ReviewBreakdown` `changesAsked` back to `DraftTickets` with `feedback` |
| the user declines the breakdown | `ReviewBreakdown` `notApproved`, end `notApproved` |
| the work fails or runs out of time | `failed`, `timedOut` |

## Ends

| end | what the source requires on every route in |
| --- | --- |
| `published` | the user approved, and every approved ticket is published as its own file or issue |
| `setupMissing` | tracker or labels not provided, and the user is told to run `/setup-matt-pocock-skills` |
| `notApproved` | the user declined and no ticket was published (an assumption: the source names no way out) |
| `checkFailed` | (engine) a check failed on its last round |
| `failed` | (engine) the work failed |
| `timedOut` | (engine) the work ran out of time |

## Loops

| loop | bound |
| --- | --- |
| `DraftTickets` to `DraftTickets` (`incomplete`) | `maxDrafts`, 3 by default |
| `ReviewBreakdown` to `DraftTickets` (`changesAsked`) | unbounded: the user ends it by approving or declining |
| `revise` on `CheckSetup`, `GatherContext`, `ExploreCodebase`, `DraftTickets`, `WriteTicketFiles`, `PublishIssues` | 3 rounds, then `checkFailed` |

## Outside resources

| resource | fake |
| --- | --- |
| tracker | for a real tracker, a script standing in for its command-line tool that answers in that tool's format, keeps issues, comments, labels, blocking links and sub-issues in a hidden folder and logs each call, with a switch for no native blocking; for local files, a plain git repository whose `.scratch` folder is inspected after the run |
| setup-matt-pocock-skills configuration | a folder of configuration files in the fake repository, left out to exercise `setupMissing` |
| codebase | a plain git repository, only read by exploration and the spec reference, with code, a glossary, an ADR and a spec file |
| referenced web page | a folder of saved pages served to a script standing in for the fetch command, which logs each call |

## Conflicts

| conflict | order chosen |
| --- | --- |
| every slice is vertical / wide refactors are the exception | the exception wins for a wide refactor: expand, migrate, contract |
| CI green batch to batch / batches cannot stay green alone | the shared integration branch and final verify ticket win there only |
| no parent issue modified / each ticket a sub-issue of the source | the sub-issue link only; the parent is otherwise untouched |
| no code snippets / a prototype's decision-rich snippet | the exception wins for that snippet, trimmed |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `ToTickets`) | `ReviewBreakdown` | `approved`, `changesAsked`, `notApproved` |
| ticket writer | `CheckSetup`, `GatherContext`, `ExploreCodebase`, `DraftTickets`, `WriteTicketFiles`, `PublishIssues` | |
| implementing agent (out of run) | | |
| (check, decision, clock) | `CheckSetup`, `GatherContext`, `ExploreCodebase`, `DraftTickets`, `ChooseTracker`, `WriteTicketFiles`, `PublishIssues` | `provided`, `absent`, `gathered`, `explored`, `drafted`, `incomplete`, `published`, `revise`, `checkFailed`, `localFiles`, `issueTracker`, `timedOut` |
| (handler, join) | `TellSetup` | `setupMissing`, `failed` |

## Goals

- `ToTickets`'s outcome "the approved tickets are published to the configured tracker" (`published`): `ReviewBreakdown` (the approval), `PublishToTracker` (the publishing).
- `ToTickets`'s outcome "or nothing is published and the run says why": `TellSetup` (`setupMissing`); `ReviewBreakdown` (`notApproved`); any agent state (`checkFailed`, `failed`, `timedOut`). After a publishing state ends on `checkFailed`, `failed` or `timedOut`, some tickets may already be published: no rule can tell.
- `PublishToTracker`'s outcome "every approved ticket is published as its own file or its own issue": `ChooseTracker` (the form), then `WriteTicketFiles` or `PublishIssues`.
