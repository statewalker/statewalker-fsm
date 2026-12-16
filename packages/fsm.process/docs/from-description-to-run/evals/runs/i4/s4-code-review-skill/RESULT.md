# RESULT — code-review skill as an FSM process library

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (children, spawned
together by `Reviews`). Mapping, ends, loops and goals: `MAPPING.md`.

```
CodeReview: Pin{RouteFixedPoint → [AskFixedPoint] → Resolve} → FindSpec{SearchSpec → [AskSpec ⇄ LoadSpec]}
            → FindStandards → Reviews (spawns StandardsReview + SpecReview, joins on job:*) → Aggregate (report.md)
StandardsReview: CheckStandards (agent) → PublishStandards (shared reviews/standards.{md,json})
SpecReview:      CheckSpec (agent)      → PublishSpec      (shared reviews/spec.{md,json})
```

## check.sh output (`logs/check/summary.txt`, scripted stand-ins)

```
PASS       ask-fixed-point (reported)
PASS       bad-ref (badRef)
PASS       decline-fixed-point (cancelled)
PASS       decline-spec (cancelled)
PASS       empty-diff (emptyDiff)
PASS       no-spec-no-tracker (reported)
PASS       repo-missing (failed)
PASS       spec-from-argument (reported)
PASS       spec-from-docs (reported)
PASS       spec-from-issue (reported)
PASS       spec-path-given (reported)
PASS       spec-path-retry (reported)
PASS       spec-path-same-twice (reported)
PASS       spec-unreadable-child (childFailed)
```

No AMBIGUOUS line. 14 paths: 6 `reported` (spec from an issue, from `docs/`, from the argument, from the
person's answer, after one unreadable answer, none + no tracker), 2 `cancelled` (one decline per form),
`badRef`, `emptyDiff`, `failed` (repository missing), `childFailed` (spec with no readable text), and the loop
repeated with unchanged data (`spec-path-same-twice`: the same bad path twice, then "none").

## Real agent (step 5b)

`check.sh . claude spec-path-retry` → **PASS (reported)** in about one minute (`logs/07-run-claude.txt`, full log
`logs/08-run-claude-detail.txt`, files the agents wrote in `logs/real-agent/`). The route was the same as the
stand-in's: `Resolve:pinned → SearchSpec:notFound → AskSpec → LoadSpec:unreadable → AskSpec → LoadSpec:specFound →
FindStandards → Reviews (2 children) → Aggregate`.

What the files show, against the outcomes:
- `spec.md`: the text of `design/plan.md`, unchanged (LoadSpec outcome met); SearchSpec did not take
  `design/plan.md` as a spec on its own (it is not under docs/, specs/, .scratch/), as the source's order says.
- `standards.md`: `No findings.` The repo has no standards file; the change renames `fmt` to `formatDate`,
  which removes a Mysterious Name rather than adding one, so an empty Standards axis is right.
- `spec-review.md`: one `(a)` finding, quoting the spec line: the `legacy` helper is not removed. Correct.
- `report.md`: `## Standards` and `## Spec` side by side, verbatim, summary line with per-axis counts.

Where the real agent went another way: the **content** of the Spec finding. The stand-in checks that the
backticked names of each spec bullet appear in the changed files, so it reports "Rename `fmt` to
`formatDate`" as missing (`fmt` is gone) and misses the unremoved `legacy`; the real agent got it right. The
count (1) and the route are the same, so the paths do not depend on it. Left as is: the stand-in only has to
take the same route from the same inputs.

## Runs it took

- `validate`: 4 explicit runs (`logs/01,02,03,05-validate.txt`): P1 only → 2× P6 → valid → valid (plus the one
  inside each check.sh run).
- `check.sh`: 4 runs: 3 scripted on all paths (`logs/04-check.txt` 13/14, `logs/06-check.txt` 14/14,
  `logs/09-check.txt` 14/14) and 1 with the real agent (`logs/07-run-claude.txt` 1/1).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| The git repository under review | `repo` | `fixtures/setup.sh` → `fixtures/build.mjs` builds four git repos (`app`, `docs-spec`, `no-spec`, `image-spec`: `main` + a feature branch) from `processes/CodeReview/scripted/repos.json`; `repos/gone` (absent) for the failure path |
| The issue tracker ("the tracker doc") | `tracker` | `fixtures/tracker/README.md` (how to fetch issue #N) + `issues/12.md`, `issues/13.md`, from the same JSON |
| The fixed point | `fixedPoint` | `main` (ok), `HEAD` (empty diff), `release-9` (bad ref) |
| "A path the user passed as an argument" | `specPath` | `design/plan.md` in `no-spec` |

The stand-ins read the same JSON (one copy per process, see below), so the fakes and the stand-ins cannot drift:
`setup.sh` fails when the copies differ.

## Where the source was ambiguous, and what I decided

1. **"A bad ref or empty diff should fail here"**: two ends of their own (`badRef`, `emptyDiff`), not a loop back
   to the fixed-point question; the source says fail, not ask again.
2. **"tell the user to run `/setup-matt-pocock-skills`"**: the source does not say whether the review stops. It
   goes on (issue references are only the first of four spec sources), and the notice is the first line of
   `report.md` (patterns.md: a notice as an output file). Path `no-spec-no-tracker` checks it.
3. **"ask the user where the spec is"**: the person's answer is a path or "there isn't one". A path is read by
   `LoadSpec`; a path that does not exist is asked again with the reason (an "asked until given" loop, unbounded
   because a person drives it). Declining either form ends `cancelled` (the source says nothing about declines).
4. **"Under 400 words"**: kept in each review's outcome and prompt, not checked by a trigger. The source says
   nothing about what happens to a longer report, and a check loop would need its own bound and end.
5. **"Issue both sub-agent calls together, in the foreground"**: one leaf spawns both children at once; "fresh
   context" is a child process per axis with its own agent state. "Foreground" has no meaning in the chart.
6. **The one-line summary's "worst issue within each axis"**: each review agent names its own worst finding
   (`worst`) and count; `Aggregate` is code and only places them, so nothing is merged or reranked across axes.
7. **A sub-agent that fails**: the source is silent. A failed review fails its child, and the root ends
   `childFailed` (no partial report). The honest input for it is a spec with no readable text (issue #13 is
   only an image); the Spec prompt tells the real agent to fail there.
8. **The smell baseline** is pasted in full in `StandardsReview/prompts/CheckStandards.md` ("the sub-agent has no
   other access to it"); it is not a state.
9. **"Why two axes"**: explanation only, out of scope.
