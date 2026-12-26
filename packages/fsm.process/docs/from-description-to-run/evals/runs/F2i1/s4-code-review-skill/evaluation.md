# Evaluation: F2i1 / s4-code-review-skill

Evaluator with a fresh context. Every run below was repeated on copies with a frozen copy of the shared scripts: `E=/tmp/claude-0/s/243640987280/scratchpad/eval/F2i1/eval/s4-code-review-skill` (`$E/scripts`, copies `$E/a`, `$E/b`, and `$E/c` for `--static --paths`). Each copy had its `.home` and `logs/check` removed first. The runs used `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs` and `CHECK_JOBS=1`.

## Reruns

- `check.sh $E/a`: `validate: ok; build: ok`, `routes: ok`, `cases: ok (14 table leaves, 3173 cases, 8 from cases.json)`. The default run did not stop at LAYERS FAILED, so `CHECK_LAYERS=0` was not needed. All 7 scripted paths PASS: `gen-emptyDiff (emptyDiff)`, `gen-reported (reported)`, `gen-unresolved (unresolved)`, `issue-spec (reported)`, `no-fixed-point (noFixedPoint)`, `no-spec-after-wrong-path (reported)`, `spec-review-failed (reported)`. The run printed no AMBIGUOUS line, and `node trace.mjs ambiguous $E/a/logs/check` printed nothing.
- `check.sh $E/b`: the same 7 PASS.
- `check.sh --static --paths $E/c`: `static: ok, 0 warning(s) (2 processes, 18/18 states reached, 9 ends witnessed; 14 table leaves, 3173 cases; 18 reads checked)`, `paths: 3 generated for CodeReview (3 pass, 0 fail), 12 not generated; ends 3/4, decision branches 6/13`. The regenerated `paths/` and `scripted/standins.json` are identical to the session's (`diff -r` is empty).
- `contract.mjs diff $E/a`: `STUBS   none`, `contracts: unchanged`.
- `check.sh --mapping $E/a`: `MAPPING.md: ok`.
- `check.sh $E/a claude real-review` (C9): `PASS real-review (reported)` in 43 s, with five agent calls (`Pin`, `FindSpec`, `Standards`, `ReviewStandards`, `ReviewSpec`). The models were claude-haiku-5-5 for the `small` states and claude-sonnet-5-6 for the `normal` ones.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt`: `valid: AxisReview, CodeReview` with no warning. Build ok. Static: `0 warning(s)`. |
| C2 | 3 | Every expected end and loop is run by a path that passes on a fresh home (table below). |
| C3 | 3 | Every stage, decision, person and parallel group of the source is in `MAPPING.md` and the chart. The additions are owner-approved (`questions-1.json` 1–4) or the library's bounds. |
| C4 | 2 | The primitives are right and the tiers fit. Minor gaps: the `Review` composite declares no `outputs`; the stand-ins never read `repo`, and `gen-unresolved` and `gen-emptyDiff` reach their ends only because the stand-ins are gated on the path's name; the Standards child's prompt names the parent's `spec.md`. |
| C5 | 3 | The descriptions are imperatives, the outcomes checkable, each event names one fact, and the composites' outcomes are produced by their children (`MAPPING.md` Goals). |
| C6 | 3 | Tables only. The spawn key is fixed (`item.axis`). The agent loops are bounded (`rounds.max 3`, `onExhausted: checkFailed`); the person loops are unbounded, which is allowed. `scripted/index.ts` imports only the fixed `lib/standins.ts`. |
| C7 | 3 | Copies a and b: the same ends, the same child counts (2, 2, 1, 2 on the `reported` paths; 0 elsewhere), and the same final files and vars (per-path hash of trace `files`/`vars`/`steps`: all `same`). |
| C8 | 3 | No direct `cli validate` run (`LOG.md` Totals: "0 alone"). About 14 min of wall time (`logs/metrics.json` wallSec 850), $5.33, 0 sub-agents. The one restart was the predictable kind FRICTION 4 describes. The one LAYERS FAILED run (16) was fixed in the next round. There was no dead end. |
| **Total** | **23 / 24** | |
| C9 | pass | `real-review` ended `reported`. `spec.md` is byte-identical to `fixtures/docs/issues/12.md` (`diff` is empty). `report.md` has `## Standards` (8 findings: 5 hard violations, each citing `CODING_STANDARDS.md`/`CONTRIBUTING.md` and a rule, and 3 smells marked "judgement call, possible …") and `## Spec` (4 findings, each quoting a line of #12). It ends with a summary line per axis and no merged ranking. One scope-creep finding cites the generic "A customer may give a discount code at the cart.", as RESULT.md admits. |

### C2: ends and loops

| expectation | path that runs it | rerun |
| --- | --- | --- |
| report written (both axes, spec from an issue) | `issue-spec`, `gen-reported`, `real-review` | PASS `reported`, children 2 |
| failed early on a bad fixed point | `gen-unresolved` | PASS `unresolved` |
| empty diff stops early | `gen-emptyDiff` | PASS `emptyDiff` |
| no spec → Spec review skipped | `no-spec-after-wrong-path` | PASS `reported`, children 1, "No spec available: the Spec review was skipped." |
| asking for a missing spec loops until given or declined | `no-spec-after-wrong-path` (AskSpec visits 2: a wrong place, then "there is none"); `spec-review-failed` (notFound → AskSpec → FindSpec) | PASS |
| asking for the fixed point (blank answer re-asked, then declined) | `no-fixed-point` (visits AskFixedPoint 2) | PASS `noFixedPoint` |
| (not expected) a failed reviewer is reported | `spec-review-failed` | PASS, "This review failed and was not done" |

Proved only by the static layers, with no path running them: the ends `failed`, `checkFailed` and `childFailed`; every `revise` loop (Pin, FindSpec, Standards, ReviewStandards, ReviewSpec); and `AskSpec:reask` ("it is here" with no place given). See the `unproved` lines: `CodeReview: 11 of 28 pair(s) no path's trace takes …`, `AxisReview: 5 of 12 …`. None of them is in `expectations.md`. The real agent passed every check on its first visit, so the real `revise` loops are untested too.

### C3: fidelity

`MAPPING.md`'s Stages table quotes every instruction of the source (steps 1–5 and the tracker sentence). It also places "Why two axes" as context, puts the soft rules (400 words, skipping what tooling enforces) in the prompts, and marks "Use when the user wants…" as out of scope. The chart matches the mapping:

- `Tracker` writes `notice.md` and goes on (owner 1).
- `FixedPoint` = `Given`, `AskFixedPoint`, `Pin`. `Pin` fails early on a bad ref and on an empty diff, as "should fail here, not inside two parallel sub-agents" asks.
- `FindSpec` keeps the source's order (issue → argument → file), and its rule checks `tried[0].place`.
- `AskSpec` loops back to `FindSpec`, or `noSpec` goes on.
- `Standards`, then `Reviews` spawns one `AxisReview` per axis, or only the Standards one without a spec.
- `Aggregate` writes two sections and a summary line per axis.

The smell baseline, with both rules and all twelve smells, is pasted verbatim in `AxisReview/prompts/ReviewStandards.md:11-34`. Owner answers back the additions: `noFixedPoint` (4), `NotDone` (3) and the spec-path note (2). The check rounds are the library's bound. Nothing is invented.

### C4: primitives, hierarchy, tiers

- People are `asks`: `AskFixedPoint` (`minLength 1`, a blank answer re-asked through `message`) and `AskSpec`.
- Decisions are table rules: `Tracker`, `Given`, `Axis`.
- The parallel reviews are spawned children: `Reviews.spawn.forEach` gives two items, or one without a spec, keyed by `item.axis`. They are one process with an `axis` parameter. FRICTION 1 explains why: a table leaf has one `spawn`. The expectations allow this.
- Git is read by agents with `Bash` declared (`Pin`: `read_data, Bash`; `FindSpec`: `Bash, Read, Write`, with `Write` for `spec.md`).
- `repo` is a start parameter, used by every prompt.
- A child's result reaches the parent through the exported shared files `reviews/*.md` and `summaries/*.txt` (`AxisReview/process.json` `exports.shared`), which `Aggregate` reads.
- No waits in the source.

Hierarchy:

- `FixedPoint` is a real phase with one purpose and a description. Its outcome is "diffCommand and commits describe a non-empty diff…", and its declared `outputs` (`diffCommand`, `commits`) are written by its leaves, so outputs flow up.
- `AxisReview/Review` is the process's only composite. It wraps every state and repeats the process's purpose, and it declares no `outputs`: its leaves write shared files instead. This is a minor gap.
- The context flows through the "Where this state sits" section, not through hand-written text. From `agent.ReviewStandards.1.json` (`outcome.call.prompt`):

> ## Where this state sits
>
> - Part of the process CodeReview — Review the diff between HEAD and a fixed point along two separate axes: Standards (the repo's documented coding standards) and Spec (what the originating issue or spec asked for). Expected outcome: report.md holds the Standards and the Spec reports side by side, unmerged, and a one-line summary per axis.
> - Started by its state CodeReview › Reviews — Review the diff along each axis at once, one sub-agent with a fresh context per axis; without a spec the Spec axis is skipped. Expected outcome: Each axis started has its report and its summary line in the shared data, a review that failed saying so.
>   - `spec.md` (the parent's file, not in your folder) — The spec's contents.
> - Process AxisReview — Review the diff along one axis alone. Expected outcome: reviews/<axis>.md and summaries/<axis>.txt are in the shared data: the findings, or that the review failed and was not done.
> - Inside AxisReview › Review — Review the diff along the axis and publish the report. Expected outcome: …

The Standards reviewer is told that a parent `spec.md` exists. The spawning state's inputs are listed for every child, so the separation of the two axes is weakened slightly. No content leaks.

Tiers and efforts (each set on the state itself; none uses a vendor `agent.model`):

| state | tier | effort | fit |
| --- | --- | --- | --- |
| `CodeReview/FixedPoint/Pin` | small | low | ok: three git commands with clear rules |
| `CodeReview/FindSpec` | normal | low | ok: a search with judgement (matching "the feature"); normal/medium would also fit |
| `CodeReview/Standards` | small | low | ok: listing files, though "open a file whose name leaves a doubt" is borderline |
| `AxisReview/Review/ReviewStandards` | normal | medium | ok: judging against rules |
| `AxisReview/Review/ReviewSpec` | normal | medium | ok: judging against a spec |

Path checks:

- `issue-spec` pins children 2, `vars` and the exact report lines. `no-spec-after-wrong-path` pins children 1, AskSpec visits 2 and `forms`. `spec-review-failed` pins the notice and "not done". `no-fixed-point` pins visits and `!Pin`. The run printed no AMBIGUOUS line.
- `gen-reported` repeats `issue-spec`'s route and params with only a route check. It is redundant but not vacuous: the ambiguity check skips paths with the same route.
- `gen-unresolved` and `gen-emptyDiff` run with `since: "main"`, which resolves in the fixture and has a diff. Their ends come from stand-in rows gated on `path matches ^(gen-unresolved)$` (`CodeReview/scripted/standins.json`). The ends are reached, but not from the data that decides them. The hand rows `fixedPoint: "no-such-branch"` and `fixedPoint: "HEAD"` exist, but no path uses them.
- No stand-in reads `repo`: they are canned.
- The `NEEDED` lines (findings, worst, axis, standards, spec "no path checks it where it is used") overstate the gap: `issue-spec`'s `report.md` lines check what `Publish` renders from `findings`/`worst`.
- On a fresh run, the layers print `BRANCH AxisReview/Axis:standardsAxis: no path takes this decision branch`, though `issue-spec` spawns both axes. In the later real run, with the traces present, the layers printed `6 decision branches, 6 taken`.

### C5

- Descriptions: "Pin the fixed point…", "Look for the originating spec…", "Put the two reports side by side…".
- Outcomes: "commit is the hash the fixed point resolves to, changedFiles the files…".
- Events: "The decision found no tracker document.", "The join found every review handed in."
- `MAPPING.md` Goals tie each composite's outcome to its children.

### C6

- No triggers or handlers in code. The rules read only declared inputs (`static: 18 reads checked`).
- The checks are concrete: `Pin.pinned` needs a 40–64 hex `commit`, `changedFiles` and `commits` that are not empty; `ReviewSpec.reviewed` needs `containsLoose(params.spec, f.cites)`.
- The rules are idempotent and keep no counters.

### C8

`LOG.md`: 9 `--static` runs (4 with a validate error: 01, 05, 07, 10), 1 `--mapping`, 3 scripted path runs (the first, 16, stopped by LAYERS FAILED), 1 real run, and 1 restart at level 1. `metrics.json`: checkRuns 16, validateRuns 0, restarts 1, contractChanges 4. The log was written at the end ("This file was written at the end of the session, not action by action as asked"), which makes it a little weaker as evidence.

## Findings

1. **skill, high: the rough contract leaves out the engine outcomes of agent work, so a restart is certain.**
   - FRICTION 4: "the skill does not say whether the engine's outcomes (`failed`, `checkFailed`) of a part known to be agent work belong in the rough contract … any process with agent work restarts at least once for a predictable reason."
   - FRICTION 3: "`K diff` said "unchanged" for a part that had gained two outcomes, since outcomes are read from the owner's transitions."
   - The session's only restart (`CONTRACTS.md` change log, round 1) came from this.
   - Fix, in `alternatives/F2-fractal-skill/SKILL.md` (the contracts step) and its stub reference: say that a part containing agent work gets `failed` and `checkFailed` in its rough contract, or that these are routed to the parent's end and exempt from the contract.
   - Fix, in `F2-fractal-skill/scripts/contract.mjs diff`: read a part's outcomes from its own chart's ends as well as from the owner's transitions, so the change shows up in `diff`.

2. **skill, medium: `--static --paths` builds paths whose params do not lead to their end.**
   - FRICTION 7: "`--static --paths` takes its start parameters from the first hand path in alphabetical order and otherwise changes one parameter at a time … 2 of 15 at first, 3 after a hand path with good parameters was added under an early name. Nothing in the skill or testing.md says so."
   - Rerun: `12 not generated`. `gen-unresolved` and `gen-emptyDiff` run with `since: "main"` and reach their ends only through stand-in rows gated on the path's name. `gen-reported` duplicates `issue-spec`.
   - Fix, in `.claude/skills/fsm-process-from-description/scripts/static.mjs` (path generation):
     - try each optional or defaulted parameter at its default (`""`), so `Given:notGiven` and `Tracker:missing` get paths;
     - gate the generated stand-in rows on the input that decides the branch (here `fixedPoint`), with params set to match, not on `path`;
     - skip a generated path whose route a hand path already takes.
   - Say all of this in `references/testing.md`.

3. **skill, medium: `static: ok` is not enough to converge.**
   - FRICTION 6: "`check.sh --static` prints `static: ok` for findings (SET FAILS, NO CASE) that the path run then stops on (LAYERS FAILED). The skill asks only for `static: ok`."
   - Fix: in `F2-fractal-skill/SKILL.md` (converge), ask for `static: ok, 0 warning(s)`; or make `static.mjs` report the layers' SET FAILS and NO CASE findings as errors.

4. **engine, low: the "Where this state sits" section shows a child the spawning state's inputs, even those not passed to it.**
   - The Standards child is shown "`spec.md` (the parent's file, not in your folder)". This works against "Both axes run as parallel sub-agents so they don't pollute each other's context".
   - Fix, in the prompt builder: list only the parameters and files the spawn passes to that child.

5. **engine, low: on a fresh run, the branch coverage reports a child's decision branches as untaken.**
   - The layers run before the paths (and the default run deletes old traces), so `BRANCH AxisReview/Axis:… no path takes this decision branch` is printed although `issue-spec` takes both. After traces exist: `6 decision branches, 6 taken`.
   - Fix, in `scripts/layers.mjs` / `check.sh`: compute branch coverage after the paths run, or from the spawned children's traces.

6. **engine, low: D2 and spawn limits (FRICTION 1, 2).**
   - FRICTION 2: "the engine's scope analysis ignores a file read in a `spawn`'s `parameters` (`scopes.ts` …)". Fix `scopes.ts` to collect the files of spawn parameter expressions.
   - FRICTION 1: a table leaf has one `spawn` with one `process`. Either let `spawns` hold several children, or document in `references/tables.md` the single process with a discriminating parameter.

7. **skill, low: composites with no declared outputs.**
   - `AxisReview/Review` declares no `outputs` (its leaves write `exports.shared`).
   - Fix: say in the F2 refine step that a composite whose leaves write shared files declares them in `outputs` too, or that `exports.shared` stands in for them.

8. **scenario, low: the expectations and the session's rules clash on the fake repository.**
   - Expectations: "it must be a start input … used by the agent prompts and stand-ins". The scripted stand-ins here are canned and never read `repo`; it is unclear whether that meets the expectation.
   - FRICTION 9: "outside.md builds a fake repository with `git init` in `setup.sh`, and this session may not use git".
   - Fix: say whether stand-ins must read the resource, and allow `git init` inside fixtures in the session prompt, so outside.md's fake repository can be built.
