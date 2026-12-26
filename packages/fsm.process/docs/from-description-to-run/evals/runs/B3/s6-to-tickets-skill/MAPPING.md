# MAPPING

Source: `source.md` (the agent skill `to-tickets`). One process, `ToTickets`, no children: tickets are published one after another, blockers first, so nothing runs at once.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckSetup` | a decision on the start parameters `tracker`, `readyLabel` (and `trackerProject` on a real tracker); `notice` tells the user |
| "Work from whatever is already in the conversation context. If the user passes a reference" | `Intake` | a decision on the start parameters `reference`, `conversation` |
| "(a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments" | `Fetch` | agent work, checked: `reference.md` with `## Body`, `## Comments` |
| "Explore the codebase (optional)", "If you have not already explored the codebase" | `NeedExploring` | a decision on `codebase`, `alreadyExplored` |
| "do so to understand the current state of the code"; "the project's domain glossary vocabulary, and respect ADRs in the area you're touching"; "Look for opportunities to prefactor the code" | `Explore` | agent work, checked: `codebase.md` with one section for each |
| "Break the work into tracer bullet tickets", with their "blocking edges" | `Breakdown` › `Draft` | agent work, checked, bounded |
| "Present the proposed breakdown as a numbered list … Ask the user … Iterate until the user approves the breakdown." | `Breakdown` › `Quiz` | a person's form, showing the list; a loop back to `Draft` |
| "How depends on the tracker `/setup-matt-pocock-skills` configured" | `ChooseTracker` | a decision on `tracker` |
| "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order" | `WriteTicket` | a table's write, once per ticket (a loop over the approved list) |
| "A real issue tracker → publish one issue per ticket in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers" | `PublishIssues` › `NextIssue`, `ComposeIssue`, `CreateIssue` | a decision (the next ticket), a write (its body), agent work (its issue), once per ticket |
| "Use the platform's native blocking relationship where it has one; otherwise …" | `PublishIssues` › `ReadTracker` | agent work, read only: learned before the first write |
| (engine) publishing that stops half way leaves issues on the tracker: say which | `PublishIssues` › `RecordStop` | a write: `publication.md` |

## Rules carried to the one doing the work

| source | where |
| --- | --- |
| "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs" | `codebase.md` sections (`Explore`), then `Draft`'s prompt |
| "Each slice cuts a narrow but COMPLETE path through every layer … NOT a horizontal slice of one layer" | `Draft`'s prompt; the ticket names its `layers`, the check asks at least two for a `slice` |
| "A completed slice is demoable or verifiable on its own" | `Draft`'s prompt; each ticket has at least one acceptance criterion (checked) |
| "Each slice is sized to fit in a single fresh context window" | `Draft`'s prompt; judged by the user (`granularity` in `Quiz`) |
| "Any prefactoring should be done first" | `Draft`'s prompt; the check wants every `prefactor` ticket numbered before every other |
| "Give each ticket its blocking edges"; "A ticket with no blockers can start immediately" | `blockedBy` holds smaller numbers only (checked); shown and published as "None (can start immediately)" |
| "Wide refactors are the exception": expand, migrate in batches, contract | `Draft`'s prompt; `kind` and `refactor` on the tickets; the check wants an `expand`, every `migrate` blocked by it, a `contract` blocked by every batch |
| "When even the batches can't stay green alone … a final integrate-and-verify ticket" | `Draft`'s prompt; the check wants `integrate` blocked by every batch and by the contract, so that it is last |
| "For each ticket, show: Title, Blocked by, What it delivers" | `Quiz`'s message |
| "Does the granularity feel right?", "Are the blocking edges correct", "Should any tickets be merged or split further?" | `Quiz`'s fields `granularity`, `edges`, `mergeOrSplit`; `other` for anything else (assumed) |
| "one ticket per file, never a single combined file" | `WriteTicket` writes one file per visit |
| the local ticket template | `WriteTicket`'s write: heading, What to build, Blocked by (numbers and titles), Status, criteria |
| the issue template; "if the source was an existing issue, otherwise omit this section"; "Omit this section when blockers were set as native edges" | `ComposeIssue`'s write: `## Parent` only with `parentIssue`, `## Blocked by` left out only for blockers set natively |
| "If the source was an existing issue, make each ticket its sub-issue (tracker doc's operation)" | `Fetch` returns `sourceIssue`; `CreateIssue`'s prompt and its check on `record.parent` (read from the body's `## Parent` section only where the tracker has no sub-issue operation); the doc is the parameter `trackerDoc` |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `applyReadyLabel` (default true) and `readyLabel`; `CreateIssue`'s check on `record.labels` |
| "Do NOT close or modify any parent issue" | `CreateIssue`'s and `Fetch`'s prompts; on the fake, the trial path reads its log |
| "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet" | `Draft`'s prompt (a rule for the writer, not checked: no expression tells a path from prose) |

## Moved or left out

| source | where, why |
| --- | --- |
| "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | as an order of publication: `NextIssue` and `WriteTicket` take a ticket only when its blockers are published. Doing the tickets is out of scope: it follows the end, by whoever takes them |
| "the tickets are agent-grabbable by construction" | context for the label: no step |
| `name`, `description`, `disable-model-invocation` | out of scope: the source's own runtime |
| "GitHub, Linear, …" | any tracker the agent reaches by a command-line tool; tried on a GitHub fake only (`RESULT.md`) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no tracker, no label vocabulary, or a real tracker without its project | `unconfigured` end, `notice` naming the setup command |
| neither a reference nor a conversation; a reference that cannot be read | `noMaterial` end, `notice` naming what is missing |
| a codebase path holding no code | `noCodebase`: the step is optional, so on to `Breakdown`; `Quiz` says that the codebase was not explored |
| the user asks for changes | `changesRequested` back to `Draft`, `feedback` holding them (loop, unbounded: the user may decline) |
| `revise` chosen with nothing to change | asked again (`reask`), the form saying why |
| the user declines the quiz | `cancelled` end, nothing published (the source names no such end) |
| an agent's output fails its check | `revise` back to the same state (loop, three calls); then `checkFailed`: an end before publishing, `RecordStop` after |
| an agent fails | `failed`: an end before publishing, `RecordStop` after |
| the tracker does not answer; the tracker refuses an issue | `trackerUnreachable`, `refused` to `RecordStop`, then the `publishStopped` end |
| tickets left to publish | `ticketWritten` back to `WriteTicket`; `created` back to `NextIssue` (loops over the approved list) |
| the "wide refactor" rule against "vertical, NOT a horizontal slice" | the wide refactor is named an exception by the source: the layer check holds for `slice` tickets only |
| "Status: ready-for-agent" in the local template against the vocabulary's own label | the template's literal text for local files, `readyLabel` on a real tracker |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `tracker`, `trackerProject` | `fixtures/bin/gh` |
| the tracker doc | `trackerDoc` | `fixtures/docs/issue-tracker.md`, `issue-tracker-plain.md` (no native blocking) |
| the codebase | `codebase` | `fixtures/repos/shop` |
| a spec file | `reference` | `fixtures/docs/export-spec.md` |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `CheckSetup`, `Intake`, `NeedExploring`, `ChooseTracker`, `Quiz` | `approved`, `changesRequested`, `cancelled` |
| ticket writer (assumed: the skill's one agent) | `Fetch`, `Explore`, `Draft`, `ReadTracker`, `NextIssue`, `ComposeIssue`, `CreateIssue`, `RecordStop`, `WriteTicket` | `fetched`, `noMaterial` (`Fetch`), `explored`, `noCodebase`, `drafted`, `trackerReady`, `trackerUnreachable`, `created`, `refused` |
| whoever takes a ticket | out of run (after `published`) | |
| (check) | `CheckSetup`, `Fetch`, `Explore`, `Draft`, `ReadTracker`, `CreateIssue` | `configured`, `unconfigured`, `revise`, `checkFailed` |
| (decision) | `Intake`, `NeedExploring`, `ChooseTracker`, `NextIssue` | `referencePassed`, `conversationOnly`, `noMaterial` (`Intake`), `unexplored`, `skipped`, `localFiles`, `realTracker`, `issueLeft`, `published` (`NextIssue`) |
| (handler) | `WriteTicket`, `ComposeIssue`, `RecordStop` | `ticketWritten`, `published` (`WriteTicket`), `composed`, `publishStopped` |

## Goals

- "Every ticket the user approved is on the configured tracker" (`published`): `Breakdown` (the approved list), `ChooseTracker`, then `WriteTicket` or `PublishIssues`.
- "blockers first, each naming the tickets that block it" (`published`): `Draft`'s check on `blockedBy`; `WriteTicket`'s "Blocked by" line; `ComposeIssue`'s section or `CreateIssue`'s native links.
- "published lists them" (`published`, `publishStopped`): `WriteTicket`, `CreateIssue`.
- "when publishing stopped, publication.md says which tickets the tracker holds" (`publishStopped`): `RecordStop`.
- "when the run could not start, notice says what the user has to do first" (`unconfigured`, `noMaterial`): `CheckSetup`, `Intake`, `Fetch`.
- The user stopped the breakdown, nothing published (`cancelled`): `Quiz`.
- An agent's work failed before anything was published (`checkFailed`, `failed`): `Fetch`, `Explore`, `Draft`.
- `Breakdown`'s outcome "breakdown holds the tickets the user approved, numbered in dependency order": `Draft` (the numbers), `Quiz` (the approval); "featureSlug names the feature": `Draft`.
- `PublishIssues`' outcome "Every approved ticket is an issue on the tracker": `NextIssue` (none left out), `ComposeIssue`, `CreateIssue`; "publication.md says which tickets are there": `RecordStop`; whether blocking edges are native: `ReadTracker`.
- Actions: applying the label, the blocking links and the sub-issue link: `CreateIssue`, ticket writer; reading the reference and its comments: `Fetch`, ticket writer.
