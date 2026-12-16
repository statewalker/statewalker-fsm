# RESULT: to-tickets skill → `ToTickets`

Library: `processes/ToTickets` (one process, flat chart, 10 leaves). Mapping, ends, loops and goals: `MAPPING.md`.

## check.sh (scripted stand-ins): `logs/check/summary.txt`

```
PASS       p01-local-spec-explored (published)
PASS       p02-tracker-refactor-invalid-once (published)
PASS       p03-setup-declined (notConfigured)
PASS       p04-setup-unusable-then-local (published)
PASS       p05-quiz-revise (published)
PASS       p06-quiz-revise-unchanged (published)
PASS       p07-quiz-unusable (published)
PASS       p08-quiz-declined (cancelled)
PASS       p09-gather-failed (failed)
PASS       p10-explore-failed (published)
PASS       p11-draft-limit (failed)
PASS       p12-publish-failed (failed)
```

No AMBIGUOUS and no NOTE lines (`logs/09-check.txt`).

| Path | What it covers |
| --- | --- |
| p01 | local tracker, spec reference, codebase explored, approved first time; checks the ticket files' Blocked by / Status lines |
| p02 | issue tracker, issue #7 as reference (parent), no codebase; Draft's expand–contract check fails once (contract not blocked by every migrate), fixed |
| p03 | no tracker given, the setup form (with the `/setup-matt-pocock-skills` notice) declined → `notConfigured` |
| p04 | setup asked until usable (issue tracker without location, then local with a custom label) |
| p05 | quiz `revise` → Draft round 2 splits ticket 3 → approve |
| p06 | quiz `revise` twice with the same feedback (loop with unchanged data) |
| p07 | quiz `revise` without feedback → asked again |
| p08 | quiz declined → `cancelled`, nothing published |
| p09 | reference that cannot be read → Gather fails → `failed` |
| p10 | codebase that cannot be read → Explore fails → goes on to Draft (the step is optional) |
| p11 | contradictory plan: the breakdown always has a forward blocker → three tries → `failed` |
| p12 | tracker that cannot be reached → PublishTracker fails → `failed` |

## Real agent (step 5b): `logs/check/summary-claude.txt`

```
PASS       real-tracker-refactor (published)
```

Path `paths/real-tracker-refactor.json`: issue #7 on the fake tracker, a quiz `revise` ("fold jobs/ into the api/ migrate batch, and make sure the contract ticket waits for every migrate batch"), then approve. Route: CheckSetup → Gather → ExploreOrSkip:skip → Draft → Quiz:revise → Draft → Quiz:approve → PickTracker:tracker → PublishTracker:published. The real Draft passed the trigger's checks first time each round (no `invalid` loop).

What the files showed (read by hand, `.home/real-tracker-refactor`, not committed):
- `gathered.md`: Goal + Requirements, including both comments of #7 (CI green, jobs/ folded into api/).
- `breakdown.json`: expand (1) → migrate api+jobs (2, blocked by 1), migrate web (3, blocked by 1) → contract (4, blocked by 2 and 3): the source's expand–contract sequence, jobs/ folded as the tech lead asked. Criteria avoid file paths. Round 1 already met the feedback, so round 2 kept it.
- fake tracker: issues #8–#11 created in order, each a sub-issue of #7, native `blockedBy` (#9, #10 ← #8; #11 ← #9, #10), label `ready-for-agent`, body from the issue template (Parent, What to build, Acceptance criteria; no Blocked by section). #7 unchanged (open, needs-triage, same body).
- Where the real agent differed from the stand-in: titles and criteria wording only; the stand-in's first-round mistake (p02) was not made.

Untested: the `timedOut` routes of Gather, Explore, Draft, PublishTracker (they go where `failed` goes).

## Runs it took

- standalone `validate`: 4 (`logs/01`, `02`, `06`, `07`); check.sh also validates on each run.
- `check.sh`: 6: scripted full runs 3 (`logs/03`, `08`, `09`), real-agent runs 3 (`logs/04`: no path file, my shell error; `05`: PASS before the engine rename; `10`: PASS after it).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| the codebase (glossary, ADRs, a spec) | `repo` | `fixtures/repo`, written by `fixtures/setup.sh` from `processes/ToTickets/scripted/fake.json` |
| the issue tracker (GitHub, Linear…) | `tracker: "tracker"`, `trackerPath` | `fixtures/tracker`: `tracker.sh` (list, view, create with `--parent`, `--blocked-by`, `--label`; no edit or close), issues from `fake.json` |
| the conversation | `context` | text in each path's params |
| `/setup-matt-pocock-skills` | — | out of run: named in the setup form's message; its result is the form's answer |

## Ambiguities and decisions

- **Tracker not provided**: a start parameter; when missing, a form whose message carries "run /setup-matt-pocock-skills"; its decline ends `notConfigured` (patterns.md).
- **Quiz declined**: the source names no end for it; a new `cancelled` end (not `notConfigured`, which would misreport it).
- **"Explore the codebase (optional)"**: optional = only when `repo` is given; an Explore that fails goes on to Draft.
- **Conversation context**: a start parameter `context`; a reference is a spec path in `repo` or an issue `#n` on the tracker; an issue reference becomes `parentIssue` for sub-issues.
- **"Blockers first" / "dependency order"**: Draft's trigger requires every blocker to have a lower number (so no cycle); PublishTracker's trigger requires every blocker's issue to be created first.
- **Wide refactors**: ticket `kind` (expand, migrate, contract, integrate) and checks: each migrate blocked by an expand, contract/integrate blocked by every migrate. Prefactor tickets must come first.
- **Draft checks loop**: three tries, then `failed`; the user's `revise` resets the count.
- **Local tickets** are written by code (the template is fixed), at `.scratch/<feature>/issues/<NN>-<slug>.md`; `feature` is a slug Gather names.
- **Label**: `readyLabel`, fallback `ready-for-agent` ("unless instructed otherwise").
- **"Work the frontier"**: read as the publish order; working the tickets is after the process (out of scope). `disable-model-invocation` is out of scope.
- **"Avoid file paths or code snippets"** and "sized for one context window": prompt rules only, not checked by a trigger (no honest check on prose).
