# RESULT — code-review skill as `CodeReview` (+ `StandardsReview`, `SpecReview`)

## Library

- `processes/CodeReview`: CheckTracker → (AskTracker) → CheckFixedPoint → (AskFixedPoint) → **Pin** (agent) →
  **FindSpec** (agent) ⇄ AskSpec → **FindStandards** (agent, self-check loop) → Review (spawns both children at
  once, joins) → Aggregate (`review.md`).
- `processes/StandardsReview`: **CheckStandards** (agent; prompt carries the smell baseline in full; under-400-words
  check) → PublishStandards (`shared/reports/standards.{md,json}`).
- `processes/SpecReview`: **CheckSpec** (agent; under-400-words check) → PublishSpec (`shared/reports/spec.{md,json}`).

## Scripted run (`logs/check/summary.txt`)

```
PASS       ask-fixed-point (reported)
PASS       ask-spec-none (reported)
PASS       ask-spec-path (reported)
PASS       ask-spec-same-twice (reported)
PASS       ask-spec-unusable (reported)
PASS       ask-tracker (reported)
PASS       bad-ref (badRef)
PASS       empty-diff (emptyDiff)
PASS       file-spec (reported)
PASS       fixed-point-declined (cancelled)
PASS       issue-spec (reported)
PASS       path-spec (reported)
PASS       repo-missing (failed)
PASS       tracker-declined (notConfigured)
```

## Real agent (`logs/check/summary-claude.txt`)

```
PASS       real-issue-spec (reported)
```

Path `paths/real-issue-spec.json` (fixed point `base`, tracker given), the real Claude CLI on all five agent states
(Pin, FindSpec, FindStandards, CheckStandards, CheckSpec). Ended `reported` in about a minute. Route:
CheckTracker -given-> CheckFixedPoint -given-> Pin -resolved-> FindSpec -found-> FindStandards -listed-> Review
-reviewed-> Aggregate -reported->.

What the files showed, against MAPPING.md's outcomes:
- Pin: `baseSha` the real SHA (b6ef07f…), `diffCommand` exactly `git diff base...HEAD`, `commits` the three
  `git log --oneline` lines. Matches.
- FindSpec: `specSource: "issue"`, `specRef: "#12"`, `spec.md` the issue text fetched through TRACKER.md's workflow. Matches order 1.
- FindStandards: `CONTRIBUTING.md`, `docs/style-guide.md`; `conventionFiles: CONTRIBUTING.md`; `.eslintrc.json`
  left out (tooling). Matches.
- CheckStandards: 300 words, 7 hard violations citing the file and rule, 1 judgement call ("Possible Mysterious
  Name"), hard and judgement kept apart; worst = the plain-string throw. Found more than the stand-in (missing JSDoc,
  abbreviated names), as a real reviewer should.
- CheckSpec: 300 words, findings under missing/partial, implemented-but-wrong, scope creep, each quoting the spec
  line; flagged the CSV export and dark mode commits as scope creep against #12 (correct: base...HEAD holds all three).
- review.md: `## Standards` then `## Spec`, each report unmerged, and the summary line
  "Summary: Standards: 8 findings, worst: …; Spec: 7 findings, worst: …".

Where the real agent went another way than the stand-in: no loop taken. FindStandards listed CONTRIBUTING.md the
first time and both reports were under 400 words, so the `incomplete` and `tooLong` loops are tested only by the
stand-ins (file-spec, path-spec). The `worst` sentences are long (the prompt asks for one sentence, not a short one).

## Attempts

- validate: 2 runs (`logs/01-validate.txt` P1 only after step 2, `logs/02-validate.txt` valid) plus one inside each `check.sh`.
- check.sh: 2 scripted runs (`logs/03-check.txt` 13/14, `logs/04-check.txt` 14/14), 1 real-agent run(s).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| git repository under review | `repo` | `fixtures/repo`, built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repo.json`: `main` with tags `base` (initial import, CONTRIBUTING.md, docs/style-guide.md, docs/specs/csv-export.md, notes/dark-mode.md, .eslintrc.json), `v1` "Add login rate limit (Closes #12)", `v2` "Add CSV export", `v3` = HEAD "Add dark mode toggle" |
| issue tracker + "the workflow in the tracker doc" | `tracker` (path of the doc) | `fixtures/tracker/TRACKER.md` (issues are `issues/N.md`) + `issues/12.md`, same JSON |
| `/setup-matt-pocock-skills` | none | named in AskTracker's form message only |

The fixed point picks the case: `base` → spec from issue #12; `v1` → spec file `docs/specs/csv-export.md`; `v2` →
no spec found (the path `notes/dark-mode.md` given as `specPath` or through AskSpec); `v3` → empty diff; `nope` → bad ref.

## Paths

| Path | End | Shows |
| --- | --- | --- |
| issue-spec | reported | search order 1 (issue via tracker); both children; review.md both axes + summary |
| file-spec | reported | search order 3 (docs/specs file); FindStandards misses CONTRIBUTING.md once → `incomplete` → listed |
| path-spec | reported | search order 2 (`specPath`); CheckStandards report over 400 words once → `tooLong` → reviewed |
| ask-spec-path | reported | nothing found → AskSpec gives a path → FindSpec again finds it (loop 1) |
| ask-spec-none | reported | "there isn't one" → no SpecReview, "no spec available" |
| ask-spec-unusable | reported | path chosen without a path → asked again (loop 2) |
| ask-spec-same-twice | reported | the same bad path twice (person-driven loop, same answer), then the form declined → Spec skipped |
| ask-fixed-point | reported | no fixed point → asked |
| fixed-point-declined | cancelled | decline of AskFixedPoint |
| bad-ref | badRef | fails at Pin, no sub-agent |
| empty-diff | emptyDiff | fails at Pin, no sub-agent |
| ask-tracker | reported | no tracker → form with the /setup-matt-pocock-skills notice → given |
| tracker-declined | notConfigured | decline of AskTracker |
| repo-missing | failed | an agent cannot work (`repo` absent): Pin's stand-in throws |

Not tested by a path (listed as the skill asks):
- `timedOut` of Pin, FindSpec, FindStandards, CheckStandards, CheckSpec (30-minute leaf timeouts).
- `childFailed` at Review: a child fails only when its report stays over 400 words (or without counts) three
  times; no honest input makes a reviewer do that three times. The bounded loop itself is tested once (path-spec).
- `failed` from FindStandards (three incomplete lists) and from FindSpec / Pin on an out-of-range value: the same
  `failed` end as repo-missing.
- A child ending `timedOut` is a completed child without a report: Aggregate writes "The … sub-agent returned no
  report." under its heading (untested).

## Ambiguities in the source and what I decided

1. **Tracker missing.** "The issue tracker should have been provided to you. If not, tell the user to run
   `/setup-matt-pocock-skills`." Read as patterns.md's "a notice a later step needs": parameter `tracker`, a data
   decision, a form whose message is the notice, decline → end `notConfigured`.
2. **Declined fixed-point form.** The source names no end for it; the only failing ends (bad ref, empty diff) do
   not fit, so a new `cancelled` end.
3. **Declined spec form.** Treated like "there isn't one" (Spec skipped, "no spec available"), told apart by
   `specAnswer: "declined"`.
4. **Bad ref / empty diff "should fail here".** Two ends of their own (`badRef`, `emptyDiff`), not a re-ask.
5. **A user path that holds no spec.** Not in the source; FindSpec reports `none` and AskSpec asks again, showing
   "No spec was found at <path>." (unbounded: a person drives it).
6. **"matching the branch name or feature".** Left to the agent's judgment (prompt); the stand-in matches a spec
   file's name against the commit messages.
7. **"CODING_STANDARDS.md or CONTRIBUTING.md … must be on the list".** Made checkable: the agent also reports
   which of the two exist (`conventionFiles`); the trigger checks each is listed (3 tries, then `failed`).
8. **"Under 400 words".** Checked by the child triggers (fewer than 400 words), sent back up to 3 tries.
9. **"Start every sub-agent with a fresh context window" / "in parallel".** One child process per axis, both
   spawned by one handler; each child's agent runs in its own empty folder.
10. **The one-line summary** needs each axis's findings count and worst finding: each review agent returns
    `findings` and `worst`, published next to its report; Aggregate writes
    `Summary: Standards: N findings, worst: …; Spec: M findings, worst: ….` (or "Spec: skipped (no spec available)").
11. **"## Why two axes"**: rationale only, out of scope (it is why Aggregate never merges).
12. **The `/setup-matt-pocock-skills` skill** is the user's to run, outside the run.
