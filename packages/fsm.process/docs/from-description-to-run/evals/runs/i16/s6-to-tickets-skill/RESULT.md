# RESULT: to-tickets as an FSM process

Process library: `processes/ToTickets/` (one process, 12 leaves). Mapping: `MAPPING.md`.

## Runs

`logs/check/summary.txt` (scripted, every path):

```
PASS       configure-retry (published)
PASS       draft-bound (checkFailed)
PASS       gather-failed (failed)
PASS       github-native (published)
PASS       github-text (published)
PASS       local-spec (published)
PASS       post-failed (checkFailed)
PASS       post-recheck (published)
PASS       quiz-cancelled (cancelled)
PASS       unconfigured (unconfigured)
PASS       wide-refactor (published)
```

No `AMBIGUOUS`, no `MAPPING.md lacks`.

`logs/check/summary-claude-real-github.txt` (real agent):

```
PASS       real-github (published)
  agent    agent.Draft.1.json: claude
  agent    agent.Explore.1.json: claude
  agent    agent.Gather.1.json: claude
  agent    agent.PostIssues.1.json: claude
```

Counts: `validate` 2 runs by hand (`logs/01`, `logs/02`), plus the one inside each `check.sh`; `check.sh` 3 runs (scripted all, scripted dry run of `real-github`, claude `real-github`).

## Real agent (step 5b): `real-github`

Path: tracker `github` on the fake `acme/app` (native blocking links), reference `#12` (issue with two comments), codebase `$FIXTURES/code/shop`, user approves the first breakdown. Ended `published` with the expected route; every agent state ran once (no loop taken: the Draft check, the Gather/Explore checks and the record check all passed first time).

What the files showed:
- `context.md`: the issue body under `## Body`, both comments under `## Comments`, nothing added.
- `exploration.md`: glossary from `docs/glossary.md` (Basket, "never cart"), ADR 0002 only (ADR 0001 on money judged outside the area: fair), three prefactorings drawn from the code (named line type, server-side basket storage, parameterised order query, noting the SQL interpolation).
- Breakdown: 6 tickets, 3 `prefactor` (1 and 2 free, 3 blocked by both), then save → restore → share as a chain; vocabulary used ("Basket", "Customer"); the comment "Sharing can come last" respected.
- Fake tracker log: 6 `create` with label `ready-for-agent` and `## Parent #12`, native `block` links matching the tickets' edges (#15 ← #13, #14; then a chain), 6 `sub_issue` under #12; no `close`, `comment` or `edit`; the parent untouched. `posted.md` and `issues`/`edges: native` matched the log.
- Differences from the stand-in: the stand-in drafts 3 slices for this request and no prefactoring; the real agent took Explore's prefactorings as tickets. Prefactor ticket 1 names only one layer (`domain types`): the layers check applies to `slice` tickets only, as the source's vertical rule does.

Not run by a real agent: the `text` edges route (fake `acme/legacy`), the recheck loop, the local tracker's agent states are the same `Gather`/`Explore`/`Draft` (no agent in `WriteTickets`).

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| reference: a spec path | `fixtures/docs/export-spec.md` (from `scripted/world.json`), passed as `$FIXTURES/docs/export-spec.md`; missing: `$FIXTURES/docs/missing.md` |
| reference: an issue number | an issue on the fake tracker (`acme/app` #12 with comments), read with `gh issue view --comments` |
| reference: a URL | not faked (WebFetch in Gather's tools); untested |
| the codebase | `fixtures/code/shop` (glossary, two ADRs, an inline-SQL handler, a Basket type) |
| the tracker (GitHub) | `fixtures/bin/gh` → `fixtures/.server/gh.mjs`, state and `log.jsonl` under `.server/`; `acme/app` with native blocking and sub-issues, `acme/legacy` without (404) |
| the local tracker | the run's own files: `.scratch/<feature>/issues/NN-<slug>.md` written by `WriteTickets` |
| `/setup-matt-pocock-skills` | not run: `Configure` tells the user to run it and asks for the result |

## Ambiguities and decisions

- **Tracker not configured** ("tell the user to run /setup-…"): read with people.md's notice pattern: `Setup` decision, then a form with the notice as message; its decline ends `unconfigured`. `github` without a repository is re-asked (`unusable`).
- **No non-success end in the source**: the quiz decline goes to a new `cancelled` end doing nothing outside (people.md).
- **Vertical slicing vs. wide refactors** (two sentences deciding one case): the more specific wins: a wide refactor uses kinds `expand`/`migrate`/`contract` (`integrate`), checked structurally, without the layers rule; path `wide-refactor`.
- **"Work the frontier"**: read as the publishing order (blockers first), enforced by the Draft check (blockers have lower numbers) and the record check (blockers' issue numbers lower). It could also mean how tickets are worked after publishing, which is outside this run.
- **"Every layer (schema, API, UI, tests)"**: no trigger can judge it; the agent returns `layers` per slice and the check asks for at least two distinct layers.
- **"Sized for one context window", "avoid file paths and code snippets", glossary vocabulary, ADRs**: soft rules, in the Draft prompt only.
- **Status line of the local template**: written with `readyLabel` (default `ready-for-agent`), the same value as the tracker label, since "unless instructed otherwise" names one vocabulary.
- **One agent split into roles** researcher (Gather, Explore), planner (Draft), publisher (WriteTickets, RenderIssues, PostIssues): `(assumed)`, so each event has one sender.
- **No children**: publishing in dependency order means each issue needs its blockers' numbers first; one agent (or one code state) does it in order.
- **Native links where the tracker has them**: a fact the agent returns (`edges: native | text`), the fake switchable per repository.
- **Record check**: a wrong record goes back once (`recheck`, re-read the tracker, never create again), then `checkFailed` with `facts.posted` naming the issues the tracker holds.
- **Gather and Explore checks** end on `checkFailed` at the first failure (no code step reads their files; Draft, an agent, reads them freely): untested, no honest input makes the stand-ins miss a section. `failed` from Explore and Draft shares the path `gather-failed`'s end; only Gather's is driven (missing reference).
- **Stand-in record slips** (`acme/flaky` once, `acme/broken` always) are keyed on the tracker repository in `scripted/world.json`: the stand-in takes those loops; untested by the real agent.
- **The `integrate` variant** of a wide refactor is checked by the Draft trigger but no path drives it (the `wide-refactor` path drives the contract variant).
