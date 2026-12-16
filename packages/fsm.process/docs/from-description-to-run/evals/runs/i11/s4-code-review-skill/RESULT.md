# RESULT: code-review skill as an FSM process

Library: `processes/CodeReview` (root), `processes/StandardsReview` and `processes/SpecReview` (one child per axis, spawned together by `Reviews`).

## check.sh (scripted stand-ins), `logs/check/summary.txt`

```
PASS       ask-fixed-point (reported)
PASS       bad-ref (badRef)
PASS       empty-diff (emptyDiff)
PASS       fixed-point-declined (cancelled)
PASS       issue-spec (reported)
PASS       pin-failed (failed)
PASS       pin-retry (reported)
PASS       spec-argument (reported)
PASS       spec-blank (reported)
PASS       spec-declined (reported)
PASS       spec-none (reported)
PASS       spec-path-repeat (reported)
PASS       standards-bound (childFailed)
PASS       tracker-asked (reported)
PASS       tracker-declined (reported)
```

No `AMBIGUOUS` line.

| Path | Covers |
| --- | --- |
| issue-spec | main path: fixed point given, spec from issue `#12` through the tracker doc, both axes, `review.md` |
| pin-retry | PinFixedPoint check fails once (stand-in gives an abbreviated SHA for tag `v1`), sent back, pinned |
| bad-ref | end `badRef` (fixed point `nope`) before any sub-agent |
| empty-diff | end `emptyDiff` (fixed point = the head branch) before any sub-agent |
| pin-failed | agent `failed` (repository missing) → root `failed` |
| ask-fixed-point | no fixed point given → asked; same blank answer twice (asked-until-given loop), then `main` |
| fixed-point-declined | declined form → new end `cancelled`, `status: "withdrawn"` |
| tracker-asked | no tracker doc → AskTracker (message names `/setup-matt-pocock-skills`) → path given → issue spec |
| tracker-declined | AskTracker declined → lookup goes on without issues → spec file under `docs/specs/`; FindStandards check fails once (CONTRIBUTING.md left off the list), sent back |
| spec-path-repeat | no spec → AskSpec; the same wrong path twice (FindSpec ↔ AskSpec loop), then a real path → `argument`; StandardsCheck check fails once (a smell tagged `[hard]`) |
| spec-none | AskSpec "none" → no SpecReview, "No spec available" in `review.md` |
| spec-declined | AskSpec declined → same as none, told apart by `specAnswer: "declined"` |
| spec-argument | `specPath` given at start → `argument`, AskSpec never opened |
| spec-blank | AskSpec "path" with a blank path, twice (asked-until-given loop), then none |
| standards-bound | StandardsCheck check fails three times (fake `stubborn`) → `StandardsFailed` → child failed → root `childFailed` |

## Real agent (step 5b), `logs/check/summary-claude.txt`

```
PASS       real-issue-spec (reported)
  agent    agent.StandardsCheck.1.json: claude
  agent    agent.SpecCheck.1.json: claude
  agent    agent.FindSpec.1.json: claude
  agent    agent.FindStandards.1.json: claude
  agent    agent.PinFixedPoint.1.json: claude
```

`paths/real-issue-spec.json` (fake repo `issue`, fixed point `main`, tracker doc given) goes through all five agent states; no agent state was missed. It ended `reported` in about 4 minutes.

What the files showed, against MAPPING.md's outcomes:

- PinFixedPoint: `resolvedSha` = main's real SHA (40 hex), `diffCommand` = `git diff main...HEAD`, `commitList` = the two real `git log --oneline` lines, `filesChanged` = 2. Correct.
- FindSpec: followed the tracker doc, `specSource: issue`, `specRef: #12`, `spec.md` = the issue's text. Correct.
- FindStandards: `standardsFiles` = `rootDocs` = `CONTRIBUTING.md`. Correct.
- StandardsCheck: 6 findings, 4 `[hard]` each citing CONTRIBUTING.md and quoting the rule, 2 `[judgement]` smells ("possible Mysterious Name", "possible Primitive Obsession"); no smell tagged `[hard]`. The stand-in had 4 (it missed the untested `calc2` and the Primitive Obsession smell).
- SpecCheck: the three headings, 2 findings under (a) and 2 under (c), each quoting the spec line; (b) None. Same findings as the stand-in.
- `review.md`: `## Standards`, `## Spec`, the reports verbatim, and the `Summary:` line with each axis's count and worst finding.

The real agent took no loop (every check passed the first time): the stand-in paths test the loops. Where it went another way than the stand-in: only in content (two more Standards findings); the route was the same.

## Validate and check runs

- `validate`: 2 direct runs (`logs/01-validate-chart.txt`: only P1, as step 2 expects; `logs/02-validate.txt`: `valid:` with no warnings), plus the validate inside each of the 3 `check.sh` runs (all ok).
- `check.sh`: 3 runs: scripted 13/15 (two of my `files` texts did not match the stand-in's backticks), scripted 15/15, real 1/1.

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| repository under review | `repo` | `fixtures/repos/<case>`, built by `fixtures/setup.sh` (`setup.mjs`) from `processes/CodeReview/scripted/repos.json`: `issue` (CONTRIBUTING.md, commits referencing #12, tag `v1`), `docspec` (CODING_STANDARDS.md + CONTRIBUTING.md, `docs/specs/export.md` matching branch `feature/export`), `nospec` (no standards, no spec; `notes/greeting-spec.md` found only as an argument), `stubborn` (drives the bound) |
| issue tracker | through `trackerDoc` | `fixtures/tracker/issues/12.md`, written by setup from the same JSON |
| tracker doc ("the workflow in the tracker doc", linked but not given) | `trackerDoc` | `fixtures/docs/tracker.md`, a short fake: issues are files `tracker/issues/<n>.md` |
| `/setup-matt-pocock-skills` | none | named in AskTracker's message only; the user runs it outside the run |

## Ambiguities in the source and what I decided

- **The fixed point** arrives as the start parameter `fixedPoint` (the user's words "review since X"); missing → a form. A blank answer is asked again; a declined form goes to a new end `cancelled` (`status: "withdrawn"`): the source's only failure ends (bad ref, empty diff) mean other conditions.
- **"should fail here"**: a bad ref and an empty diff are two root ends, `badRef` and `emptyDiff`, not a re-ask.
- **The tracker**: "tell the user to run `/setup-matt-pocock-skills`" became a form whose message says so and asks for the tracker doc's path. It is asked after the fixed point is pinned (so a bad ref fails first) and before the spec lookup, its only consumer. A decline goes on without issue lookup (the tracker feeds one of the four lookups). A tracker path that cannot be read is not re-asked: FindSpec just finds no issue.
- **"ask the user where the spec is"**: a given path goes back to FindSpec as lookup item 2 (an argument); a path that holds no spec brings the form back, naming the path. "There isn't one" (choice `none`) and a declined form both skip the Spec axis, told apart by `specAnswer`.
- **"in parallel sub-agents ... fresh context window"**: one child process per axis, spawned together; the Spec child is not spawned without a spec.
- **"Under 400 words"**: a soft rule; prompts only, not checked.
- **Finding format**: to keep "hard vs judgement" checkable and the reports copyable verbatim, the Standards prompt fixes one finding per line tagged `[hard]` / `[judgement]`, and the Spec prompt fixes the three headings (a), (b), (c). The trigger enforces the binding rule "a smell is always a judgement call".
- **Counts and worst finding** for the summary line: counted by the child's Publish step from the finding lines; the worst finding is the agent's judgment (`worstFinding`).
- **A failed axis**: the source says nothing. Common sense: a review with a broken axis is not a finished review; the root ends `childFailed`.
- **Bounds**: agent checks are bounded at three tries (two send-backs), then `checkFailed` (root) or child `failed`.
- **`HEAD` side**: the repository's work tree is checked out at the head to review; `repo` is a path.

## Untested

- Wrong-once paths for FindSpec (specSource outside the list / spec.md empty) and SpecCheck (missing heading); bound (`checkFailed`) paths for PinFixedPoint, FindSpec, FindStandards and SpecCheck: listed per SKILL step 5 (five agent checks; wrong-once written for the three a later step depends on).
- `timedOut` routes of all five agent states.
- Agent `failed` of FindSpec, FindStandards (the repository was readable for PinFixedPoint, which fails first) and of the two child agents (no honest input makes them fail on a readable repository).
- `commitList` and `diffCommand` content: only the repository shows them; the trigger checks their format only (read correct in the real run).
- Whether the real Standards agent ever tags a smell `[hard]` (a rule no honest input breaks: the stand-in takes that loop on `spec-path-repeat`/`spec-none`/`spec-blank`/`spec-declined`/`spec-argument` and `standards-bound`).

## Context listed, not run

- The issue tracker skill setup (`/setup-matt-pocock-skills`) and the real tracker doc it writes: faked.
- "## Why two axes": rationale only (MAPPING.md row 35, out of scope).
