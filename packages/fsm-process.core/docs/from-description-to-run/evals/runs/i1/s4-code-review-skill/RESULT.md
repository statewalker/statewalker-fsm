# RESULT — CodeReview from the `code-review` skill

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (spawned in parallel by `RunReviews`). Agent states play their scripted stand-ins (`--agent scripted`, the default).

`FSM="node packages/fsm-process.core/scripts/cli.mjs"`, run from the work folder; each command is `(sleep 30; echo quit) | timeout 60 $FSM run CodeReview --library processes --answers paths/<path>.json --home .home/<path>`.

| Path | What it plays | Expected end | Actual end | Log |
| --- | --- | --- | --- | --- |
| with-spec | fixed point `main`, tracker given, spec from issue #42 in the commits | `reported` (both axes) | `ended (reported)`; root.1 StandardsReview and root.2 SpecReview completed | logs/15, logs/06 |
| ask-point-no-spec | no fixed point → asked (`v1.0`); no tracker; spec not found; user says there is none | `reported` (Spec skipped, "no spec available") | `ended (reported)`; only StandardsReview spawned; report has the tracker notice | logs/12, logs/18 |
| spec-loop | spec not found → user gives `.scratch/retry-spec.md` → FindSpec again → found | `reported` (loop taken once) | `ended (reported)`; FindSpec and CheckSpec visited twice | logs/13, logs/17 |
| bad-ref | fixed point `nope-ref` | `badRef` | `ended (badRef)` | logs/14 |
| empty-diff | fixed point `HEAD` | `emptyDiff` | `ended (emptyDiff)` | logs/16 |

Attempts: 4 validate (2 on the chart alone, expected P1 only after one P5 fix), 11 runs (5 failed before two fixes: handler file paths, and outputs not written on every branch; 1 superseded rerun). Details in LOG.md.

## Where the source was ambiguous, and what I decided

- **No fixed point given.** "If they didn't specify one, ask for it": a start form `Intake` takes the request; an empty fixed point goes to a second form `AskFixedPoint`.
- **The git commands** are modelled as agent work (`CaptureDiff`, tool Bash), since process code cannot run commands; the stop decision ("A bad ref or empty diff should fail here") is a code leaf with two ends, `badRef` and `emptyDiff`.
- **Missing issue tracker.** The source says to tell the user, not to stop: recorded as a notice in the final report, and issue references are not fetched.
- **"Ask the user where the spec is."** A form with a location or "there is no spec"; a location loops back to `FindSpec` (search again), "none" skips the Spec review. The loop's exit is the user's choice.
- **Spec missing.** Only `StandardsReview` is spawned; `Assemble` writes "No spec available: the Spec review was skipped." under `## Spec` ("note this in the final report").
- **The smell baseline** is not a stage: it is pasted in full in `StandardsReview/prompts/ReviewStandards.md` ("the sub-agent has no other access to it").
- **"Start every sub-agent with a fresh context window"** is met by running each axis as its own child process with only its parameters.
- **Aggregation** is split: `Assemble` (code) puts the reports under their headings verbatim, so nothing can be merged or reranked; `Summarize` (agent) writes the one-line summary per axis.
- **A failed sub-agent** is not covered by the source: no `childFailed` route, so the root fails with the child.
- **Limit:** children return reports through shared data at fixed paths (`reviews/standards.md`, `reviews/spec.md`), shared across runs in one home: concurrent reviews in one home would overwrite each other.
