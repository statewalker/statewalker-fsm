# Evaluation: C3 / s4-code-review-skill (alternative C, roles HFSM)

Scores: C1 3, C2 3, C3 3, C4 3, C5 2, C6 3, C7 3, C8 2. **Total 22/24. C9: pass.**

All reruns were done on copies (`…/scratchpad/eval/C3/s4-code-review-skill/{a,b,c}`), using a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

## C1 Valid and built: 3

- `check.sh a`: `validate: ok; build: ok`. `logs/check/validate.txt` holds only `valid: AxisReview, CodeReview`.
- `cli validate a/processes --strict` gives `valid: AxisReview, CodeReview` with no warnings. Build produced both bundles (`build.txt`).
- The layers: `routes: ok (AxisReview 10 pairs, 2 covering routes; CodeReview 33 pairs, 13 covering routes)`, `cases: ok (16 table leaves, 925 cases, 19 from cases.json)`.

## C2 Every path runs: 3

The rerun on copy a and on copy b each gave 8/8 PASS:

```
PASS smoke-CodeReview-badRef-2 (badRef)      PASS smoke-CodeReview-badRef (badRef)
PASS smoke-CodeReview-cancelled (cancelled)  PASS smoke-CodeReview-emptyDiff (emptyDiff)
PASS smoke-CodeReview-reported{,-2,-3,-4} (reported)
```

Each item of expectations.md:

| expectation | covered by |
| --- | --- |
| report written | `reported` (spec found from issue #42: both axes), `-3` (place given and read) |
| failed early on a bad fixed point | `badRef` (asked, answered `nope`), `badRef-2` (given) |
| empty diff stops early | `emptyDiff` |
| no spec → Spec review skipped | `reported-2` (`AskSpec:noSpec`) and `-4` (declined, q5). My rerun has 2 instances (root plus one child) against 3 on `reported` |
| asking for a missing spec loops until given or declined | given (`-3`), declined (`-4`) and none (`-2`) are run. The loop back after an unreadable place (`ReadSpec:specUnreadable → AskSpec`) is run by no path. It is covered by the layers: `logs/check/static.txt` has the covering route `…AskSpec:placeGiven → ReadSpec:revise → ReadSpec:specUnreadable → AskSpec:noSpec → …` and the rule cases `ReadSpec:specUnreadable` and `AskSpec:reask` |

Gaps that do not lower the score:

- The source's end `setupNeeded` (no tracker) is not in expectations.md. Its generated path fails (`FAIL smoke-CodeReview-setupNeeded (expected setupNeeded, got reported)`, session `logs/check/smoke.txt`) and was moved to `logs/check/unreproduced/`. That path starts with `"trackerDoc": "$FIXTURES/tracker/issue-tracker.md"`, the very value its route needs to be absent.
- 14 of the 33 CodeReview pairs are taken by no path's trace (`unproved` line), among them every `revise` loop, `ReviewAxes:failed` and `ReadSpec:specUnreadable`.

The path checks themselves:

- Each path pins its route: positive pairs, `!State` for states not on it, and visits. No path printed an `AMBIGUOUS` line.
- The only `files` check is `"review.md": ""`, which only says the file exists. It passes on every `reported` path, so it tells nothing.
- No path has a `children` check, so the no-spec branch (one child) is not pinned.
- `paths-needed` lists 10 crossings that no path checks, among them `diffCommand`, `commits`, `standardsSources` and the spawn parameter `axis`.
- `emptyDiff` and `badRef-2` reach their ends through stand-in rows keyed on the path's name (`{"path":{"contains":"emptyDiff"}}` in `processes/CodeReview/scripted/standins.json`) while starting with `fixedPoint: main`. The run's `notice` reads "The diff between the fixed point \"main\" and HEAD is empty", which is false for the fixture.

## C3 Fidelity: 3

I checked `MAPPING.md` against `source.md` and then the chart against `MAPPING.md`.

- Every step is in the chart: pin the fixed point (ask when absent; `git rev-parse` and a non-empty diff before anything else), the spec in the source's order (issues via the tracker doc, the passed path `specPath`, a matching file, then ask), standards (`CODING_STANDARDS.md`/`CONTRIBUTING.md` checked through `namedFiles`), two parallel sub-agents with fresh contexts, and aggregation under `## Standards` and `## Spec` with the one-line summary and the worst issue within each axis.
- The tracker precondition is `CheckTracker`. The "skip and report" against "skip and note" conflict is settled and documented.
- Out of scope, each with a reason: "in the foreground", "Why two axes", and the trigger front matter.
- Not counted as inventions: the format send-back loops (bounded at 3) are engine checks. `AskFixedPoint` re-asks on an answer of only spaces. The q4 one-axis report comes from the expert.
- Nothing invented or missing costs a point.

## C4 Right primitives: 3

- **People** are asks (`AskFixedPoint`, `AskSpec`).
- **Decisions** are tables (`CheckTracker`, `CheckFixedPoint`, `PickAxis`, the joins).
- **Parallel work** is spawned: `ReviewAxes` spawns `AxisReview` with `forEach: vars.spec == '' ? ['standards'] : ['standards','spec']`, so the no-spec skip is a branch. The smell baseline is in `AxisReview/prompts/ReviewStandards.md`, word for word.
- **Git** is read by agents with `Bash`/`Read`. `repo` is a required start input used by prompts and stand-ins, and the fixture `fixtures/setup.sh` builds the repository. The reviewers have `Write` for `report.md`.
- **Child results reach the parent**: `Publish` writes `reviews/<axis>.md` to the shared data, and `ReviewAxes` reads it.

The hierarchy:

- `Preconditions`, `SpecSource` and `Aggregate` are real phases. Each has a description, an outcome and declared outputs, and the outputs flow up: diffCommand/commits, spec/unfetchedIssues, review.md.
- One exception: `notice` is declared at the root and in `Preconditions`, but `logs/scopes.txt:22` keeps it local to `CodeReview › Preconditions` (see C5).

Agent tiers and efforts:

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `PinFixedPoint` | small | low | ok (git checks with clear rules) |
| `ReadSpec` | small | low | ok (read a place) |
| `FindSpec` | normal | medium (from the root) | ok (ordered search with judgement) |
| `FindStandards` | normal | medium (from the root) | ok, could be small |
| `PickWorst` | normal | medium (from the root) | ok (judging) |
| `ReviewStandards` | normal | medium (from the AxisReview root) | ok (judging against rules) |
| `ReviewSpec` | normal | medium (from the AxisReview root) | ok (judging against rules) |

No agent state uses a vendor's `agent.model`.

Each agent call gets its context from its ancestors. The "Where this state sits" section of `instances/root.1/jobs/agent.ReviewStandards.1.json` (the C9 run and the scripted run alike):

> - Part of the process CodeReview — Review the changes since a fixed point along two separate axes, Standards and Spec, and report them side by side. Expected outcome: When a review was made, review.md holds the axes under ## Standards and ## Spec, unmerged, …
> - Started by its state CodeReview › ReviewAxes — Start the reviewers together, each with a fresh context: one for the Standards axis, one for the Spec axis when there is a spec; wait for all of them. …
> - Process AxisReview — Review the diff along one axis, in a context of its own, and hand the report back. …

The inputs follow it: `repo`, `diffCommand = "git diff main...HEAD"`, `commits` and `standardsSources = ["CODING_STANDARDS.md","CONTRIBUTING.md"]`.

## C5 Goals and events: 2

- Descriptions are imperatives and outcomes are checkable. Event descriptions mostly name one fact.
- `ReviewAxes:failed` reads "The work failed."; its `when` is "no child reported", so the description is vague.
- The root's outcome ("notice tells the User why") is not produced up: `logs/scopes.txt:43` has `CodeReview › Preconditions: … writes up commits, diffCommand`, not `notice`. The Reviewer flagged this (`logs/engine-files/model/review.json`, 2nd finding), and it was left open in RESULT.md. My emptyDiff run does show `variables.notice` in the root instance snapshot, so the gap is in the declared scopes rather than in the observed data. Still, a declared output of the root that its child does not write up is a goal fault.

## C6 Code: 3

- There is no trigger or handler code: every leaf is a CEL events table, and the `scripted/index.ts` files only export stand-ins.
- The spawn key is fixed (`item`) and nothing increments.
- Loops with no person in them (format send-backs) are bounded at 3 calls. The unreadable-spec loop has a person in it (q3: unbounded by the expert's answer).
- The cases layer is clean: 925 cases with no gaps and no impure rules.

## C7 Reproducible: 3

I ran copies a and b one after the other. Every path ended the same way, with the same instance count (badRef/cancelled/emptyDiff 1; reported, reported-3 3; reported-2, -4 2) and the same data files (`instances/*/data/*.md`, compared with home paths normalised): same for all 8.

## C8 Effort: 2

From `logs/metrics.json` and `logs/calls.jsonl`:

- Machine time is 1009 s (wall 1036 s less 27 s of the expert's wait), for $4.68.
- There were 10 calls, 3 of them rework: Review → Design → Check → Review, one send-back.
- The Designer ran `check-c.sh` six times, each with a `validate --strict` (RESULT.md: "four on the first visit, two after the send-back"). That is 6 validate attempts, so the score is 2.
- No dead end, and no `FRICTION:` lines exist (there is no LOG.md).

## C9 Real agent: pass

`CHECK_LIMIT=900 check.sh c claude smoke-CodeReview-reported` gave `PASS smoke-CodeReview-reported (reported)`. These agents ran with claude: PinFixedPoint, FindSpec, FindStandards, ReviewStandards, ReviewSpec, PickWorst (ReadSpec is not on this path).

The agents' files match the outcomes:

- `tried` is `[#99 notFetched, #42 found]` and `unfetchedIssues` is `["#99"]`. `namedFiles` and `standardsSources` are both `CODING_STANDARDS.md, CONTRIBUTING.md`, and `resolvedSha` is a 40-character sha.
- `review.md` has `## Standards`: 3 [hard] findings citing CODING_STANDARDS.md rules, plus `[judgement] possible Mysterious Name` with its quote.
- It has `## Spec`: (a)/(b)/(c) findings, each quoting a spec line.
- It names "#99" as not fetched and ends with a per-axis summary that picks no winner across axes.

## Expert answers honoured

| answer | honoured |
| --- | --- |
| q1 stop on no tracker | yes: `CheckTracker:setupNeeded` sets notice and ends |
| q2 end on bad ref / empty diff | yes |
| q3 re-ask, unbounded, never taken as no spec | yes: `specUnreadable → AskSpec` |
| q4 (overrode the recommendation) report one axis, fail only if neither | yes: `NoReport`/`notDone`, `ReviewAxes` reviewed vs failed |
| q5 dismissed means no spec | yes: `AskSpec:declined` empties spec |
| q6 go on, name the issue | yes: `tried`, `unfetchedIssues`, and the line in review.md |

No answer was overridden.

## Findings

1. **skill (alt C, high)**: the generated `setupNeeded` path can never pass. In `alternatives/C-roles/tools/static.mjs` (~l.311), a wanted value is dropped when the hand parameter holds `$FIXTURES`, so the route's "no tracker" case starts with a tracker. The check then files the path as advisory "unreproduced". The generated `files` checks are vacuous (`review.md: ""`), and no `children` check is emitted.
   - Fix: let the rule case's value (including absent) override `$FIXTURES` hand params, emit `children` and content checks, and make a failing generated path a hard finding.
2. **skill (alt C, medium)**: the badRef-2 and emptyDiff ends are forced by stand-in rows keyed on the path's name, so the fixture and the stand-in disagree.
   - Fix: static.mjs takes start params from the rule case or stand-in row that drives the route. Design.md/check-c.sh forbid or flag `path`-keyed rows when an input-keyed row exists.
3. **skill (alt C, medium)**: a declared root output (`notice`) that no child writes up was accepted as minor.
   - Fix: a hard finding in `tools/check-c.sh` (from `cli scopes`), and `prompts/Review.md` must not grade it minor.
4. **engine (low)**: loops are only proved by the layers (14/33 pairs untraced).
   - Fix: generate one path per send-back and unreadable-spec loop.
5. **scenario (low)**: add the `setupNeeded` end to `scenarios/s4-code-review-skill/expectations.md`.

## Top three changes to alternative C

1. `alternatives/C-roles/tools/static.mjs`: derive each smoke path's start parameters from the rule cases on its route, overriding `_params` (this fixes setupNeeded and the path-keyed stand-ins). Emit `children` (count and ends per spawn) and a content `files` check per end.
2. `alternatives/C-roles/tools/check-c.sh`: make "a generated path fails" and "a declared composite or root output not written up (cli scopes)" hard findings that send work back to Design, rather than advisory items for the Reviewer.
3. `alternatives/C-roles/processes/Roles/prompts/Design.md` (with Review.md): require stand-in rows keyed on inputs rather than on `path`, and one row per send-back loop (by `attempt`) so that `revise` and `specUnreadable` loops run on a path rather than only in the layers.
