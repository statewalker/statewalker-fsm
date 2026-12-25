# MAPPING — to-tickets (source.md) → process `ToTickets`

One process, flat chart. Root `ToTickets`.

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 0 | "The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckTracker` (decision on parameter `tracker`: `given` / `missing`), then `AskTracker` | decision, then a person's step (form whose message carries the notice) |
| 0b | (same sentence: "triage label vocabulary") | parameter `readyLabel`, default `ready-for-agent` | parameter |
| 1 | "Work from whatever is already in the conversation context. If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | `Gather` | agent work |
| 2 | "If you have not already explored the codebase, do so … Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs … Look for opportunities to prefactor" | `Explored` (decision on parameter `alreadyExplored`: `explore` / `skip`), then `Explore` | decision, then agent work |
| 3 | "Break the work into tracer bullet tickets." + `<vertical-slice-rules>` + "Give each ticket its blocking edges" + "Wide refactors … expand–contract" | `Draft` | agent work (one checklist) |
| 3b | (engine) "numbered from 01 in dependency order (blockers first)", "Any prefactoring should be done first", expand–contract edges | check in `Draft`'s trigger: numbers 1..n, each blocker an earlier number (so no cycle), prefactor/expand tickets before the rest, each migrate blocked by an expand, the contract blocked by every migrate | code (trigger check, bounded loop) |
| 4 | "Present the proposed breakdown as a numbered list … Ask the user … Iterate until the user approves the breakdown." | `Quiz` | a person's step (form showing `breakdown.md`) |
| 5 | "Publish the approved tickets. **How** depends on the tracker" | `TrackerKind` (decision on `tracker`: `local` / `issues`) | decision |
| 5a | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md` … Use the per-ticket file template" | `WriteLocal` | code (handler writes computed paths: code.md) |
| 5b | "A real issue tracker → publish one issue per ticket in dependency order … native blocking relationship where it has one; otherwise … 'Blocked by' … sub-issue … Apply the `ready-for-agent` triage label" | `PublishIssues` | agent work (outside effect) |

## Sentences moved, left out, or read specially

- "disable-model-invocation: true" (front matter): out of scope, the source's runtime only (who may start the skill).
- "Work from whatever is already in the conversation context": the conversation is the start parameter `request` (required: the words the skill starts with). `Gather` reads it.
- "fetch it" for a URL: the fake has no web; a reference is either a path in the repository (`docs/…`) or an issue number on the tracker. URLs are covered by the prompt (`WebFetch` not given: no URL in the fakes); noted in RESULT.md.
- "If you have not already explored the codebase": the run remembers nothing, so a boolean start parameter `alreadyExplored` (default `false`) and the decision `Explored` (patterns.md, "A step optional on what the caller did before").
- Step 2 "(optional)": the same decision.
- "Look for opportunities to prefactor … 'Make the change easy, then make the easy change.'": `Explore` lists prefactor opportunities in `exploration.md`; `Draft` turns them into `prefactor` tickets placed first.
- `<vertical-slice-rules>` (complete path through every layer, demoable, fits a fresh context window): a checklist in `Draft`'s prompt; not checkable by a trigger (soft rules with no consequence a later step reads) except "prefactoring first", which is checked.
- "A ticket with no blockers can start immediately": the template's `None (can start immediately)` written by `WriteLocal` / the issue body.
- "When even the batches can't stay green alone … integration branch … final integrate-and-verify ticket": a ticket kind `integrate`, blocked by every migrate batch; checked like `contract`.
- "Present … as a numbered list. For each ticket, show: Title, Blocked by, What it delivers": `breakdown.md` written by `Draft`, shown by `Quiz`'s form; its trigger checks each ticket has a `## <n>.` heading line with the title.
- The three questions to the user (granularity, blocking edges, merge/split): fields of `Quiz`'s form (`granularity` enum, `edgesCorrect` boolean, `changes` text).
- "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom.": read as the publishing order (blockers first, a topological order); since `Draft` numbers in dependency order, publishing in number order works the frontier. Working the tickets afterwards is out of scope (after the process ends). Ambiguity noted in RESULT.md.
- "Do NOT close or modify any parent issue.": a prompt rule for `PublishIssues`; the fake logs every `edit`/`close`; the real path checks the log holds none for the parent.
- "avoid specific file paths or code snippets … Exception: … prototype": a rule in `Draft`'s prompt (soft: no later step reads it); untested, listed in RESULT.md.
- `<issue-template>` "Parent … omit this section" / "Blocked by … Omit this section when blockers were set as native edges": `PublishIssues`'s prompt; checked through the evidence it returns (`edges`).
- "Apply the `ready-for-agent` triage label unless instructed otherwise": parameter `readyLabel` (default `ready-for-agent`), also the local template's `Status:` line.

## Required contents (list items → carrier → writer)

- Breakdown item: Title, Blocked by, What it delivers → `tickets` variable (`[{number, title, kind, blockedBy, delivers, criteria}]`) and `breakdown.md`, written by `Draft`.
- Local ticket file: `# <NN>: <title>`, `**What to build:**`, `**Blocked by:**` (numbers/titles or `None (can start immediately)`), `**Status:** <readyLabel>`, `- [ ]` criteria → from `ticketList` (parsed `tickets`), written by `WriteLocal`; paths listed in `written`.
- Feature slug → `featureSlug` variable, written by `Draft`.
- Issue: What to build, Acceptance criteria, Blocked by (or native edges), Parent (when the reference was an issue), label → `PublishIssues` on the tracker; evidence in `published` (`[{ticket, issue}]`) and `edges` (`native` | `text`).
- Parent issue → `parentIssue` variable, written by `Gather` (`""` when the reference was not an issue).

## Done when

- Breakdown drafted (`Draft`): `Draft` trigger: `tickets` parses, numbered 1..n, each has title, delivers and ≥1 criterion, blockers are earlier numbers, prefactor/expand first, expand–contract edges, `featureSlug` kebab-case, `breakdown.md` has a `## <n>. <title>` line per ticket.
- Breakdown approved (`Quiz`): `Quiz` trigger: decision `approve`.
- Local tickets published (`WriteLocal`): `WriteLocal` trigger: `written` lists one path per ticket.
- Issues published (`PublishIssues`): `PublishIssues` trigger: `published` has one entry per ticket, issue numbers rising in ticket order (dependency order), `edges` is `native` or `text`.

## Otherwise / if not

- "If not [provided], tell the user to run /setup…": `CheckTracker:missing` → `AskTracker` (notice in its message); decline → end `unconfigured` (patterns.md, Notice: the tracker is needed by every later publish step).
- "If the user passes a reference": `Gather` reads it when given; given but unreadable → the agent writes nothing → `failed` (root ends `failed`).
- "If you have not already explored": `Explored:skip` → `Draft`.
- "Iterate until the user approves": `Quiz:revise` → `Draft` (feedback in `feedback`, reason in facts).
- "native blocking relationship where it has one; otherwise …": both inside `PublishIssues`, the fact returned in `edges`; fake has a tracker of each kind (`trackers/native`, `trackers/plain`).
- "If the source was an existing issue, make each ticket its sub-issue": `parentIssue` non-empty → `--parent`; otherwise no parent.
- "unless instructed otherwise": `readyLabel` parameter.

## Ends

| End (root event) | Route(s) | What the source requires |
|---|---|---|
| `published` | `WriteLocal:published`, `PublishIssues:published` | one file / one issue per approved ticket, blocking edges, label/status; parent not closed or modified |
| `cancelled` (engine-added, patterns.md "Declines": no non-success end in the source) | `Quiz` declined | nothing published |
| `unconfigured` | `AskTracker` declined | nothing done; the user was told to run `/setup-matt-pocock-skills` |
| `checkFailed` | `Draft` (3rd failed check), `PublishIssues` (tracker holds fewer issues than tickets) | `posted` names what the tracker already holds (partial effect) |
| `failed` / `timedOut`→`failed` | `Gather`, `Explore`, `Draft`, `PublishIssues` | engine end (agent crashed or hung) |

## Loops

- `Draft` ↔ check (no person): bounded, `tries` (3rd failed check → `checkFailed`); reset by `Quiz:revise`.
- `Quiz:revise` → `Draft` → `Quiz` (person-driven, unbounded: "Iterate until the user approves").
- `Quiz:unclear` → `Quiz` (asked until given: `revise` with no `changes`, granularity `right` and edges marked correct says nothing to change).

## People

- the user (role `user`): `AskTracker`, `Quiz`.

## Cast

Roles: `user` (person who invoked the skill), `agent` (the coding agent running the skill), `tracker` (outside service: issue tracker), `engine` (code and engine events).

| State | Participants | Event → initiator |
|---|---|---|
| CheckTracker | engine | given, missing → engine |
| AskTracker | user | given → user; unconfigured → user (decline) |
| Gather | agent | gathered → agent; failed, timedOut → engine |
| Explored | engine | explore, skip → engine |
| Explore | agent | explored → agent; failed, timedOut → engine |
| Draft | agent | drafted → agent; redraft, checkFailed → engine (check); failed, timedOut → engine |
| Quiz | user | approved, revise, unclear, cancelled → user |
| TrackerKind | engine | local, issues → engine |
| WriteLocal | engine | published → engine |
| PublishIssues | agent, tracker | published → agent; checkFailed → engine (check); failed, timedOut → engine |

## Outside resources

- The codebase (`repo` parameter): fake `fixtures/repo` (glossary, an ADR, specs), written by `fixtures/setup.sh` from `scripted/fake.json`.
- The issue tracker (`tracker` parameter: `local` or the tracker's folder): fake `fixtures/trackers/<case>` (`native`, `plain`, `rejecting`) with the `tracker` CLI in `fixtures/bin/` (log `log.jsonl`); `rejecting`'s switch under `fixtures/.server/`.
- The reference (`reference` parameter): a spec path in the repo or an issue number on the tracker.
- The skill `/setup-matt-pocock-skills`: named in `AskTracker`'s message only (the user runs it; out of run).

## Goals

Root outcome facts → producing child:
- The tracker is known (`tracker` given or answered) → `CheckTracker` / `AskTracker`.
- The context (request + reference body and comments) is in `context.md` → `Gather`.
- Glossary terms, ADRs and prefactor opportunities are in `exploration.md`, when not already explored → `Explore`.
- A numbered breakdown in dependency order with blocking edges, tickets and slug → `Draft`.
- The user approved it → `Quiz`.
- One local file per ticket under `.scratch/<featureSlug>/issues/` → `WriteLocal`, when tracker is `local`.
- One issue per ticket on the tracker, label, edges native or as text, sub-issues of the parent → `PublishIssues`, when tracker is an issue tracker.
- Ends `cancelled` / `unconfigured` / `checkFailed` / `failed` say what was not done (`posted` on a partial publish).

Actions the source assigns: fetch reference (agent, `Gather`); explore (agent, `Explore`); draft (agent, `Draft`); present & ask (user answers, `Quiz`); publish local (engine code, `WriteLocal`); publish issues (agent, `PublishIssues`); tell the user to run setup (`AskTracker` message).
