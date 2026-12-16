# MAPPING: to-tickets skill → process `ToTickets`

Source: `evals/scenarios/s6-to-tickets-skill/source.md` (an agent skill). One process, flat chart.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The issue tracker and triage label vocabulary should have been provided to you." | `CheckSetup` | decision from data (start parameters `tracker`, `trackerPath`, `readyLabel`) |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `AskSetup` | person's step: form `setup` whose message carries the notice; decline → end `notConfigured` (patterns.md, "A notice…") |
| 2a | (engine) a `tracker` answer with no tracker location is not usable ("Asked until given") | `AskSetup` → `AskSetup` on `unusable` | loop |
| 3 | "Work from whatever is already in the conversation context." | `Gather` | agent work; the conversation is the start parameter `context` |
| 4 | "If the user passes a reference (a spec path, an issue number or URL) as an argument, fetch it and read its full body and comments." | `Gather` (checklist item) | agent work; start parameter `reference`; a spec path is read in `repo`, an issue on the tracker at `trackerPath` (Bash) |
| 4a | (engine) an issue reference becomes the parent for "make each ticket its sub-issue" | `Gather` output `parentIssue` | variable carried to `PublishTracker` |
| 5 | "Explore the codebase (optional) … If you have not already explored the codebase, do so" | `ExploreOrSkip` | decision from data: `repo` given → explore, else skip |
| 6 | "Ticket titles and descriptions should use the project's domain glossary vocabulary, and respect ADRs in the area you're touching." | `Explore` (checklist) → `exploration.md` section `## Glossary`, `## ADRs` | agent work |
| 7 | "Look for opportunities to prefactor the code … 'Make the change easy, then make the easy change.'" | `Explore` (checklist) → `exploration.md` section `## Prefactoring` | agent work |
| 8 | "Break the work into tracer bullet tickets." + vertical-slice-rules (complete path through every layer; demoable on its own; fits one fresh context window) | `Draft` | agent work → `breakdown.json` |
| 9 | "Any prefactoring should be done first" | `Draft` checklist; checked by Draft's trigger: every `prefactor` ticket is numbered before every other ticket | (engine) check |
| 10 | "Give each ticket its blocking edges … A ticket with no blockers can start immediately." | `Draft` → `blockedBy` per ticket; trigger checks every blocker exists | agent work + check |
| 11 | "numbered from 01 in dependency order (blockers first)" / "publish … in dependency order (blockers first)" | Draft's trigger: every blocker has a lower number (also means no cycle) | (engine) check the source implies |
| 12 | "Wide refactors … expand–contract. First expand … migrate … each batch its own ticket blocked by the expand … contract … blocked by every migrate batch … integrate-and-verify ticket" | `Draft` checklist; ticket `kind` ∈ slice, prefactor, expand, migrate, contract, integrate; trigger checks: each migrate blocked by an expand, contract and integrate blocked by every migrate | agent work + check |
| 13 | "Present the proposed breakdown as a numbered list. For each ticket, show: Title, Blocked by, What it delivers" | `Quiz` handler writes `breakdown.md` from `breakdown.json` and shows it | code |
| 14 | "Ask the user: granularity / blocking edges / merged or split" | `Quiz` | person's step: form `quiz` (decision approve / revise + feedback) |
| 15 | "Iterate until the user approves the breakdown." | `Quiz` → `Draft` on `revise` | loop driven by a person, unbounded |
| 15a | (engine) "revise" without feedback is not usable | `Quiz` → `Quiz` on `unusable` | loop |
| 15b | (engine) a breakdown that breaks rows 9–12 goes back to the agent, at most three tries | `Draft` → `Draft` on `invalid`, then `failed` | loop with no person, bounded |
| 16 | "Publish the approved tickets. How depends on the tracker" | `PickTracker` | decision from data (`tracker`) |
| 17 | "Local files → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md` … Use the per-ticket file template" | `PublishLocal` | code: output files under the same relative paths; `feature` (the slug) from `Gather` |
| 18 | "A real issue tracker → publish one issue per ticket in dependency order … native blocking relationship … sub-issue … `ready-for-agent` label unless instructed otherwise" | `PublishTracker` | agent work on the tracker (Bash); label from `readyLabel` (fallback `ready-for-agent`) |
| 19 | "Do NOT close or modify any parent issue." | `PublishTracker` prompt; real-agent check on the fake | rule |
| 20 | "In either form, avoid specific file paths or code snippets … Exception: prototype snippet" | `Draft` checklist (prompt) | rule |
| 21 | "Work the frontier: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | the order of `PublishTracker` / `PublishLocal` (dependency order); the working of the tickets themselves happens after the process | order, partly out of scope |
| 22 | frontmatter `disable-model-invocation: true` | — | out of scope (the source's own runtime) |
| 23 | "Each slice is sized to fit in a single fresh context window" | `Draft` checklist | a rule about the tickets, not the source's runtime: kept in the prompt |

### Required contents (one row per item)

| Item | Carried by | Written by |
| --- | --- | --- |
| ticket title | `breakdown.json` `tickets[].title` | `Draft` |
| blocked by | `breakdown.json` `tickets[].blockedBy` (ticket numbers) | `Draft` |
| what it delivers | `breakdown.json` `tickets[].delivers` | `Draft` |
| acceptance criteria | `breakdown.json` `tickets[].criteria` (≥ 1) | `Draft` |
| status `ready-for-agent` | the local file / the label | `PublishLocal` / `PublishTracker` |
| feature slug | variable `feature` | `Gather` |
| parent reference | variable `parentIssue` | `Gather` |

## Ends

| End | What the source requires | Routes in |
| --- | --- | --- |
| `published` | one file (or issue) per ticket, numbered/created blockers first, each with "Blocked by", status/label ready-for-agent; parent not modified | `PublishLocal`, `PublishTracker` |
| `notConfigured` | the user was told to run `/setup-matt-pocock-skills` (the form's message) | `AskSetup` declined |
| `cancelled` | (not in source) the user declined the quiz: nothing published | `Quiz` declined |
| `failed` | nothing published | `Gather` failed/timedOut, `Draft` failed (3 invalid tries)/timedOut, `PublishTracker` failed/timedOut |

`Explore` failed/timedOut goes on to `Draft` (the step is optional).

## Loops

- `AskSetup` → `AskSetup` (`unusable`): tracker chosen but no location.
- `Quiz` → `Draft` (`revise`): driven by the user, unbounded.
- `Quiz` → `Quiz` (`unusable`): revise without feedback.
- `Draft` → `Draft` (`invalid`): a breakdown breaking rows 9–12, bounded to three tries, then `failed`.

## People

- the user (the one running the skill): `AskSetup`, `Quiz`.

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| the user's codebase (glossary, ADRs, specs) | `repo` | `fixtures/repo` (written by `fixtures/setup.sh` from `scripted/fake.json`) |
| the issue tracker | `trackerPath` (with `tracker: "tracker"`) | `fixtures/tracker`: one JSON per issue + `tracker.sh` CLI (`view`, `create`, `list`) |
| the conversation | `context` | text in the path's params |
| `/setup-matt-pocock-skills` (another skill) | — | out of run: named in the `setup` form's message; its result is the answer |

## Goals (root outcome: "The approved tickets are published to the configured tracker, blockers first, or the run ends saying why not.")

- the tracker is known → `CheckSetup`, `AskSetup`
- the work to break down is known (context + reference) → `Gather`
- the tickets use the project's vocabulary and prefactoring is found → `ExploreOrSkip`, `Explore`
- a breakdown with blocking edges in dependency order → `Draft`
- the user approved it → `Quiz`
- published to the configured tracker → `PickTracker`, `PublishLocal`, `PublishTracker`
