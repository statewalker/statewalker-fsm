# RESULT: `to-tickets` → `ToTickets`

Library: `processes/ToTickets` (one process, four composites: `Intake`, `Survey`, `Breakdown`, `Publish`;
14 leaves; 4 agent states: `FetchReference`, `ExploreCode`, `DraftSlices`, `PublishTracker`).
Mapping, ends, loops and goals: `MAPPING.md`.

## check.sh (scripted stand-ins), `logs/04-check.txt`

```
validate: ok; build: ok
PASS       edges-cycle-once (published)
PASS       edges-never-sound (failed)
PASS       explore-failed (published)
PASS       issue-to-tracker (published)
PASS       local-plan (published)
PASS       quiz-declined (cancelled)
PASS       reference-missing (failed)
PASS       revise-split (published)
PASS       revise-unchanged (published)
PASS       source-declined (cancelled)
PASS       source-empty-once (published)
PASS       source-empty-twice (cancelled)
PASS       spec-to-tracker (published)
PASS       tracker-down (failed)
PASS       unconfigured-explore (published)
PASS       wide-refactor (published)
```

16/16 PASS, no AMBIGUOUS. (`logs/check/summary.txt` holds only the last check.sh run, the real-agent
one: a one-path run overwrites it, so the full summary is kept in `logs/04-check.txt`.)

| Path | What it covers |
| --- | --- |
| local-plan | plan text, local tracker, no repo: explore skipped, one file per ticket, blockers first |
| unconfigured-explore | no tracker configured: the setup notice is shown on `AskSource`, local files; repo explored |
| issue-to-tracker | reference `#12`: fetched, repo explored, issues on the fake tracker as sub-issues of 12 |
| spec-to-tracker | reference a spec path in the repo, a tracker with no parent issue |
| revise-split | the quiz loop: "too coarse", the second draft has 4 tickets |
| revise-unchanged | the quiz loop repeated with the same feedback twice (round 3) |
| quiz-declined, source-declined | the declined forms → `cancelled` |
| source-empty-once, source-empty-twice | the "asked until given" loop on `AskSource`, then given / declined |
| reference-missing | the reference cannot be read → `failed` |
| edges-cycle-once | the edge check sends a cyclic draft back once |
| edges-never-sound | three tangled drafts → `failed` |
| explore-failed | repo missing: exploring fails, drafting goes on → `published` |
| tracker-down | the tracker command cannot run → `failed` |
| wide-refactor | a rename: expand, two migrate batches, contract blocked by both |

Not tested: `timedOut` (the 20m leaf timeout on `DraftSlices`; no knob to shorten a leaf timeout from params).

## Real agent

`check.sh . claude issue-to-tracker` (`logs/05-check-claude.txt`, 23:34:20 → 23:35:47): the run **ended
`published`**, through `FetchReference` → `ExploreCode` → `DraftSlices` → `CheckEdges:sound` → `Quiz:approve`
→ `PublishTracker`, the same route as the stand-in. check.sh prints `FAIL` only on two `vars` checks that
pin stand-in values:

- `published`: the real agent drafted 6 tickets (issues 13–18), the stand-in 3. Expected: the path's `vars`
  are the stand-in's numbers.
- `parentIssue`: the real agent returned the number `12`, the stand-in the string `"12"`. The prompt said
  "digits only", which a real agent read as a number. Harmless here (`PublishTracker` passed `--parent 12`),
  but a check against `"12"` fails.

What the files show, against the outcomes in `MAPPING.md`:

- `reference.md`: issue 12's body and **both** comments, verbatim (full body and comments: met).
- `exploration.md`: the three sections; glossary from `CONTEXT.md` (and it warns not to say "wishlist"),
  ADR 0001 read correctly (carts live in the orders service), two prefactors (a cart-store seam, a pure merge).
- `breakdown.md`: 6 tickets in the exact numbered shape: 2 prefactors with no blockers, then save (1) →
  list (3) → restore (2, 4) → expire after 90 days (4). The 90-day expiry comes from Bo's comment on issue 12,
  which the stand-in ignores. Vertical slices, the domain words, no file paths in titles or "delivers".
- Tracker (`.home/issue-to-tracker/fixtures/tracker/issues.json`): issues 13–18 created blockers first, each
  with native `blockedBy` mapped to real issue ids (`#17` blocked by 14, 16), each a sub-issue of 12, each
  labelled `ready-for-agent`; the body follows the issue template (Parent, What to build, Acceptance criteria;
  no "Blocked by" section, as native links were used). `changes.log` does not exist: issue 12 was not
  closed, edited or commented (met).

Where the real agent went another way than the stand-in: the number of tickets (6 vs 3, using a comment the
stand-in does not read), and the type of `parentIssue`. Some acceptance criteria name the orders service and
the web app (layers), which the source allows ("avoid specific file paths"), not file paths.

## Runs it took

- validate: 2 (`logs/01-validate.txt`: only P1, as step 2 asks; `logs/02-validate.txt`: valid, no warnings)
- check.sh, scripted: 2 (`logs/03-check.txt`: 15/16 and 2 AMBIGUOUS; `logs/04-check.txt`: 16/16)
- check.sh, real agent: 1 (`logs/05-check-claude.txt`)

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| The codebase | `repo` | `fixtures/repo/`, written by `fixtures/setup.sh` from `processes/ToTickets/scripted/repo.json` (glossary, an ADR, a spec with a comment) and committed with `git init` |
| The issue tracker | `tracker`, `trackerCli`, `triageLabel` | `fixtures/tracker.sh` (→ `tracker.mjs`): list / show / create with native `--blocked-by` and `--parent` / edit / comment / close; data in `tracker/issues.json` seeded from `scripted/tracker.json` (issue 12, a PRD with two comments); every edit, comment or close is logged to `tracker/changes.log` |
| `/setup-matt-pocock-skills` | — | notice text only |
| The conversation context | — | the `plan` field of the `AskSource` form |

## Where the source was ambiguous, and what I decided

1. **"If not, tell the user to run `/setup-matt-pocock-skills`."** The source does not say whether the work stops. Decided: a notice on `AskSource` (patterns.md), and publishing falls back to local files.
2. **The conversation context** is not reachable by a process: it becomes the `plan` text of a form; a form with neither plan nor reference is asked again (a loop the source does not name).
3. **Cancel**: the source names none; both forms route their decline to a `cancelled` end.
4. **"Explore the codebase (optional)… If you have not already explored"**: optional = a `repo` parameter given or not; a failed exploration does not stop the work.
5. **Blocking edges must give a dependency order** ("numbered … in dependency order (blockers first)"), but the source never checks them. Added a code check (`CheckEdges`, engine row) that sends a draft with an unknown blocker or a cycle back, at most three drafts, then `failed`. No honest input breaks this; the stand-in takes it on `edges-cycle-once` and `edges-never-sound` only.
6. **"Work the frontier"** is read as the publish order (topological, ties in drafted order), not as a step.
7. **Local vs real tracker**: `tracker` absent or `local` → files; any other name → the tracker command. The local template's `Status:` line uses `triageLabel` (default `ready-for-agent`).
8. **"Use the platform's native blocking relationship where it has one; otherwise 'Blocked by' in the body"**: the fake has native links, so the prompt asks for `--blocked-by` and leaves the section out.
9. **"Do NOT close or modify any parent issue"**: a prompt rule for `PublishTracker` and `FetchReference`; the fake logs every modification so a real run can be checked.
10. **The prototype-snippet exception** and "avoid file paths" are rules in the `DraftSlices` prompt, not states.
