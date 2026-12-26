# MAPPING: to-tickets → `ToTickets`

Source: `scenarios/s6-to-tickets-skill/source.md`, an agent skill ("To Tickets"). One process, `ToTickets`, flat: no stage of the source has a goal of its own worth a composite, and publishing is per item but done in order by one actor (no children: children.md, "Per item, one after another" — here the publisher works the list itself).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Setup` | a decision from data on the start parameters `tracker`, `trackerRepo`: `configured`, `unconfigured` (the end saying what to do), `unsupported` (assumed, narrowing) |
| "Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | `Gather` | agent work: `context.md` (the request, the reference's full body and comments), `sourceIssue` |
| "If you have not already explored the codebase, do so" | `Explored` | a decision on the start parameter `alreadyExplored` (default `false`): `explore`, `skip` (shapes.md, optional on what the caller did) |
| "to understand the current state of the code. Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." "Look for opportunities to prefactor the code" | `Explore` | agent work on the codebase `repo`: `exploration.md` with `## Glossary`, `## ADRs`, `## Prefactoring` |
| "Break the work into tracer bullet tickets." + the vertical-slice rules + "Give each ticket its blocking edges" + the wide-refactor paragraph | `Draft` | agent work: the variable `tickets` (each ticket's number, title, slug, kind, layers, blockedBy, delivers, criteria), `featureSlug`; checked, bounded |
| "Present the proposed breakdown as a numbered list. For each ticket, show: Title, Blocked by, What it delivers" + the three questions + "Iterate until the user approves the breakdown." | `Quiz` | a person's choice with text (the user): `approved`, `changesAsked` (back to `Draft` with the feedback), `unusable` (a change asked with no text, re-asked), `cancelled` (a decline) |
| "How depends on the tracker /setup-matt-pocock-skills configured" | `Mode` | a decision from data on `tracker`: `local`, `github` |
| "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from 01 in dependency order (blockers first). Each file's "Blocked by" lists the numbers/titles it depends on. Use the per-ticket file template" | `PublishLocal` | code: a handler writes a file per ticket at its computed path (code.md: computed paths are a handler's), `written` lists them |
| "A real issue tracker (GitHub, Linear, …) → publish one issue per ticket in dependency order …native blocking relationship … otherwise … "Blocked by" … sub-issue … `ready-for-agent` triage label" | `PublishIssues` | agent work on the outside system (the tracker, through `gh -R <trackerRepo>`): its record `issues`, `edges`, `parent` and `published.md`; the record checked, one re-read |
| (engine) the setup check routes to the start | `Setup` | serves "should have been provided to you" |

## Sentences moved, narrowed or left out

| sentence | where, why |
| --- | --- |
| `disable-model-invocation: true` (front matter) | out of scope: the source's runtime (who may start the skill); the run is started by its caller |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | the `unconfigured` end; the trigger assigns `todo` with the sentence for the caller (people.md, notice: a source asking for a setup first ends on an end named after the condition) |
| "the triage label vocabulary" | one parameter per value used (shapes.md): `readyLabel`, default `ready-for-agent` (step 5's "unless instructed otherwise" is passing another value) |
| "A real issue tracker (GitHub, Linear, …)" | narrowed to GitHub (a fake `gh`); any other `tracker` value ends on `unsupported` (assumed). Also in `RESULT.md` |
| "Work from whatever is already in the conversation context" | the start parameter `request` (the conversation's words); `reference` a parameter of its own |
| "(optional)" in "Explore the codebase (optional)" | the same as "If you have not already explored": `alreadyExplored` |
| "Make the change easy, then make the easy change." | a sentence of the `Explore` prompt (prefactoring opportunities) and the `Draft` rule "prefactor tickets first" |
| "Each slice is sized to fit in a single fresh context window" | a soft rule: stays in the `Draft` prompt, no check (chart.md: only a binding fact fails a check) |
| "A completed slice is demoable or verifiable on its own" | the `Draft` check: every ticket has at least one acceptance criterion (`criteria`), its demo; the rest in the prompt |
| "Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests)" | a rule no trigger can judge from text: the agent returns `layers` per ticket (agents.md); the check asks a `slice` to name at least two layers, `tests` among them |
| "Any prefactoring should be done first" | the `Draft` check: every `prefactor` ticket is numbered before every other ticket |
| "Give each ticket its blocking edges … A ticket with no blockers can start immediately." | `blockedBy` per ticket; the check: each blocker is an earlier ticket (numbered in dependency order, so no cycle and no unknown ticket) |
| "Wide refactors … expand–contract … migrate batches each blocked by the expand … contract blocked by every migrate batch" | the `Draft` check (kinds `expand`, `migrate`, `contract`): every `migrate` is blocked by an `expand`, a `contract` exists and is blocked by every `migrate` (or by the `integrate`) |
| "When even the batches can't stay green alone … integrate-and-verify ticket; green is promised only there." | kind `integrate`, blocked by every `migrate`; the contract then blocked by it; the choice is the agent's (prompt), the check holds the edges |
| "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | read as the publishing order: blockers first (`PublishLocal` writes in number order; `PublishIssues` creates in number order, the check asks issue numbers rising with ticket numbers). Ambiguous: it may describe the later work on the tickets, which is after the end (`out of scope`). In `RESULT.md` |
| "Do NOT close or modify any parent issue." | the `PublishIssues` prompt; the fake logs `close`/`edit`/`comment` so the real path's `files` check on `fixtures/.server/log.jsonl` can fail (a sub-issue link is the source's own act, logged as `sub_issue`) |
| "In either form, avoid specific file paths or code snippets … Exception: … a prototype … inline it and note briefly that it came from a prototype." | soft: the `Draft` prompt; a ticket's optional `snippet` is rendered with the note "(from a prototype)" by `PublishLocal` and the `PublishIssues` prompt |
| the local ticket template | `PublishLocal`'s handler, every heading of it; `Status:` takes `readyLabel` |
| the issue template (Parent, What to build, Acceptance criteria, Blocked by) | the `PublishIssues` prompt, in a fenced block |

## Required contents

| item | carried by |
| --- | --- |
| breakdown item "Title" | `tickets[].title` → `Quiz` message (handler) |
| breakdown item "Blocked by" | `tickets[].blockedBy` → `Quiz` message |
| breakdown item "What it delivers" | `tickets[].delivers` → `Quiz` message |
| local file `# <NN>: <Ticket title>` | `PublishLocal` handler; the folder from `featureSlug` (normalised by the `Draft` trigger as `featureName`), the tickets from `ticketList` |
| local file `**What to build:**` | `tickets[].delivers` |
| local file `**Blocked by:**` numbers/titles or "None (can start immediately)" | `tickets[].blockedBy` resolved by the handler |
| local file `**Status:** ready-for-agent` | `readyLabel` |
| local file acceptance criteria checkboxes | `tickets[].criteria` |
| issue `## Parent` (only when the source was an issue) | `sourceIssue` (normalised by the `Gather` trigger as `parentIssue`) → `PublishIssues` prompt |
| issue `## What to build`, `## Acceptance criteria` | `ticketList` → `PublishIssues` prompt |
| issue `## Blocked by` (omitted with native edges) | `PublishIssues` prompt; `edges` says which |
| the `ready-for-agent` label | `readyLabel` → `PublishIssues` prompt |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| no tracker given (or `github` with no `trackerRepo`) | `Setup` `unconfigured` → end, `todo` names `/setup-matt-pocock-skills`; path `unconfigured`, its `vars` |
| a tracker this process does not carry (`linear`) | `Setup` `unsupported` → end (assumed); path `unsupported` |
| "If the user passes a reference" — none given | `Gather` writes `## Reference` as none; path `local-revise` |
| the reference cannot be read | `Gather` writes nothing → `failed` → end; path `missing-reference`, its `route` |
| context.md lacks a required heading | `Gather` `revise` (reason "Check: …"), `checkFailed` on the third (bounded loop; shares the bound helper with `Draft`, driven on path `draft-bound`); wrong-once listed untested |
| "If you have not already explored" — already explored | `Explored` `skip` → `Draft`; path `local-revise`; else `explore` → `Explore`, path `local-explore` |
| exploration.md lacks a heading | `Explore` `revise`, `checkFailed` on the third (shared helper, path `draft-bound`); wrong-once untested |
| a draft breaking a rule (edges, order, layers, expand–contract) | `Draft` `revise` with the problems; path `wide-refactor` (the contract first not blocked by every migrate), its `visits` |
| a draft breaking a rule three times | `Draft` `checkFailed` → end, `status` `draftInvalid`; path `draft-bound`, its `visits` |
| "Iterate until the user approves" (loop with a person: unbounded, the user may decline) | `Quiz` `changesAsked` → `Draft` (feedback in `feedback` and as the reason); path `local-revise` repeats a whole round twice, its `visits` and `forms` |
| a change asked with no text | `Quiz` `unusable` → `Quiz` with a note; path `local-revise` (twice, then usable) |
| the user declines the quiz | `cancelled` end (the source names no end for it: people.md, one new `cancelled` end doing nothing outside), `status` `cancelled`; path `cancelled`, its `vars` |
| local files published | `PublishLocal` `published` → end; paths `local-explore` (its `files`), `local-revise`, `wide-refactor` |
| issues published with native edges and sub-issues | `PublishIssues` `published`; path `github-native`, its `vars` |
| issues published with text edges (no native relationship) | `PublishIssues` `published`, `edges` `text`; path `github-text`, its `vars` |
| the publish record does not match the tickets | `PublishIssues` `recheck` once (re-read the tracker, fix the record only, create nothing again), then `checkFailed` with `posted` naming what the tracker holds; path `github-partial`, its `vars` |
| the tracker repository cannot be reached | `PublishIssues` `failed` → end; shares the `failed` end with `missing-reference` (one path per place `failed` leads) |
| success end | `published` (both modes: results differ in data only, `tracker`, `edges`) |

Ends: `published`, `unconfigured`, `unsupported`, `cancelled`, `checkFailed`, `failed`. No `timedOut`: no leaf has a timeout (the source gives no time).

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the codebase (glossary, ADRs, code) | `repo` | `fixtures/repos/shop`, a plain git repository (read only) written by `fixtures/setup.sh` from `ToTickets/scripted/world.json` |
| a spec at a path | `reference` | `fixtures/repos/shop/docs/specs/order-history.md` (same source) |
| the issue tracker (GitHub) | `tracker` = `github`, `trackerRepo` | `fixtures/bin/gh` → `fixtures/.server/gh.mjs`, state and `log.jsonl` under `.server/`; repositories `acme/shop` (native blocking links, issue #12 with comments), `acme/legacy` (no native links), `acme/strict` (refuses a title: the switch) |
| local files tracker | `tracker` = `local` | the run folder (`.scratch/…`) |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (out of run: starts the run; its words are `request`) | `Quiz` | `approved`, `changesAsked`, `unusable`, `cancelled` |
| ticket agent (the skill's one agent) | `Gather`, `Explore`, `Draft`, `PublishIssues` | `gathered`, `explored`, `drafted`, `published` (each after its check passed), `failed` (engine) |
| tracker (outside service, reached by the agent) | `PublishIssues` | — |
| (check) | `Setup`, `Explored`, `Mode`, `Gather`, `Explore`, `Draft`, `PublishIssues` | `configured`, `unconfigured`, `unsupported`, `explore`, `skip`, `local`, `github`, `revise`, `recheck`, `checkFailed` |
| (handler) | `PublishLocal` | `published` |

## Goals

- Root outcome "one ticket per approved breakdown item is published to the configured tracker, blockers first, each declaring its blocking edges": `Draft` (the tickets and edges), `Quiz` (approval), `PublishLocal` (local files) or `PublishIssues` (issues, edges native or text, sub-issues of the source issue).
- "the ticket titles use the project's vocabulary and respect ADRs": `Explore` (glossary, ADRs) → `Draft` (ticket agent).
- "prefactoring first": `Explore` finds it (ticket agent), `Draft` orders it, its check holds it.
- "the user approves the breakdown": `Quiz` (user).
- "the `ready-for-agent` label applied": `PublishIssues` (ticket agent), `PublishLocal` (`Status:`).
- "do not close or modify any parent issue": `PublishIssues` (ticket agent), held by the real path's log check.
- Each other end: the row above leading to it (`unconfigured`: `Setup`; `unsupported`: `Setup`; `cancelled`: `Quiz`; `checkFailed`: `Gather`, `Explore`, `Draft`, `PublishIssues`; `failed`: `Gather`, `Explore`, `Draft`, `PublishIssues`).
