# MAPPING: to-tickets (SKILL.md) → process `ToTickets`

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill). One process, `ToTickets`.

## Start parameters

| parameter | from the source | default |
| --- | --- | --- |
| `request` | "Break a plan, spec, or conversation…", "Work from whatever is already in the conversation context": the words the skill starts with | (required) |
| `reference` | "If the user passes a reference (a spec path, an issue number or URL) as an argument" | absent |
| `repo` | "Explore the codebase": the outside codebase (fake: `fixtures` → `repos/<case>`) | (required) |
| `trackerCli` | "a real issue tracker (GitHub, Linear, …)": the tracker's command line (fake: `tracker/tracker.mjs`) | (required) |
| `tracker` | "The issue tracker … should have been provided to you": `local` or `github` | absent |
| `readyLabel` | "Apply the `ready-for-agent` triage label unless instructed otherwise", the label vocabulary | `ready-for-agent` |
| `alreadyExplored` | "If you have not already explored the codebase" (a run remembers nothing) | `false` |

## Stages

| # | source words (quoted) | state | kind |
| --- | --- | --- | --- |
| 1 | "Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | `Gather` | agent work (Read, Bash on `repo` / `trackerCli`) → `context.md` |
| 2 | "If you have not already explored the codebase, do so" | `NeedExplore` | decision on `alreadyExplored` |
| 3 | "to understand the current state of the code. Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs… Look for opportunities to prefactor the code" | `Explore` | agent work → `exploration.md` (`## Glossary`, `## ADRs`, `## Prefactoring`) |
| 4 | "Break the work into tracer bullet tickets", vertical-slice rules, "Give each ticket its blocking edges", wide refactors as expand–contract | `Draft` | agent work → `breakdown.md` + variables `tickets`, `featureSlug` (one checklist) |
| 5 | "Present the proposed breakdown as a numbered list… Ask the user… Iterate until the user approves the breakdown." | `Quiz` | a person's step (form `breakdown`, showing `breakdown.md`); loop back to `Draft` |
| 6 | "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckTracker` (decision) + `AskTracker` (form with the notice) | setup check, placed right before the first step needing the tracker (patterns.md, "A notice…") |
| 7 | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`…" | `WriteLocal` | code (computed paths: handler writes them, code.md) |
| 8 | "A real issue tracker (GitHub, Linear, …) → publish one issue per ticket in dependency order…" | `PublishIssues` | agent work (Bash on `trackerCli`) → `published.md` + variable `published` |

## Sentences moved, left out, or engine-only

| sentence | where / why |
| --- | --- |
| `disable-model-invocation: true` | out of scope: the source's runtime (how the skill is triggered) |
| "Each slice is sized to fit in a single fresh context window" | prompt of `Draft` only (soft rule, no consequence: patterns.md) |
| "In either form, avoid specific file paths or code snippets… Exception: … a prototype…" | prompt of `Draft` only (soft rule) |
| "A completed slice is demoable or verifiable on its own" | `Draft` prompt; each ticket's acceptance criteria are required (checked: non-empty) |
| "Any prefactoring should be done first" | `Draft` check: a `prefactor` ticket is never blocked by a non-prefactor ticket and comes before them in numbering |
| "numbered from `01` in dependency order (blockers first)", "publish one issue per ticket in dependency order (blockers first)" | `Draft` check (engine): every blocker exists and has a smaller number, which also rules out cycles |
| "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | read as the publishing order (dependency order, which the Draft check guarantees); working the tickets afterwards is `out of scope` (after the process ends). Ambiguous: RESULT.md |
| "Do NOT close or modify any parent issue." | `PublishIssues` prompt; real path checks the fake tracker's log holds no `close`/`edit` on the parent |
| "The tickets are the same either way, only the shape of the blocking edges changes" | one `Draft`, one approved list `ticketList`, two publish branches |
| "When even the batches can't stay green alone… a final integrate-and-verify ticket" | `Draft` prompt + check: a ticket of kind `integrate` is blocked by every `migrate` ticket |
| `/setup-matt-pocock-skills` | out of run: the form's message tells the user to run it; or name the tracker in the form |
| "fetch it" for a URL | `Gather` agent reads it with its tools; a reference that cannot be read → `failed` |

## Required contents (lists)

| item | carried by | written by |
| --- | --- | --- |
| numbered list: **Title** | `tickets[].title` | `Draft` (`breakdown.md`) |
| **Blocked by** | `tickets[].blockedBy` (numbers) | `Draft` |
| **What it delivers** | `tickets[].delivers` | `Draft` |
| local file: `# <NN>: <Ticket title>` | `ticketList` | `WriteLocal` |
| local file: **What to build** | `delivers` | `WriteLocal` |
| local file: **Blocked by** (numbers/titles, or "None (can start immediately)") | `blockedBy` | `WriteLocal` |
| local file: **Status:** ready-for-agent | `readyLabel` | `WriteLocal` |
| local file: acceptance criteria checkboxes | `tickets[].criteria` | `WriteLocal` |
| issue: `## Parent` (when the source was an issue) | `reference` | `PublishIssues` (sub-issue via `--parent`) |
| issue: `## What to build`, `## Acceptance criteria`, `## Blocked by` (omitted when native edges set) | `ticketList` | `PublishIssues` |
| issue: label `ready-for-agent` | `readyLabel` | `PublishIssues` |

## Done when

| done when | kind of item | trigger |
| --- | --- | --- |
| context gathered, the reference's body and comments read | `context.md` | `Gather`: file exists; with a `reference`, it holds `## Reference`, else `failed` (another try cannot read it) |
| codebase explored | `exploration.md` | `Explore`: `## Glossary`, `## ADRs`, `## Prefactoring` present, else sent back (bounded, `checkFailed` at 3) |
| tickets drafted with blocking edges | `tickets`, `breakdown.md` | `Draft`: list parses, each has title/delivers/criteria/kind, blockers precede, prefactor first, expand–contract shape; `breakdown.md` names every title; else sent back (bounded) |
| "Iterate until the user approves" | the breakdown | `Quiz`: `approve` |
| one file per ticket | local | `WriteLocal`: `written` lists every path |
| one issue per ticket | tracker | `PublishIssues`: `published` maps every ticket number to an issue id, else `checkFailed` at once (outside effect) with `posted` |

## Otherwise / if not

| sentence | route |
| --- | --- |
| "If not [provided], tell the user to run `/setup-matt-pocock-skills`" | `CheckTracker:missing` → `AskTracker` (notice in the form message); answer → `CheckTracker` again; decline → end `unconfigured` |
| "If the user passes a reference" / none | `Gather` prompt: with none, work from `request` alone |
| "If you have not already explored" | `NeedExplore`: `explore` / `skip` |
| "unless instructed otherwise" (label) | `readyLabel` parameter |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's Blocked by" | `PublishIssues` prompt; the fake has native links (`--blocked-by`) |
| "If the source was an existing issue, make each ticket its sub-issue" | `PublishIssues` prompt (`--parent`); github path checks it |
| "Omit this section when blockers were set as native edges" | `PublishIssues` prompt |
| "otherwise" (local vs. real tracker) | `CheckTracker`: `local` / `github` / `missing` |

## Ends

| end | what the source requires | routes into it |
| --- | --- | --- |
| `published` | every approved ticket published, blockers first, each naming blockers; label applied; parent untouched | `WriteLocal`, `PublishIssues` |
| `cancelled` (new, patterns.md "Declines": no non-success end in the source) | nothing published | `Quiz` declined (`status: "cancelled"`) |
| `unconfigured` (named after the source's condition) | nothing published; the user was told to run `/setup-matt-pocock-skills` | `AskTracker` declined |
| `checkFailed` | `posted` says what the tracker already holds | `Draft`/`Explore` bound, `PublishIssues` incomplete |
| `failed`, `timedOut` (engine) | — | any agent state (`Gather` reference unreadable) |

## Loops

| loop | bound |
| --- | --- |
| `Quiz:revise` → `Draft` ("Iterate until the user approves") | a person's loop, unbounded |
| `Quiz:unclear` → `Quiz` (revise with no feedback: asked until given) | a person's loop |
| `Draft:invalid` → `Draft` (check on the agent's draft) | 3 tries, then `checkFailed` |
| `Explore:incomplete` → `Explore` | 3 tries, then `checkFailed` |

## People

| person | state |
| --- | --- |
| the user (approves the breakdown) | `Quiz` (form `breakdown`) |
| the user (configures the tracker) | `AskTracker` (form `tracker`) |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the codebase (glossary, ADRs, spec files) | `repo` | `fixtures/repos/<case>` (`app`, `legacy`, `bare`), written by `setup.sh` from `scripted/fake.json` |
| the issue tracker (issues, comments, sub-issues, blocking links, labels) | `trackerCli` | `fixtures/tracker/tracker.mjs` (+ `tracker-locked/` that refuses a second create), state in `issues.json`, every call in `log.jsonl` |
| the user's project (`.scratch/…`) | — | the instance's own files |

## Goals

Root outcome: "Every approved ticket is published in dependency order, each naming its blockers: one file per ticket under `.scratch/<feature-slug>/issues/` (local tracker) or one issue per ticket on the tracker, labelled, sub-issues of the source issue when there was one."

- the breakdown is grounded in the request and the reference → `Gather`
- titles use the glossary, respect ADRs, prefactoring found → `NeedExplore`, `Explore`
- tickets are vertical slices with blocking edges, numbered blockers first → `Draft`
- the breakdown is approved → `Quiz`
- the tracker is known → `CheckTracker`, `AskTracker`
- one file per ticket (local) → `WriteLocal`
- one issue per ticket, label, native edges, sub-issues → `PublishIssues`
