# RESULT: code-review skill as an FSM process

Library: `processes/CodeReview` (root), `processes/StandardsReview` and `processes/SpecReview`
(children spawned at once by `Review`: the "two parallel sub-agents with fresh context").

## check.sh (scripted stand-ins): `logs/check/summary.txt`

```
PASS       ask-fixed-point (reported)
PASS       ask-spec-blank (reported)
PASS       ask-spec-path (reported)
PASS       ask-spec-same-twice (reported)
PASS       ask-tracker (reported)
PASS       bad-ref (badRef)
PASS       empty-diff (emptyDiff)
PASS       fixed-point-declined (cancelled)
PASS       missing-repo (failed)
PASS       no-spec-declined (reported)
PASS       no-spec (reported)
PASS       spec-bound (checkFailed)
PASS       spec-file (reported)
PASS       spec-issue (reported)
PASS       spec-path (reported)
PASS       standards-sendback (reported)
PASS       tracker-declined (unconfigured)
```

17/17 PASS, no AMBIGUOUS (logs/10-check.txt).

## Real agent (claude): `logs/check/summary-claude.txt`

```
PASS       real-spec-issue (reported)
```

Path `paths/real-spec-issue.json`: repository case `issue` (commit message "Closes #12"), tracker
given, fixed point `main`. It goes through all 5 agent states: `Pin`, `FindSpec`, `FindStandards`,
`root.1/StandardsCheck`, `root.2/SpecCheck`. Each run took under a minute.

What the files showed (latest run: `logs/09-real-report.md`, first run: `logs/06-real-report-first.md`):

- `Pin`: `pinResult: ok`, `diffCommand: git diff main...HEAD`, `commits` = one oneline commit: meets
  the outcome.
- `FindSpec`: followed `Closes #12` through `TRACKER.md` to `issues/12.md`, `specSource: issue`,
  `spec.md` = the issue text: meets the outcome, and the order (issue first) held.
- `FindStandards`: `["CONTRIBUTING.md"]`: CONTRIBUTING.md is on the list, as the source requires;
  the spec file was not listed as a standard.
- `StandardsCheck`: 6 findings, 4 **hard** ones citing CONTRIBUTING.md rules 1–4 by quote, and 2
  **judgement call**s (Primitive Obsession, Speculative Generality on `logCode`), with the hunks
  quoted; it noted that no tooling enforces the rules. It kept to the Standards axis.
- `SpecCheck`: 4 findings (unknown code does not throw, case-sensitive match, SAVE20 and `logCode`
  scope creep), each quoting the spec line; it also noted that SAVE10 is correct but did not count it.
- `report.md`: `## Standards` and `## Spec` verbatim, unmerged, last line
  `Summary: Standards: 6 findings (worst: …). Spec: 4 findings (worst: …).`: one worst per axis, no
  winner picked across axes.
- The real agent took no loop: both counts were usable on the first try. The check loops
  (`standards-sendback`, `spec-bound`) are tested by the stand-ins only.
- Where the real agent went another way than the stand-in: the counts are 6/4 rather than 5/3 (it
  also flagged `logCode` as Speculative Generality, and split the scope creep into two findings).
  No branch depends on the counts.
- Fix made after the first real run: `worst` ended with a period, so the summary read
  "exists.).". The prompts now ask for no final period, and `Aggregate` strips a trailing period.
  The real path was rerun twice after that (logs/08, logs/09), and the scripted paths once (logs/10).
- Word counts: Standards 260, Spec 188 (the source asks for under 400 each; that is a soft rule,
  kept in the prompt only).

Other branches (`AskSpec`, `AskTracker`, `AskFixedPoint`, bad ref, empty diff, the check loops) ran
with the stand-ins only.

## Number of runs

- validate: 2 standalone (`logs/01`, `logs/02`), plus the one inside each check.sh run
- check.sh: 7 (scripted: logs/03, 04, 07, 10; real: logs/05, 08, 09; 03 had 2 AMBIGUOUS, all others passed)

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| the git repository under review (the skill's cwd) | `repo` | `fixtures/repos/<case>` (`issue`, `path`, `file`, `nospec`, `miscount`, `specbound`), built by `fixtures/setup.sh` → `fixtures/build.mjs` from `processes/CodeReview/scripted/repos.json` (the stand-ins' copy) |
| the issue tracker and "the tracker doc" (linked but not given) | `tracker` (doc path) | `fixtures/tracker/TRACKER.md` (says issue `#N` is `issues/N.md`) + `issues/12.md` |
| the spec path the user passes | `specPath` | `design/discount.md` in case `path`, `notes/plan.md` in case `nospec` (given through `AskSpec`) |
| `/setup-matt-pocock-skills` | none | only named in the `AskTracker` message |

## Ambiguities in the source and what I decided

- **Tracker missing.** "The issue tracker should have been provided to you. If not, tell the user to run
  `/setup-matt-pocock-skills`." A later step uses the tracker (issue references "fetched via the
  workflow in the tracker doc"), so following patterns.md it is a start parameter. When it is
  missing, a form (`AskTracker`) shows the notice and asks for the path. Declining it ends the run
  as `unconfigured`. An alternative reading, going on without issue lookups, was not taken.
- **No fixed point given.** "ask for it": `AskFixedPoint`, asked until it gets a non-blank ref.
  The source names no end for a decline, so a decline goes to a new end, `cancelled`, with
  `status: "withdrawn"`.
- **Bad ref / empty diff "should fail here"**: two ends, `badRef` and `emptyDiff`, and no loop back
  to ask again.
- **Spec asked of the user.** A path goes back to `FindSpec`, which reads it as the "path"
  alternative, so the person drives the loop. "There isn't one" goes to `noSpec`. A declined form
  counts as the same thing (the outcome the source gives for going without a spec), and
  `specAnswer: "declined"` tells the two apart.
- **"Spawn both sub-agents in parallel ... fresh context window"**: two child processes spawned by
  one leaf. When there is no spec, only the Standards child is spawned, and `Aggregate` writes
  "no spec available" under `## Spec` with "Spec: skipped" in the summary.
- **Summary line** "total findings per axis, and the worst issue within each axis": each review
  agent also returns `findings` (a count) and `worst`, since the source's sub-agents return only
  prose. The triggers check these (bounded: 3 tries, then `checkFailed`, a new root end with
  `failedAxis`).
- **"Under 400 words"**, "Quote the spec line", "Skip anything tooling enforces" are kept in the
  prompts only, as soft rules.
- **"Do not merge or rerank"**: `Aggregate` is code, not an agent, so it cannot rerank.

## Declines

| Form | Decline goes to | Path |
| --- | --- | --- |
| `AskTracker` | `unconfigured` | `tracker-declined` |
| `AskFixedPoint` | `cancelled` (`status: "withdrawn"`) | `fixed-point-declined` |
| `AskSpec` | the run goes on with no spec (`specAnswer: "declined"`) | `no-spec-declined` |

## Untested

- The `timedOut` routes of every agent state (`Pin`, `FindSpec`, `FindStandards` → root end;
  `StandardsCheck`/`SpecCheck` → `*TimedOut` leaf → `failed` → parent `childFailed`).
- `childFailed` at `Review`: no honest input makes a child's agent fail once `Pin` has read the
  repository. The `failed` route is tested at the root only (`missing-repo` → `Pin` fails).
- `FindSpec` and `FindStandards` `failed`: these lead to the same root end as `Pin` failing, which
  `missing-repo` tests.
- The trigger checks of `Pin` (`pinResult` outside ok/badRef/emptyDiff), `FindSpec` (`specSource`
  outside the four values, or `spec.md` empty) and `FindStandards` (not a list of paths). They fail
  at once, and no wrong-once path was written for them. The wrong-once and bound paths cover the
  two checks the summary line reads (`standards-sendback`, `spec-bound`).
- "CODING_STANDARDS.md / CONTRIBUTING.md must be on the list when it exists": the trigger cannot
  read the repository, so this is asked in the prompt only. The real run listed CONTRIBUTING.md.
- The check loops are tested with the stand-ins only. Their rule (a whole-number count) is one no
  honest real agent breaks.
