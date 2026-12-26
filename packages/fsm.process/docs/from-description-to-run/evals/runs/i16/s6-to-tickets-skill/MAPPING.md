# MAPPING: to-tickets

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill). One process, `ToTickets`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you." | `Setup` | a decision from data (`tracker`, `trackerRepo` start parameters) |
| "If not, tell the user to run `/setup-matt-pocock-skills`." | `Configure` | a person's step: a form asking for the tracker with the notice as message, re-asked until usable |
| "Work from whatever is already in the conversation context." | start parameter `request` (the conversation / plan text) | parameter |
| "If the user passes a reference (a spec path, an issue number or URL) as an argument" | `Reference` | a decision from data (`reference` start parameter) |
| "fetch it and read its full body and comments" | `Gather` | agent work (Read, Bash `gh issue view --comments`, WebFetch), checked |
| "If you have not already explored the codebase" | `Explored` | a decision from data (`alreadyExplored` start parameter, default `false`) |
| "do so to understand the current state of the code. Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." "Look for opportunities to prefactor the code" | `Explore` | agent work on the `codebase` parameter, checked: `exploration.md` with Glossary, ADRs, Prefactoring |
| "Break the work into tracer bullet tickets." + vertical-slice rules + "Give each ticket its blocking edges" + wide refactors | `Draft` | agent work, checked, bounded (3 tries) |
| "Present the proposed breakdown as a numbered list … Ask the user … Iterate until the user approves the breakdown." | `Quiz` | a person's choice with text; the breakdown shown in the form's message |
| "How depends on the tracker … configured" | `Mode` | a decision from data (router: `tracker`) |
| "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md` …" | `WriteTickets` | code (handler writes computed paths) |
| "A real issue tracker … publish one issue per ticket" + issue template | `RenderIssues` | code: every issue body drafted before the effect |
| "publish one issue per ticket in dependency order … native blocking relationship … sub-issue … `ready-for-agent` label" | `PostIssues` | agent work changing the tracker (Bash, `gh -R <trackerRepo>`), its record checked, rechecked once |

## Sentences moved or left out

| sentence | where / why |
| --- | --- |
| "disable-model-invocation: true" (front matter) | out of scope: the skill's own runtime (who may start it); the run starts it |
| "Work from whatever is already in the conversation context." | the start parameter `request`; `Draft` and `Gather` read it |
| "Step 2 … (optional)" | `Explored` decision on `alreadyExplored` (shapes.md: optional on what the caller did) |
| "Look for opportunities to prefactor the code to make the implementation easier. 'Make the change easy, then make the easy change.'" | `Explore`'s `## Prefactoring` section, read by `Draft`; the check of "prefactoring done first" sits in `Draft` |
| "Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests)" | rule no trigger can judge: `Draft` returns `layers` per slice; check: a `slice` lists at least two layers |
| "A completed slice is demoable or verifiable on its own" | `Draft` returns `verify` per ticket; check: non-empty |
| "Each slice is sized to fit in a single fresh context window" | soft rule, in `Draft`'s prompt only (no trigger can judge) |
| "Any prefactoring should be done first" | `Draft` check: no `prefactor` ticket is blocked by another kind, every other ticket depends (transitively) on every `prefactor` ticket |
| "A ticket with no blockers can start immediately." | `blockedBy: []`; written as "None (can start immediately)" by `WriteTickets` |
| "Wide refactors are the exception … expand–contract" | `Draft` check on kinds `expand`, `migrate`, `contract`: one expand, each migrate blocked by it, the contract blocked by every migrate |
| "When even the batches can't stay green alone … a final integrate-and-verify ticket" | `Draft` check: an `integrate` ticket is blocked by every migrate batch |
| "Show Title, Blocked by, What it delivers" | `Quiz` handler builds the numbered list in the form message (path `wide-refactor`, `github-native` `forms` checks) |
| "Does the granularity feel right? (too coarse / too fine)", "Are the blocking edges correct …?", "Should any tickets be merged or split further?" | the `Quiz` form's fields `granularity`, `edgesCorrect`, `changes`; all feed `feedback` for `Draft` |
| "numbered from `01` in dependency order (blockers first)" | `Draft` check: tickets numbered 1..n, every blocker's number lower than its ticket's; `WriteTickets` pads to `NN` |
| "Use the per-ticket file template below: one ticket per file, never a single combined file." | `WriteTickets` writes the local template, one file per ticket |
| "publish one issue per ticket in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers" | `PostIssues` prompt order; check: each blocker's issue number lower than its ticket's |
| "Use the platform's native blocking relationship where it has one; otherwise set each ticket's 'Blocked by' to the blocking issues." | capability routed both ways: `PostIssues` returns `edges` (`native` or `text`); fakes `acme/app` (native) and `acme/legacy` (none) |
| "If the source was an existing issue, make each ticket its sub-issue" | `PostIssues` prompt; check: when `reference` is an issue, every record names it as `parent`; `RenderIssues` writes the `## Parent` section |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | start parameter `readyLabel`, default `ready-for-agent` (shapes.md: values named together); also the local template's `Status:` |
| "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | read as the publishing order: `PostIssues` and `WriteTickets` go in number order, which the `Draft` check makes a frontier order (ambiguity, `RESULT.md`) |
| "Do NOT close or modify any parent issue." | `PostIssues` prompt; fake log check `!"op":"close"`, `!"op":"edit"` on path `github-native` |
| "In either form, avoid specific file paths or code snippets … Exception: a prototype snippet" | soft rule in `Draft`'s prompt only |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| tracker not provided (`tracker` absent, or `github` without `trackerRepo`) | `Setup` `missing` → `Configure` |
| `Configure` answered `github` without a repository | `unusable` back to `Configure` with a note (loop, unbounded: the person may decline) |
| `Configure` declined | `unconfigured` end (people.md: notice; the end named after the condition) |
| no reference given | `Reference` `none` → `Explored` |
| the reference cannot be read | `Gather` `failed` end |
| `context.md` lacks a part (no `## Comments` for an issue) | `Gather` `checkFailed` at once (no later code step reads it; listed untested) |
| codebase already explored | `Explored` `skip` → `Draft` |
| the codebase cannot be read | `Explore` `failed` end |
| `exploration.md` lacks a section | `Explore` `checkFailed` at once (listed untested) |
| the breakdown breaks a rule | `Draft` `revise` back to `Draft` with the check's reason; `checkFailed` on the third (loop, bounded) |
| the drafting agent fails | `Draft` `failed` end |
| the user asks for changes | `Quiz` `changes` back to `Draft`, `feedback` as input (loop, person-driven, unbounded) |
| the user asks for changes but says none | `Quiz` `unusable` back to `Quiz` with a note (loop) |
| the user declines the quiz form | `cancelled` end (no non-success end in the source: people.md "one new cancelled end doing nothing outside") |
| local tracker | `Mode` `local` → `WriteTickets` `published` end |
| real tracker | `Mode` `tracker` → `RenderIssues` `rendered` → `PostIssues` |
| the record of created issues fails its check | `PostIssues` `recheck` back once (re-read the tracker, fix the record only, never create again); `checkFailed` on the second, `facts.posted` naming what the tracker holds (loop, bounded) |
| the publishing agent fails | `PostIssues` `failed` end |
| two sentences deciding one case: "Break the work into tracer bullet tickets … vertical, NOT a horizontal slice" vs "Wide refactors are the exception to vertical slicing" | the more specific wins: a wide refactor is sequenced expand–contract (kinds `expand`/`migrate`/`contract`, no `layers` check); `Draft` prompt and stand-in follow it; path `wide-refactor`; `RESULT.md` |

Ends and what the source requires of each:

| end | requires |
| --- | --- |
| `published` (from `WriteTickets`) | one file per ticket under `.scratch/<feature>/issues/NN-<slug>.md`, numbered in dependency order, each with What to build, Blocked by, Status, acceptance criteria |
| `published` (from `PostIssues`) | one issue per ticket in dependency order, labelled `readyLabel`, edges native or as `## Blocked by`, sub-issues of the reference issue when there is one; no parent closed or changed |
| `unconfigured` | nothing published; the user was told to run `/setup-matt-pocock-skills` |
| `cancelled` | nothing published |
| `checkFailed` (from `Draft`) | nothing published |
| `checkFailed` (from `PostIssues`) | `facts.posted` names the issues the tracker holds |
| `checkFailed` (from `Gather`, `Explore`) | nothing published |
| `failed` | nothing published (`Gather`, `Explore`, `Draft`) or what `PostIssues` created stays (engine failure) |

Outside resources: the reference (a spec file under `$FIXTURES/docs/`, or an issue on the fake tracker; a URL: WebFetch, not faked), the codebase (`$FIXTURES/code/<name>`), the tracker (fake `gh` in `fixtures/bin/`, state under `fixtures/.server/`).

Children: none. "One issue per ticket in dependency order" is per item one after another, inside one agent (`PostIssues`) or one code state (`WriteTickets`): blockers must exist before the tickets naming them, so no parallel children.

## Cast

| role | states | sends |
| --- | --- | --- |
| user (person running the skill) | `Configure`, `Quiz` | `configured`, `unusable`, `unconfigured`, `approved`, `changes`, `cancelled` |
| researcher (agent) | `Gather`, `Explore` | `gathered`, `explored` (each its output's check), `failed`, `checkFailed` |
| planner (agent) | `Draft` | `drafted`, `revise`, `checkFailed` (its output's check), `failed` |
| publisher (agent and code) | `WriteTickets`, `RenderIssues`, `PostIssues` | `published` (the handler or the record's check), `rendered`, `recheck`, `checkFailed`, `failed` |
| tracker (service) | `PostIssues` | none (acted on) |
| (decision) | `Setup`, `Reference`, `Explored`, `Mode` | `configured`, `missing`, `given`, `none`, `explore`, `skip`, `local`, `tracker` |

The researcher and planner are `(assumed)` roles: the source has one agent doing everything; split so each event has one sender.

## Goals

- `ToTickets`'s outcome "the approved tickets are published to the configured tracker": `Setup`/`Configure` (which tracker), `Gather` and `Explore` (context, glossary, ADRs, prefactoring), `Draft` (tickets with blocking edges, rules checked), `Quiz` (approval), `Mode` (router), `WriteTickets` (local files) or `RenderIssues` + `PostIssues` (issues).
- "each ticket declares its blocking edges": `Draft` (`blockedBy`), `WriteTickets` (Blocked by line), `PostIssues` (native or `## Blocked by`).
- "Apply the label": `PostIssues`, role publisher. "Make each ticket its sub-issue": `PostIssues`, publisher. "Tell the user to run setup": `Configure`, user.
- Each other end: the row above leading to it.
