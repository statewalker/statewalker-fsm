# MAPPING: to-tickets skill → process `ToTickets`

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill). One process, `ToTickets`, flat root (no children: the tickets are drafted together and published in one pass).

## Stages

| # | Source (quoted) | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 0 | "Break a plan, spec, or the current conversation into a set of tickets" | start parameter `request` | parameter | The skill is started with words / the conversation; `request` carries them. |
| 1 | "The issue tracker and triage label vocabulary should have been provided to you." | start parameters `tracker` (`local` \| `github`), `readyLabel` (default `ready-for-agent`) | parameter | Publish needs the tracker kind; the label vocabulary is reduced to the one label the source applies. |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `CheckTracker` (decision: `given` / `missing`) → `AskTracker` (choice form, the notice in its message) | decision + person's step | patterns.md "A notice that does not stop the work": a later step (publish) needs the tracker, so a missing value is asked, the notice in the message; the decline ends on `unconfigured` (named after the source's condition). |
| 3 | "Work from whatever is already in the conversation context." | `Gather` (agent) | agent work | Writes `context.md` (## Work). |
| 4 | "If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | `Gather` (same agent, checklist item) + start parameter `reference` (optional) | agent work | A spec path is read in `repo`; an issue number/URL is read through the tracker command `trackerCmd` (`view <n>`: body and comments). Written to `context.md` under `## Reference`. An unreadable reference: the agent writes nothing → `failed`. |
| 5 | "If you have not already explored the codebase, do so to understand the current state of the code." | `Explore` (agent) + start parameter `repo` (required) | agent work | "(optional)": a run starts fresh, so it has never explored: always taken. Writes `exploration.md`. Unreadable repo → `failed`. |
| 6 | "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." | `Explore` writes `## Glossary` and `## ADRs`; `Draft` prompt uses them | agent work (checklist) | Glossary/ADR use is a soft rule: prompt only (no check). |
| 7 | "Look for opportunities to prefactor the code … 'Make the change easy, then make the easy change.'" | `Explore` writes `## Prefactoring`; `Draft` turns them into `prefactor` tickets | agent work | |
| 8 | "Break the work into tracer bullet tickets." + vertical-slice rules | `Draft` (agent) | agent work | Output variables `tickets` (array) and `featureSlug`. |
| 8a | "Each slice cuts a narrow but COMPLETE path through every layer … vertical, NOT a horizontal slice" | `Draft` prompt | agent checklist | soft, prompt only (no honest structural check). |
| 8b | "A completed slice is demoable or verifiable on its own" | `Draft`: each ticket has ≥1 acceptance criterion (`criteria`) | agent checklist + check | Checked: criteria non-empty. |
| 8c | "Each slice is sized to fit in a single fresh context window" | `Draft` prompt | agent checklist | soft; also this is about the *consumer's* runtime, kept as sizing advice in the prompt. |
| 8d | "Any prefactoring should be done first" | `Draft` trigger | check | Every `prefactor` ticket is numbered before every other kind, and blocked only by prefactor tickets. |
| 9 | "Give each ticket its blocking edges … A ticket with no blockers can start immediately." | `Draft`: `blockedBy` per ticket | agent + check | Checked: every reference exists and is not itself. |
| 9a | (engine) "numbered from 01 in dependency order (blockers first)" implies no cycle | `Draft` trigger | check | Checked: every blocker number is lower than the ticket's own number (implies acyclic). |
| 10 | "Wide refactors are the exception … sequence it as expand–contract." | `Draft` (ticket `kind`: `expand`, `migrate`, `contract`, `integrate`) | agent + check | |
| 10a | "migrate the call sites over in batches … each batch its own ticket blocked by the expand" | `Draft` trigger | check | each `migrate` is blocked by an `expand` ticket. |
| 10b | "contract: delete the old form once no caller remains, in a ticket blocked by every migrate batch" | `Draft` trigger | check | each `contract` blocked by every `migrate`. |
| 10c | "When even the batches can't stay green alone … a final integrate-and-verify ticket; green is promised only there." | `Draft` trigger | check | each `integrate` blocked by every `migrate`. |
| 10d | "batches sized by blast radius (per package, per directory)" | `Draft` prompt | agent checklist | soft. |
| 11 | "Present the proposed breakdown as a numbered list. For each ticket, show: Title, Blocked by, What it delivers" | `Quiz` handler writes `breakdown.md` from the checked ticket list and shows it | code + person's step | Code renders the list so its shape is fixed. |
| 12 | "Ask the user: granularity? blocking edges correct? merged or split?" | `Quiz` form `breakdown` (`questions`: `decision` approve/revise + `feedback`) | person's step | The three questions are in the form's message; the answer is one decision plus free text. |
| 13 | "Iterate until the user approves the breakdown." | loop `Quiz` → `revise` → `Draft` | loop (person-driven, unbounded) | Feedback kept in `feedback` (Draft input) and as the revise reason. A `revise` with empty feedback is asked again (`unclear` → `Quiz`, asked-until-given loop). Decline → `cancelled` (new end: every end the source names is a success; patterns.md). |
| 14 | "Publish the approved tickets. How depends on the tracker" | `Where` (decision: `local` / `github`) | decision | |
| 15 | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from 01 in dependency order … one ticket per file" + local template | `WriteLocal` (code) | code | Computed paths → handler (code.md). Output files under the same relative paths in the run; `written` lists them. |
| 16 | "Each file's 'Blocked by' lists the numbers/titles it depends on" | `WriteLocal` | code | `**Blocked by:** 01: <title>, …` or `None (can start immediately)`. |
| 17 | "A real issue tracker → publish one issue per ticket in dependency order (blockers first) so each ticket's blocking edges can reference real identifiers." | `RenderIssues` (code: issue bodies from the template) → `PostIssues` (agent, Bash on `trackerCmd`) | code + agent work (outside effect) | Check-before-effect: bodies rendered and fixed by code, the agent only posts. |
| 18 | "Use the platform's native blocking relationship where it has one; otherwise set each ticket's 'Blocked by'" | `PostIssues` (`--blocked-by <ids>`); `RenderIssues` omits the `## Blocked by` section | agent work | The fake tracker has native blocking, so the section is omitted ("Omit this section when blockers were set as native edges"). |
| 19 | "If the source was an existing issue, make each ticket its sub-issue" | `RenderIssues` computes `parentIssue` from `reference`; body `## Parent`; `PostIssues` passes `--parent` | code + agent | |
| 20 | "Apply the `ready-for-agent` triage label unless instructed otherwise" | `PostIssues` `--label <readyLabel>` | agent | `readyLabel` parameter default `ready-for-agent`. |
| 21 | "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | `PostIssues` / `WriteLocal` order | order | An ordering sentence, not a step: issues are created in ticket-number order, which is dependency order (9a). |
| 22 | "Do NOT close or modify any parent issue." | `PostIssues` prompt; fake tracker logs `close`/`edit`/`comment` | rule | Real path checks the log has no `close`/`edit` on the parent. |
| 23 | Local and issue templates | `WriteLocal`, `RenderIssues` | code | Rendered verbatim from the ticket fields. |
| 24 | "avoid specific file paths or code snippets … Exception: if a prototype produced a snippet …" | `Draft` prompt | soft rule | prompt only; untested. |
| 25 | frontmatter `disable-model-invocation: true` | — | out of scope | about the source's runtime (how a skill is triggered). |

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| The project's codebase (glossary, ADRs, code) | `repo` | `fixtures/repo/` (CONTEXT.md glossary, docs/adr/, src/), with a spec `docs/specs/csv-export.md` |
| Issue tracker (GitHub-like) | `trackerCmd` (+ `tracker: "github"`) | `fixtures/tracker/tracker.sh` (`view`, `create`, `close`, `edit`, `comment`), issues in `tracker/issues.json`, every call appended to `tracker/log.jsonl`; refusals in `.server/refuse.json`; written by `fixtures/setup.sh` from `processes/ToTickets/scripted/tracker.json` |
| `/setup-matt-pocock-skills` | — | not run; named in `AskTracker`'s message |

## Ends

| End | Required of it | Routes into it |
| --- | --- | --- |
| `published` | every approved ticket exists on the tracker (local: one file per ticket; github: one issue per ticket, label, native edges, sub-issue when the reference was an issue) | `WriteLocal:written`, `PostIssues:posted` |
| `cancelled` (new) | nothing published | `Quiz` declined |
| `unconfigured` | nothing gathered; the user was told to run `/setup-matt-pocock-skills` (form message) | `AskTracker` declined |
| `failed` (engine) | nothing published | `Gather`/`Explore`/`Draft`/`PostIssues` failed |
| `checkFailed` | nothing published | `Draft` check failed a third time |

## Loops

1. `Quiz --revise--> Draft` (person-driven, unbounded). Path: same feedback twice (`ask-tracker-revise-twice`); revise then check fails once (`revise-then-check`).
2. `Quiz --unclear--> Quiz` (asked until given: revise with no feedback). Path: same empty feedback twice then approve (`unusable-feedback`).
3. `Draft --sendBack--> Draft` (agent check, bounded: third failed check → `checkFailed`). Paths: wrong once (`draft-wrong-once`), bound (`draft-bound`).

## Done-when list

| Done when | Item | Trigger |
| --- | --- | --- |
| "Iterate until the user approves the breakdown" | breakdown | `Quiz` (`approve`) |
| every ticket declares blockers that exist and precede it | ticket | `Draft` |
| prefactoring first | prefactor ticket | `Draft` |
| migrate blocked by expand; contract/integrate blocked by every migrate | wide refactor tickets | `Draft` |
| one file per ticket (local) | local ticket | `WriteLocal` (writes every file, `written` lists them) |
| one issue per ticket (tracker) | issue | `PostIssues` (every ticket number has an id in `posted`, else `failed`) |

## People

| Person | Asking state |
| --- | --- |
| the user (configures tracker) | `AskTracker` |
| the user (approves breakdown) | `Quiz` |

## Goals

Root outcome: "The approved tickets are published to the configured tracker, each with its blocking edges."
- *tracker configured* → `CheckTracker`, `AskTracker`
- *the work to break down is known* → `Gather` (`context.md`), `Explore` (`exploration.md`)
- *tickets drafted with blocking edges, in dependency order* → `Draft`
- *approved* → `Quiz`
- *published to the configured tracker* → `Where`, `WriteLocal` (local), `RenderIssues` + `PostIssues` (github)

Every child serves one of these facts. No composites.
