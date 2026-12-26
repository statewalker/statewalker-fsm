# Mapping: `source.md` to `out/processes/ToTickets`

Kinds: decision (code), agent, person wait (ask), end, loop.

## Stages, decisions, people, waits

| Source | State | Kind |
|---|---|---|
| "The issue tracker and triage label vocabulary should have been provided to you." | `ToTickets/ReadSetup` | decision (reads the setup) |
| "The issue tracker and triage label vocabulary should have been provided to you." | `ToTickets/CheckSetup` | decision |
| "If not, tell the user to run `/setup-matt-pocock-skills`." | `ToTickets/TellSetup` | person wait (notice) |
| "Work from whatever is already in the conversation context. If the user passes a reference ... fetch it and read its full body and comments." | `ToTickets/Gather` | agent |
| (no source sentence: answer q3, an unreadable reference) | `ToTickets/AskSource` | person wait |
| "If you have not already explored the codebase, do so to understand the current state of the code." / "Look for opportunities to prefactor the code" / "use the project's domain glossary vocabulary, and respect ADRs" | `ToTickets/Explore` | agent (skipping a repeat exploration is decided in its prompt) |
| "Break the work into **tracer bullet** tickets." / the vertical-slice rules / "Give each ticket its **blocking edges**" / "**Wide refactors are the exception**" / "In either form, avoid specific file paths or code snippets" | `ToTickets/Draft` | agent |
| "Present the proposed breakdown as a numbered list." / "Ask the user:" (granularity, edges, merge or split) | `ToTickets/Quiz` | person wait |
| "**How** depends on the tracker `/setup-matt-pocock-skills` configured" | `ToTickets/ChooseTracker` | decision |
| "**Local files** → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`" / local ticket template | `ToTickets/WriteFiles` | agent |
| "**A real issue tracker** ... → publish one issue per ticket in dependency order" / "Work the **frontier**" / "Do NOT close or modify any parent issue." / issue template | `ToTickets/PublishIssue` | agent, one ticket per visit |

Parallel groups: none. The source has no concurrent work, and the chart has none.

## Ends

| End | Reached from | What holds there |
|---|---|---|
| `published` | `WriteFiles`, `PublishIssue` | The user approved the breakdown and each approved ticket has a file (path checked) or an issue (agent's claim of a reference). |
| `setupMissing` | `TellSetup` | The tracker or the triage labels were not provided, the notice was closed or expired, and nothing was published. |
| `cancelled` | `Quiz`, `AskSource` | The user stopped or declined, and nothing was published. |
| `checkFailed` | `Gather`, `Explore`, `Draft`, `WriteFiles`, `PublishIssue` | An agent state used its 3 rounds without passing its rule. From `WriteFiles` or `PublishIssue`, some tickets may already be published. |
| `failed` | `Gather`, `Explore`, `Draft`, `WriteFiles`, `PublishIssue` | The state raised `failed`. From `WriteFiles` or `PublishIssue`, some tickets may already be published. |

`checkFailed` and `failed` are not in the source or in `rough.json`.

## Loops

| Source | Loop | Bound |
|---|---|---|
| "Iterate until the user approves the breakdown." | `Quiz` —changesRequested→ `Draft` → `Quiz` | the user's decision |
| (answer q3) | `Gather` —unreadable→ `AskSource` —provided→ `Gather` | the user's decision |
| "publish one issue per ticket in dependency order" | `PublishIssue` —issuePublished→ `PublishIssue` | number of tickets |
| (added: rule rejection) | `revise` on `Gather`, `Explore`, `Draft`, `WriteFiles`, `PublishIssue` | 3 rounds, then `checkFailed` |

## Sentences left out

| Source | Why |
|---|---|
| "disable-model-invocation: true" | Says how the skill is invoked; it is not a process step. |
| "name: to-tickets", the headings | Labels only; the name is carried by the process. |
| "For a purely linear chain that means top to bottom." | An illustration of the frontier rule; ticket numbering in dependency order already covers it. |

## Cast

| Role | States |
|---|---|
| user | `TellSetup`, `AskSource`, `Quiz` |
| agent | `Gather`, `Explore`, `Draft`, `WriteFiles`, `PublishIssue` |
| code (no role) | `ReadSetup`, `CheckSetup`, `ChooseTracker` |

## Goals

Root outcome: "When the user approved the breakdown, every approved ticket is published once, blockers first, as a local file or a tracker issue naming its blockers; otherwise no ticket is published."

- The user approved the breakdown: `ToTickets/Quiz`; holds at `published`.
- Every approved ticket is published: `ToTickets/WriteFiles`, `ToTickets/PublishIssue`; holds at `published`.
- Each is published once: `ToTickets/PublishIssue` (counts `issues`; its prompt searches the tracker first), `ToTickets/WriteFiles` (one path per ticket); holds at `published`.
- Blockers first: `ToTickets/Draft` (every blocker has a smaller number), kept by `PublishIssue` and `WriteFiles`; holds at `published`. The rules do not check the order in which `WriteFiles` writes.
- As a local file or a tracker issue naming its blockers: `ToTickets/WriteFiles`, `ToTickets/PublishIssue`; holds at `published`. Blocker names rest on the agent.
- Otherwise no ticket is published: `ToTickets/TellSetup`, `ToTickets/Quiz`, `ToTickets/AskSource`; holds at `setupMissing` and `cancelled`. It is not guaranteed at `checkFailed` or `failed` once publishing has started.
