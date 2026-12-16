# RESULT: code-review skill → `CodeReview` process library

Library: `processes/CodeReview` (root), `processes/StandardsReview` and `processes/SpecReview` (children, spawned together by `CodeReview/Review`). Mapping: `MAPPING.md`.

## check.sh (scripted), `logs/check/summary.txt`

```
PASS       ask-fixed-point-tracker (reported)
PASS       ask-spec-loop (reported)
PASS       bad-ref (badRef)
PASS       cancelled (cancelled)
PASS       child-spec-bound (childFailed)
PASS       child-standards-bound (childFailed)
PASS       docs-found (reported)
PASS       empty-diff (emptyDiff)
PASS       issue-found (reported)
PASS       no-spec (reported)
PASS       no-tracker-declines (reported)
PASS       path-found (reported)
PASS       repo-missing (failed)
PASS       standards-bound (checkFailed)
```

14/14 PASS, no `AMBIGUOUS` line.

| Path | What it covers |
| --- | --- |
| issue-found | spec from an issue reference via the tracker doc (alternative 1); both reviewers; review.md headings and summary |
| path-found | spec from the path passed (alternative 2); FindStandards check wrong once (CONTRIBUTING.md missed), visits 2 |
| docs-found | spec file under `specs/` matching the branch (alternative 3); both child checks wrong once (a smell filed as hard; a finding without a quote), visits 2 each |
| ask-spec-loop | nothing found → AskSpec; the same unusable path twice, then `path` with no path (`unclear`), then a usable path (alternative 4, `asked`) |
| no-spec | user says there is no spec: Spec reviewer not spawned, `## Spec` reads "no spec available" |
| no-tracker-declines | tracker missing → notice form declined (on without it) → issue not fetchable → AskSpec declined → standards only |
| ask-fixed-point-tracker | no fixed point → asked; tracker missing → given in the form |
| cancelled | fixed-point form declined → `cancelled` |
| bad-ref | fixed point does not resolve → `badRef`, nothing else runs |
| empty-diff | empty diff → `emptyDiff`, nothing else runs |
| repo-missing | repository unreadable → PinPoint's agent fails → `failed` |
| standards-bound | FindStandards check fails 3 times → `checkFailed` |
| child-standards-bound | Standards reviewer check fails 3 times → child fails → `childFailed` (spec child reported: the children end differently) |
| child-spec-bound | Spec reviewer check fails 3 times → `childFailed` |

## Real agent (step 5b), `logs/check/summary-claude-real-issue-found.txt`

```
PASS       real-issue-found (reported)
  agent    agent.ReviewStandards.1.json: claude
  agent    agent.ReviewSpec.1.json: claude
  agent    agent.FindSpec.1.json: claude
  agent    agent.FindStandards.1.json: claude
  agent    agent.PinPoint.1.json: claude
```

Path `paths/real-issue-found.json` (repo case `issue`, fixed point `main`, tracker given). All five agent states ran with the real `claude` CLI and the run took about 2 minutes. It took no loop: every check accepted the first output, so the loops are tested only by the stand-in paths.
- PinPoint: `baseSha` 6758236…, `diffCommand` `git diff main...HEAD`, the 2-commit log, `diffFiles` [src/retry.ts, src/upload.ts]. These match the stand-in.
- FindSpec: found `#12` through the tracker doc and copied the issue text to `spec.md`.
- FindStandards: `["CODING_STANDARDS.md"]`, the same as the stand-in.
- ReviewStandards: found 2 hard violations, the same two the stand-in gives (4 parameters, `console.log`), both citing CODING_STANDARDS.md. Unlike the stand-in it flagged no baseline smell (the stand-in adds `possible Data Clumps`).
- ReviewSpec: found 3 findings, each quoting a spec line. One `wrong` says HTTP error statuses are never retried, because `fetch` resolves on them. One `wrong` says the attempt numbers are off by one. One `partial` says the last failed attempt is never logged. The stand-in gives one `missing` finding. All three findings are reasonable readings of the diff against issue #12.
- review.md has `## Standards`, `## Spec` and the summary line, with each axis's own worst issue and no ranking across axes. The outcomes in MAPPING.md hold. Each `worst` line is a long sentence; the source does not limit its length.

## Counts

- `validate`: 2 standalone runs (one with P1 only, then valid on the first full one), plus the validate step inside each of 3 check.sh runs.
- `check.sh`: 3 runs: one full scripted run (14/14 on the first try), one scripted run of `real-issue-found`, and one real `claude` run of `real-issue-found`.

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| The git repository under review | `repo` | `fixtures/repos/<case>`, built by `fixtures/setup.sh` + `build.mjs` from `processes/CodeReview/scripted/fake.json`, with fixed dates so the SHAs are deterministic. Cases: issue, path, docs, none, empty, stdbound, childbound, specbound. |
| The issue tracker and its doc ("should have been provided to you") | `tracker` | `fixtures/tracker/TRACKER.md` (issue #N is `issues/N.md`), `issues/12.md`, `issues/13.md` |
| A spec path the user passes | `specPath` | `fixtures/specs/export.md`, `specs/cleanup.md` |
| `/setup-matt-pocock-skills` | — | named only, in the AskTracker notice; not run |
| The fixed point the user says | `fixedPoint` | a start parameter, or asked |

The stand-ins for the children (`StandardsReview/scripted/judgments.json`, `SpecReview/scripted/judgments.json`) key their findings on the repository case name, which is the last segment of `repo`.

## Ambiguities and decisions

- **Tracker check placement.** The source states it before step 1. It is placed after PinPoint, the check that fails without asking anyone, and right before FindSpec, the only step that uses the tracker. The tracker is no end condition: declining the notice form goes on without issue lookups, because the tracker feeds only one of the four places the spec can be found.
- **Fixed point declined.** The source has no non-success end that fits, so this goes to a new end, `cancelled`, which does nothing outside.
- **"Should fail here".** A bad ref and an empty diff are two root ends, `badRef` and `emptyDiff`, and the run stops there. They are not asked again.
- **Ask-for-spec loop.** A path the user gives goes back to FindSpec as `specHint` (source `asked`). When it is not found there either, the user is asked again with the reason. This loop is unbounded because a person drives it. A decline means no spec, recorded as `specAnswer: "declined"`.
- **"Quote the spec line for each finding".** Scope-creep findings have no spec line, so they quote `"(not in spec)"`. The ReviewSpec trigger checks that every other quote appears in the spec, after normalising Markdown and spaces.
- **"Baseline smells are always judgement calls"** is checked through the form the prompt fixes: a `- hard:` line containing `possible <Smell>` is sent back. No honest input makes the real agent break this rule, so the loop is tested only by the stand-in (docs-found, child-standards-bound) and is untested by the real agent.
- **Bounds.** The source puts no bound on its checks. Every loop with no person in it is bounded at 3 checks, using `state:visit`: on the third failed check it ends on `checkFailed`. In a child, `checkFailed` and `timedOut` go to a failure leaf, so the parent sees `childFailed`. The root then ends on `childFailed` and no review.md is written, because the source says nothing about reporting a single axis.
- **"The worst issue within each axis"** is the aggregator's judgement in the source. Here Aggregate is code, so each reviewer returns `worst` and Aggregate copies it. The counts are the `- ` finding lines of each report.
- **"Under 400 words"** is a soft rule, given in the prompts only.
- **"Skip anything tooling already enforces"** and **"the repo overrides"** are in the prompt only and are untested, because the report alone cannot show them.
- **Runtime-only wording**, all out of scope: "in the foreground", "fresh context window" (each child agent starts fresh by construction), and "the sub-agent has no other access to it". The baseline is pasted in full in `prompts/ReviewStandards.md`.
- **Fail-at-once checks.** PinPoint's form (status, 40-hex SHA, diff command, commit list) and FindSpec's form (a known source, with spec.md and specRef when found) send `failed` at once rather than sending the work back. A missing repository is the honest failure, covered by `repo-missing`. FindSpec's and FindStandards' own `failed` routes lead to the same root end and are not run separately.
- **Untested routes.** `timedOut` on all five agent states is untested. `failed` from ReviewStandards and ReviewSpec (a missing report) is also untested: it is the child's `failed` end, which the parent sees as `childFailed`, the route the bound paths cover.
