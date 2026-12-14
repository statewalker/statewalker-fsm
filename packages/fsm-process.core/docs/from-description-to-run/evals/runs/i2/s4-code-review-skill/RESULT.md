# RESULT — s4-code-review-skill

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children spawned in parallel by `CodeReview/Review`).

## check.sh output (final, run 2)

```
validate: ok; build: ok
PASS       bad-ref (badRef)
PASS       cancelled-fixed-point (cancelled)
PASS       cancelled-spec (cancelled)
PASS       child-failed-spec-unreadable (childFailed)
PASS       empty-diff (emptyDiff)
PASS       failed-not-a-repo (failed)
PASS       reported-asked-fixed-point-spec-arg (reported)
PASS       reported-issue-spec (reported)
PASS       reported-no-spec (reported)
PASS       reported-spec-from-user (reported)
PASS       reported-spec-path-blank (reported)
PASS       setup-needed (setupNeeded)
```

Every end of MAPPING.md is reached: `reported` (spec from an issue reference, from the spec-path argument, from the user, none, blank path), `setupNeeded`, `badRef`, `emptyDiff`, `cancelled` (at both forms), `failed` (Verify agent), `childFailed` (Spec sub-agent fails). `reviewFailed` (the join's own failure branch) is routed but not reachable in practice: the engine's `childFailed` ends the parent first. No loops in the source, so no loop-repeat path.

## Attempts

- `validate`: 2 standalone runs (1: P1 only, as step 2 expects; 2: `valid:`), plus the one inside each check.sh run (2, both ok).
- `check.sh`: 2 runs. Run 1: 10 PASS, 2 FAIL — `cancelled-spec` (rule 1: AskSpec's decline did not change the required `specAnswer`; fixed in the trigger) and the review-failure path (ended on `childFailed`, not `reviewFailed`; expectation corrected). Run 2: 12/12 PASS.
- Scripted stand-ins only; the real agent (`check.sh <work> claude`) was not run.

## Ambiguities in the source and what I decided

1. **Missing issue tracker.** "If not, tell the user to run `/setup-matt-pocock-skills`" does not say whether to go on. Decided: stop, end `setupNeeded`, `notice` holds the message. (The tracker is a parameter `tracker`: the path of the tracker doc.)
2. **"Ask for it" (fixed point).** A questions form; declining it ends `cancelled` (the source has no cancel; a person can always decline).
3. **"Fail here" on bad ref / empty diff.** Two distinct ends (`badRef`, `emptyDiff`), no retry: the source says fail, not re-ask.
4. **Spec search order.** One agent state does items 1–3 in the given order; item 4 (ask the user) is a form, reached also when the search agent fails (a failed search = nothing found).
5. **User answers "path" but gives none.** Treated as "there isn't one" (`noSpec`), since no place is named.
6. **"Skip the Spec sub-agent" vs "the Spec sub-agent will skip and report 'no spec available'".** The source says both. Decided: not spawned; the report's `## Spec` says "No spec available: the Spec sub-agent was skipped" and the summary says "Spec: skipped (no spec available)".
7. **A spec named but unreadable.** Not in the source. Decided: the Spec sub-agent fails (it must not review without a spec), so the review ends `childFailed`, rather than silently skipping the axis.
8. **"Present the reports … verbatim"; "total findings per axis, and the worst issue".** Each sub-agent returns its report file plus `findingCount` and `worst`; the code state `Aggregate` puts them side by side and builds the summary line without reranking across axes.
9. **"Start every sub-agent with a fresh context window" / "in the foreground".** Each sub-agent is a child process whose agent works in its own empty folder; both are spawned in the same handler call, and the parent waits (join on `job:*`).
10. **The smell baseline "pasted in full".** It lives in `StandardsReview/prompts/StandardsCheck.md`, verbatim.
11. **Outside resources.** The repository is the parameter `repo`; agent states use `Bash`/`Read` on it. The issue tracker is reached only by agent states, through the tracker doc. The final report is the root's `report.md` + `summary`.
