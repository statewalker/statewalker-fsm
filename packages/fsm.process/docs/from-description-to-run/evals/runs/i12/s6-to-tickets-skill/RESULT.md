# RESULT: to-tickets → `ToTickets`

## Scripted runs (`check.sh .`, logs/check/summary.txt)

```
validate: ok; build: ok
PASS       draft-bound (checkFailed)
PASS       draft-wrong-once (published)
PASS       explore-bound (checkFailed)
PASS       explore-wrong-once (published)
PASS       gather-missing (failed)
PASS       github-issue (published)
PASS       local-approve (published)
PASS       publish-locked (checkFailed)
PASS       quiz-decline (cancelled)
PASS       quiz-unclear (published)
PASS       revise-same-twice (published)
PASS       revise-split-check (published)
PASS       tracker-ask (published)
PASS       tracker-decline (unconfigured)
```

14/14 PASS, no AMBIGUOUS.

| path | covers |
| --- | --- |
| local-approve | local tracker, explore, approve first; the `.scratch/csv-export/issues/NN-<slug>.md` template (title, What to build, Blocked by / "None (can start immediately)", Status, criteria) |
| github-issue | reference `#7` read with comments; `alreadyExplored` skip; real-tracker publish branch |
| revise-same-twice | the person's loop, same feedback twice (`Draft` 3 visits) |
| quiz-unclear | asked-until-given: revise with blank feedback twice, then approve |
| revise-split-check | a revision by the person's feedback, then the Draft check failing once (dangling blocker) |
| draft-wrong-once | wide refactor (expand–migrate–contract): contract not blocked by every migrate once |
| draft-bound | blockers that form a cycle three times → `checkFailed` |
| explore-wrong-once / explore-bound | `exploration.md` missing `## ADRs` once / three times |
| quiz-decline | decline of the breakdown form → new end `cancelled` |
| tracker-ask / tracker-decline | no tracker configured → form telling the user to run `/setup-matt-pocock-skills`; answer / decline → `unconfigured` |
| gather-missing | a reference that cannot be read → `failed` |
| publish-locked | the tracker refuses the second create → `checkFailed`, `posted` = `[{ticket 1, #8}]` |

## Real agent (`check.sh . claude real-github-revise`, logs/check/summary-claude-real-github-revise.txt)

```
PASS       real-github-revise (published)
  agent    agent.Draft.1.json: claude
  agent    agent.Draft.2.json: claude
  agent    agent.Explore.1.json: claude
  agent    agent.Gather.1.json: claude
  agent    agent.PublishIssues.1.json: claude
```

Path: issue `#7` as reference, tracker `github`, explore the `app` repo, the user asks for a revision ("Add a final ticket titled 'Document the CSV export for finance', blocked by every other ticket"), then approves. Every agent state ran with Claude; none was missed.

What the files showed, against the outcomes:
- `context.md`: the work in its own words, then `## Reference` with the issue body and both comments, verbatim.
- `exploration.md`: the three sections; glossary terms (Invoice, Account, Line item, Ledger), ADR 0001 (integer cents, format at the edge), prefactoring "extract a shared invoice query" (as the issue comment proposed).
- `breakdown.md` (second draft): 4 tickets: 1 prefactor (shared query), 2 date-range export (blocked by 1), 3 single-invoice export (blocked by 1, 2: it reuses ticket 2's serializer), 4 "Document the CSV export for finance" (blocked by 1, 2, 3). The revision did what was asked.
- Fake tracker (`world/tracker/log.jsonl`): 4 `create` in dependency order (#8–#11), each `parent: 7`, label `ready-for-agent`, native `blockedBy` with real ids ([], [8], [8,9], [8,9,10]); bodies have `## Parent`, `## What to build`, `## Acceptance criteria` and no `## Blocked by` (native edges). Issue #7 left open with its own labels; no `close`, `edit`, `label` or `comment` on it (only `view`).
- Loops: the real agent took no check loop (the Draft check passed on both drafts; Explore passed first time). The check loops are tested by the stand-ins only.
- Where it differed from the stand-in: it chose ticket 3 blocked by 2 as well as 1 (a real dependency on the serializer), and a feature slug `invoice-csv-export`. It did not take any branch keyed on the fakes' switches.

## Runs it took

- `validate`: 2 direct (logs/01, logs/02) + 3 inside `check.sh` = 5; errors only at the first (P1, triggers not written yet).
- `check.sh`: 3 (2 scripted: 13/14 then 14/14; 1 real agent: PASS).

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| the codebase | `repo` | `fixtures/repos/<case>` built by `fixtures/setup.sh` from `processes/ToTickets/scripted/fake.json`: `app` (glossary, ADR, spec, two inline-SQL pages), `legacy` (no ADRs), `bare` (nothing) |
| the issue tracker | `trackerCli` | `fixtures/tracker.mjs` copied to `tracker/` and `tracker-locked/` (whose `.server/max-creates` = 1 refuses the second create); commands view/list/create(--parent, --blocked-by, --label)/link/label/comment/edit/close; every call in `log.jsonl` |
| `/setup-matt-pocock-skills` | — | not run: the `AskTracker` form tells the user to run it and to name the tracker |
| the user's project (`.scratch/…`) | — | the instance's own files (written by the `WriteLocal` handler: computed paths) |
| linked docs (tracker doc's "sub-issue operation") | — | not given; modelled as the tracker's `--parent` |

## Ambiguities and what I decided

- **When to check the tracker.** The source says the tracker "should have been provided" at the top; patterns.md puts the setup check right before the first step needing it, so `CheckTracker` runs after the approval. A user without a tracker sees the breakdown first.
- **"Tell the user to run /setup-matt-pocock-skills"**: a form whose message says so and lets the user name the tracker (`local` / `github`); its decline ends `unconfigured`.
- **Tracker kinds**: only `local` and `github` (the fake). "Linear, …" are the same branch with another CLI.
- **"Work the frontier"**: read as publishing in dependency order (which the Draft check guarantees: every blocker has a smaller number); working the tickets afterwards is out of scope.
- **Decline of the breakdown form**: the source has no non-success end → a new `cancelled` end (patterns.md "Declines"). Decline of the tracker form → `unconfigured`.
- **Bounded checks**: Draft and Explore checks retry up to 3 tries in all, then `checkFailed` (the source gives no failure end). The PublishIssues check fails at once (an outside effect), `posted` saying what the tracker holds.
- **"Fetch a URL"**: the Gather prompt says to fetch it with its tools; no URL path was run (no fake web).
- **"If the user passes a reference"**: a start parameter; the scripted fake covers a spec path in the repo (not run as its own path: `gather-missing` uses a missing one) and an issue number.

## Untested / listed

- `timedOut` on each agent state (routed to the root end): no path.
- `Gather` with a readable spec path in the repo: only the missing case (failed) and the issue case run.
- The check that `breakdown.md` names every ticket title, the prefactor-first and kinds checks: no wrong-once path of their own (the Draft check's wrong-once paths fail the blocker and expand–contract rules).
- Soft rules kept in prompts only: slice size (one context window), no file paths/snippets in tickets. The real agent's tickets had no file paths; `exploration.md` did name files (allowed: it is not a ticket).
- `Explore`/`Draft` check loops ran with the stand-in only; the real agent passed each check on the first try.
