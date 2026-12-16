# RESULT: to-tickets skill → `ToTickets`

Library: `processes/ToTickets/` (one process, 10 leaves: `CheckTracker`, `AskTracker`, `Gather`, `Explore`, `Draft`, `Quiz`, `Where`, `WriteLocal`, `RenderIssues`, `PostIssues`). Mapping: `MAPPING.md`.

## Scripted paths (`logs/check/summary.txt`)

```
validate: ok; build: ok
PASS       ask-tracker-revise-twice (published)
PASS       draft-bound (checkFailed)
PASS       draft-wrong-once (published)
PASS       gather-failed (failed)
PASS       github-refactor (published)
PASS       local-csv (published)
PASS       post-refused (failed)
PASS       quiz-cancel (cancelled)
PASS       revise-then-check (published)
PASS       unconfigured (unconfigured)
PASS       unusable-feedback (published)
```

No `AMBIGUOUS` line.

| Path | What it covers |
| --- | --- |
| `local-csv` | tracker given, spec-path reference, prefactor first, local files with "Blocked by" by number and title |
| `github-refactor` | issue reference `#7` (body + comments), wide refactor expand → 3 migrate → contract, sub-issues of #7, label, native blocking edges by real ids |
| `ask-tracker-revise-twice` | tracker missing → asked (notice to run `/setup-matt-pocock-skills`) → local; person-driven revise loop with exactly the same feedback twice |
| `unconfigured` | tracker form declined → `unconfigured` |
| `quiz-cancel` | breakdown form declined → `cancelled` (nothing written) |
| `unusable-feedback` | "revise" with blank feedback twice (asked until given), then approve |
| `draft-wrong-once` | Draft check fails once (a blocker after the ticket it blocks), sent back, fixed |
| `draft-bound` | Draft check fails three times (a ticket blocked by itself) → `checkFailed` |
| `revise-then-check` | person's revise ("split ticket 2"), the revision fails the check once (a dangling blocker), fixed, approved |
| `gather-failed` | reference names a spec that does not exist → Gather writes nothing → `failed` |
| `post-refused` | tracker refuses one create (duplicate title, set in `.server/refuse.json`) → PostIssues check → `failed` with `missingTickets` |

## Real agent (`logs/check/summary-claude.txt`)

Path `paths/real-github-refactor.json` (issue reference `#7`, tracker `github`, one revise round asking to merge the billing and shipping migrate batches into one ticket), run with `check.sh . claude real-github-refactor` (about 2 minutes):

```
PASS       real-github-refactor (published)
  agent    agent.Draft.1.json: claude
  agent    agent.Draft.2.json: claude
  agent    agent.Explore.1.json: claude
  agent    agent.Gather.1.json: claude
  agent    agent.PostIssues.1.json: claude
```

It passed through every agent state (`Gather`, `Explore`, `Draft` twice, `PostIssues`): no agent state was missed.

What the files showed (read against MAPPING.md):

- `context.md`: `## Work` and `## Reference` quoting issue #7's body and the lead's comment ("billing first, then shipping").
- `exploration.md`: the three sections; glossary terms Customer/Account/Order, ADR 0003 (expand–contract), and prefactorings (an `AccountId` seam; one Orders query builder instead of three inline copies).
- `Draft` passed the check first time on both visits (the real agent drove no check loop: the stand-in paths `draft-wrong-once`, `draft-bound`, `revise-then-check` test it). Final breakdown: 1–3 `prefactor`, 4 `expand` (blocked by 2, 3), 5 "Migrate billing and shipping to account_id" and 6 "Migrate the orders app" (`migrate`, blocked by 4), 7 `contract` (blocked by 5, 6). The revise round's feedback was applied: billing and shipping are one migrate ticket in the second draft.
- Tracker log (`fixtures/tracker/log.jsonl`): one `view` of #7, seven `create`s in dependency order (#10–#16), each with `parent: 7`, label `ready-for-agent` and native `blockedBy` ids (#16 blocked by #14, #15); no `close`, `edit` or `comment`. Issue #7 still open with its one comment. Issue bodies match the rendered template verbatim (`## Parent` / `## What to build` / `## Acceptance criteria`, no `## Blocked by` section).

Where the real agent went another way than the stand-in:

- It added a first prefactor ticket "Locate where the Order customer_id column is defined and set up a migration location", because the fake repository has no schema or SQL for the orders app (a gap in the fake, not in the process). Its `exploration.md` says so in the words "not in this fixture": the fake's mechanics leak through the path name (`check.sh` copies the fakes to `<home>/fixtures/`, so `repo` ends in `fixtures/repo`).
- It wrote the issue bodies to temporary files in its own scratch folder (outside the instance folder) for `--body-file`; nothing of it is kept.
- Branches with the stand-in only: `local` tracker files, missing tracker, declines, check loops, tracker refusal.

## Runs it took

- `$FSM validate` run directly: 3 (`logs/01-validate.txt` P1-only after the chart, `02` and `03` valid).
- `check.sh`: 3 (two scripted full runs: `logs/04-check.txt` 9/11 PASS, two path-file typos; `logs/05-check.txt` 11/11 PASS; one real-agent run `logs/06-real.txt` PASS). Each `check.sh` also validates (`logs/check/validate.txt`).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| The project's codebase (glossary `CONTEXT.md`, ADRs `docs/adr/`, a spec `docs/specs/csv-export.md`, code in `src/` and `packages/`) | `repo` | `fixtures/repo/`, written by `fixtures/setup.sh` from `processes/ToTickets/scripted/repo.json` and committed as a git repository |
| A real issue tracker (GitHub-like: view, create with `--parent` sub-issues, `--label`, native `--blocked-by`; close/edit/comment exist so the forbidden operations can be detected) | `trackerCmd` (with `tracker: "github"`) | `fixtures/tracker/tracker.sh` → `tracker.cjs`; issues `tracker/issues.json` (from `scripted/tracker.json`), every call in `tracker/log.jsonl`; refusals in `fixtures/.server/refuse.json` (outside the agent's folder, not named by any prompt) |
| The tracker / label configuration done by `/setup-matt-pocock-skills` | `tracker`, `readyLabel` | none: when `tracker` is missing, `AskTracker` tells the user to run it and asks for the tracker |
| The conversation / plan the skill is started with | `request` | the path files' text |

## Decisions where the source was ambiguous or silent

- **Missing tracker** ("tell the user to run `/setup-matt-pocock-skills`"): a later step needs it, so it is a parameter; when missing, a choice form carries the notice; its decline ends on a new end `unconfigured` (named after the source's condition).
- **Label vocabulary**: reduced to `readyLabel`, default `ready-for-agent` ("unless instructed otherwise").
- **"Explore the codebase (optional)"**: always runs (a run has never explored before).
- **Quiz decline**: every end the source names is a success, so a declined breakdown form ends on a new `cancelled` end.
- **"Iterate until the user approves"**: unbounded loop driven by the user; "revise" with blank feedback is asked again with a note.
- **Breakdown presentation**: rendered by code (`Quiz` handler, `breakdown.md`) from the checked tickets, so its shape (number, title, Blocked by, What it delivers) is fixed.
- **Ticket files and issue bodies**: rendered by code from the template (`WriteLocal`, `RenderIssues`); the agent drafts structured tickets only. Check before the effect: bodies are fixed before `PostIssues` posts.
- **"Blocked by" section on issues**: omitted, since the fake tracker has native blocking links ("Omit this section when blockers were set as native edges").
- **"Work the frontier"**: read as the publish order (ticket-number = dependency order), not a step.
- **Dependency order**: checked as "every blocker has a lower number" (implies no cycle). "Prefactoring first": prefactor tickets numbered before all others and blocked only by prefactor tickets. Expand–contract: each migrate blocked by an expand; each contract/integrate by every migrate.
- **Draft check loop bound**: three failed checks → `checkFailed` (the root ends on it; the source names no end for it).
- **Tracker refusal**: the source is silent; the agent records it and goes on; the trigger then fails the run (`failed`, `missingTickets`) since not every approved ticket was published. No retry under another title.
- **Same feedback twice**: no "unchanged revision" check on Draft (see LOG.md FRICTION).
- **Engine `timedOut`** on agent states (`timeout: 30m`): routed to the root's end like `failed`; untested (no path, per testing.md).

## Untested

- `Gather` and `Explore` heading checks (`failed` at once): no honest input breaks them.
- `Explore` failing on an unreadable repo: same end as `Gather`'s failure (`gather-failed` covers the place it leads to); `Gather` already fails first on a missing repo.
- Soft rules kept in the `Draft` prompt only: vertical (not horizontal) slices, sized to a context window, glossary/ADR vocabulary, no file paths or code snippets (prototype exception), batches sized by blast radius.
- `tracker: "github"` without `trackerCmd`: `PostIssues` would fail (prompt: write nothing).
