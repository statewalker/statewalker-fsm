# MAPPING: to-tickets → `ToTickets`

Source: the `to-tickets` agent skill (`source.md`). One process, `ToTickets`, no children.

## Start parameters

| parameter | source words | notes |
| --- | --- | --- |
| `request` | "Work from whatever is already in the conversation context" | the conversation / plan text the skill starts with |
| `reference` | "If the user passes a reference (a spec path, an issue number or URL) as an argument" | optional; a spec path or an issue number |
| `tracker` | "The issue tracker … should have been provided to you" | `local` or `issues`; not given → asked (CheckSetup) |
| `trackerCommand` | "the tracker `/setup-matt-pocock-skills` configured" | the CLI of the configured tracker (default `gh`); the fake is `tracker` |
| `readyLabel` | "triage label vocabulary"; "Apply the `ready-for-agent` triage label unless instructed otherwise" | default `ready-for-agent` |
| `repo` | "Explore the codebase" | the codebase's folder (outside resource) |
| `alreadyExplored` | "If you have not already explored the codebase" | boolean, default `false` (patterns.md: optional step) |

## Stages

| # | source words (quoted) | state | kind | notes |
| --- | --- | --- | --- | --- |
| 0 | "The issue tracker and triage label vocabulary should have been provided to you." | `CheckSetup` | decision (data) | `given` / `missing` on `tracker`; the label has the source's default, so only the tracker can be missing |
| 0b | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskSetup` | person's step | form `setup` whose message is the notice; answer gives `tracker`; decline → end `unconfigured` (patterns.md, "A notice") |
| 1 | "Work from whatever is already in the conversation context. If the user passes a reference … fetch it and read its full body and comments." | `Gather` | agent work | writes `context.md`; returns `parentIssue` (the issue number when the reference is an issue, else `""`). An unreadable reference → writes nothing → `failed` |
| 2 | "Explore the codebase (optional) … If you have not already explored the codebase, do so" | `ExploreDecision` | decision (data) | `explore` / `skip` on `alreadyExplored` |
| 2b | "understand the current state of the code. … domain glossary vocabulary, and respect ADRs … Look for opportunities to prefactor" | `Explore` | agent work | checklist: glossary, ADRs, prefactoring → `exploration.md` with three headings; missing headings → `failed` (check fails at once: another try with the same repo cannot help much; see RESULT) |
| 3 | "Break the work into tracer bullet tickets." + `<vertical-slice-rules>` + "Give each ticket its blocking edges" + "Wide refactors are the exception … expand–contract" | `Draft` | agent work | returns `tickets` (list) and `featureSlug`; trigger checks the structure (below) and sends back with `Check: …` |
| 3c | (engine) "numbered from `01` in dependency order (blockers first)", "Any prefactoring should be done first", "each batch its own ticket blocked by the expand", "a ticket blocked by every migrate batch" | `Draft` trigger | check, loop with no person | bounded: 3 failed checks → `checkFailed` (root end) |
| 4 | "Present the proposed breakdown as a numbered list. For each ticket, show: Title, Blocked by, What it delivers" | `Quiz` handler | code | writes `breakdown.md` from `ticketList`, shown with the form |
| 4b | "Ask the user: granularity? blocking edges correct? merged or split?" | `Quiz` | person's step | form `breakdown`: `decision` (approve / revise) + `feedback` |
| 4c | "Iterate until the user approves the breakdown." | `Quiz` → `Draft` | loop (person-driven, unbounded) | `revise` carries `feedback` to Draft (variable + reason) |
| 5 | "Publish the approved tickets. How depends on the tracker" | `PublishRoute` | decision (data) | `local` / `issues` on `tracker` |
| 5a | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order … Use the per-ticket file template" | `WriteLocal` | code | computed paths → handler writes them (code.md); lists them in `written`; template filled from `ticketList`, status = `readyLabel` |
| 5b | "A real issue tracker → publish one issue per ticket in dependency order … native blocking relationship … sub-issue … Apply the `ready-for-agent` triage label" | `RenderIssues` (code) + `PublishIssues` (agent) | code + agent work | code renders each body from the issue template (`issueBodies`); the agent posts them with the tracker's CLI and returns `posted` |
| 5c | "Do NOT close or modify any parent issue." | `PublishIssues` prompt | rule | checked on the real path through the fake's `log.jsonl` (no `close`/`edit` on the parent) |

## Sentences moved or left out

| source words | where / why |
| --- | --- |
| "Each slice is sized to fit in a single fresh context window" | kept as a drafting rule in `prompts/Draft.md` (it sizes the tickets, it does not split this process's work) |
| "Make the change easy, then make the easy change." | `prompts/Explore.md` (prefactor opportunities) and `prompts/Draft.md` (prefactor tickets first) |
| "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | out of scope: how the published tickets are later worked, after this process ends; the publishing order (blockers first) is checked by `Draft` (dependency numbering) and kept by `WriteLocal` / `PublishIssues` |
| "the tickets are agent-grabbable by construction" | context for the label; no step |
| "When even the batches can't stay green alone, … a final integrate-and-verify ticket" | `Draft` check: an `integrate` ticket is blocked by every `migrate` ticket |
| "In either form, avoid specific file paths or code snippets … Exception: prototype snippet" | `prompts/Draft.md` (a writing rule, not checked: soft rule with no consequence) |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's Blocked by" + "Omit this section when blockers were set as native edges" | the fake tracker has native links (`tracker link`); `RenderIssues` omits the Blocked-by section, `PublishIssues` sets the links |
| `disable-model-invocation: true` (front matter) | out of scope: the source runtime's invocation setting |
| "If the source was an existing issue, make each ticket its sub-issue (tracker doc's operation)" | `PublishIssues`, when `parentIssue` is given; the tracker doc's operation is the fake CLI's `sub-issue` |
| "(edges as text in one file per ticket locally, or native blocking links on a real tracker)" (description) | same as 5a/5b |

## Required contents

| list item | carried by | written at |
| --- | --- | --- |
| quiz list: Title, Blocked by, What it delivers | `ticketList[].title`, `.blockedBy`, `.delivers` | `Draft` (agent), shown by `Quiz` in `breakdown.md` |
| local file: `# <NN>: <title>`, What to build, Blocked by (or "None (can start immediately)"), Status, acceptance criteria | `ticketList[]` + `readyLabel` | `WriteLocal` |
| issue: Parent (when the source was an issue), What to build, Acceptance criteria, (Blocked by omitted: native edges) | `issueBodies[]`, `parentIssue` | `RenderIssues`, posted by `PublishIssues` |
| issue label `ready-for-agent` | `readyLabel` | `PublishIssues` |

## Done-when

| done when | item kind | trigger |
| --- | --- | --- |
| "Iterate until the user approves the breakdown" | breakdown | `Quiz` (`approved`) |
| tickets valid (numbering, edges, prefactor first, expand–contract) | ticket list | `Draft` |
| "one file per ticket … never a single combined file" | local ticket | `WriteLocal` sets `written` with one path per ticket; paths check the files |
| "publish one issue per ticket" | tracker ticket | `PublishIssues` (`posted` has an issue for every ticket) |

## Otherwise / if not

| source words | route |
| --- | --- |
| "If not, tell the user to run /setup-matt-pocock-skills" | `CheckSetup:missing` → `AskSetup` |
| "If the user passes a reference" (if not) | `Gather` works from `request` alone (prompt) |
| "If you have not already explored" (if you have) | `ExploreDecision:skip` → `Draft` |
| "A ticket with no blockers can start immediately" | template text "None (can start immediately)" |
| "unless instructed otherwise" (the label) | `readyLabel` parameter |
| "where it has one; otherwise set each ticket's Blocked by" | the fake has native links; the text form is not run (RESULT) |
| "If the source was an existing issue" (if not) | no sub-issue, no Parent section |

## Ends

| end | when | required of it |
| --- | --- | --- |
| `published` | tickets written locally or posted | local: one file per ticket at `.scratch/<slug>/issues/<NN>-<slug>.md`; tracker: every ticket has an issue id in `posted` |
| `unconfigured` | (engine) the user declines to give the tracker | nothing published |
| `cancelled` | (engine) the user declines the quiz | nothing published |
| `checkFailed` | (engine) the draft fails its check three times, or the tracker did not take every ticket | `posted` says what the tracker already holds (tracker case) |
| `failed` / `timedOut` | (engine) an agent fails (unreadable reference, unreadable repo) or times out | nothing published |

## Loops

- `Quiz` → `Draft` (revise): person-driven, unbounded ("Iterate until the user approves").
- `Quiz` → `Quiz` (`unclear`): a revise with no feedback is asked again (asked until given).
- `Draft` → `Draft` (`checkRejected`): no person, bounded to 3 attempts per entry → `checkFailed`.

## People

- the user: `AskSetup`, `Quiz` (role `user`).
- whoever runs `/setup-matt-pocock-skills`: out of run; the run asks for the tracker instead, and stops at `unconfigured` when they decline.

## Outside resources

| resource | fake |
| --- | --- |
| the conversation context | `request` parameter text |
| a spec file (reference) | `fixtures/specs/*.md` |
| the issue tracker (issues, comments, labels, native links, sub-issues) | `fixtures/tracker/` + `fixtures/bin/tracker` CLI, log in `fixtures/tracker/log.jsonl` |
| the codebase (glossary, ADRs) | `fixtures/repo/` (`CONTEXT.md` glossary, `docs/adr/`) |
| the user's project (for `.scratch/`) | the instance's files (agent-skill rule: project files are output files at the same relative paths) |

## Goals

Root outcome: "The approved tickets are published: one file per ticket under `.scratch/<featureSlug>/issues/` (local tracker) or one issue per ticket with native blocking links and the ready label (issue tracker); or the run ends `unconfigured`, `cancelled`, `checkFailed` or `failed`."

- tracker known → `CheckSetup` / `AskSetup`
- the work to break down is in hand → `Gather`
- the code's glossary, ADRs and prefactorings are known (when not already explored) → `ExploreDecision` / `Explore`
- a valid ticket list with blocking edges → `Draft`
- the user approved it → `Quiz`
- one file per ticket, locally → `PublishRoute` / `WriteLocal`
- one issue per ticket, with edges, sub-issue and label → `PublishRoute` / `RenderIssues` / `PublishIssues`
