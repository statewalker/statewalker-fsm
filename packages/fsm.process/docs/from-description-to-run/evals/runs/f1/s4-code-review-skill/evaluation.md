# Evaluation: s4-code-review-skill, f1 (Formalize3)

**Total 22 / 24. C9: fail.** The library is valid, complete and reproducible. The real-agent path stops at its first agent because the generated git fixture has nothing to review.

Everything was rerun on fresh copies of the work folder with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt`: `valid: AxisReview, CodeReview`, no warning; `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | 28 of 28 scripted paths PASS on both copies. Every expected end and loop has one (table below). |
| C3 | 3 | Every stage of the source is in the chart, and `MAPPING.md` agrees with it. Ends the source does not name (`trackerMissing`, `reviewFailed`) and `FindSpecLocally` come from the owner's answers (`logs/expert/r1/answers.json`). The smell baseline is copied whole into `ReviewStandards.md`. |
| C4 | 2 | The primitives are right, but all six agent prompts tell the agent to claim `repositoryDown`, which is not in the event enum. |
| C5 | 2 | Imperative descriptions and checkable outcomes, with exceptions: `badRef` is also "The user named no fixed point."; `unreported` stands for two facts; `TellFailure` promises "why" and can only write "could not work, or gave no answer that passed". |
| C6 | 3 | No hand-written triggers: CEL tables, with a `"true"` last branch in the decisions. Spawn key `"axis-review-" + item + "-v" + state.visit`. Each agent loop has `rounds.max: 3` then `checkFailed`. |
| C7 | 3 | The 28 traces of the two copies are identical once ids, times and paths are normalised (route, children, files, variables), and so are the runs' `.md` files. |
| C8 | 3 | 2 `Compile`, 1 `Check`, 1 question round, no dead end; 380 s of machine time without the expert's wait, $1.572. The writer's own calls of `kit/check.mjs` are not in the log, so they are not counted. |
| C9 | fail | `FAIL real-reviewed (expected reviewed, got emptyDiff)`. |

## Expectations

| Expected | Found |
| --- | --- |
| Pin the fixed point, asking when absent | `FixedPointGiven` → `AskFixedPoint` → `Pin`; paths `ask-fixed-point-*` |
| Bad ref and empty diff fail early | ends `badRef`, `emptyDiff`; paths `bad-ref`, `empty-diff` |
| Ask for a missing spec in a loop, until given or declined | `AskSpec` ⇄ `FindSpec`; `ask-spec-spec-located` goes round twice, `ask-spec-no-spec` declines |
| No spec: the Spec review is skipped | `axes` is `["standards"]`, one child, "no spec available" in `report.md` |
| Two reviews at once, each with its own prompt | `ReviewAxes` spawns `AxisReview` per axis; in the diagnostic run both agents started within 5 ms of each other |
| The baseline reaches the Standards child | in its prompt, word for word |
| Aggregation neither merges nor reranks | `Aggregate` is code: two headings, verbatim, a worst issue per axis |
| Git is declared | `Bash` in the tools of every agent state |
| The repository is a start input | parameter `repository`, passed to the children |

## C4 in detail

**Hierarchy.** `SpecSource` is the one composite. It is a real phase: it holds `searchNotes` and `specLocation` for its three leaves, has a description and an outcome, and declares `spec.md`, `axes`, `stage` and `trackerNote` as outputs, which its leaves write. `AxisReview` is a proper per-item child, and its result comes back through `shared/reviews/`.

**Tiers.** All fit, and none names a vendor's model.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `CodeReview/Pin` | small | low | three git commands |
| `CodeReview/FindSpec` | small | low | an ordered search and a copy |
| `CodeReview/FindSpecLocally` | small | low | the same |
| `CodeReview/FindStandards` | small | low | a file search |
| `AxisReview/ReviewStandards` | normal | high | judging a diff; high is above the rubric's medium, but defensible |
| `AxisReview/ReviewSpec` | normal | high | the same |

**Context given by the run** (C9 run, `agent.Pin.1.json`):

> ## Where this state sits
>
> - Process CodeReview — Review the diff between HEAD and a fixed point the user supplies along two separate axes, Standards and Spec, and report them side by side. Expected outcome: report.md holds the Standards and the Spec reports side by side with a one-line summary, naming an axis without a report; else notice tells the user why no review was made.

The context comes from the ancestors and the inputs, not from hand-written text.

## C9 and two diagnostics

**C9 run.** `Pin` (claude-haiku-5-5, small, low) read the repository correctly: the diff is empty. `inspect --history` shows `trackerProvided`, `fixedPointGiven`, `emptyDiff`, end. The cause is in `fixtures/setup.sh`: the second commit has no branch in the model, so the compiler wrote `git checkout -q -B "main"`, which moved `main` onto the feature commit:

```
* 187d061 (HEAD -> main) Show the discount on the receipt
* 156b4f1 (volume-discount) Add the volume discount
* dceda99 Initial state
```

These two runs change one path parameter each and **do not count for C9**:

- **`fixedPoint: "HEAD~2"`:** ends `reviewed`. The five agent states on this route passed their checks at the first call, and the sixth, `FindSpecLocally`, was not on it. The reports are good: 5 Standards findings marked hard or judgement with the rule cited, 4 Spec findings with the spec line quoted. One finding is an artefact of the fixture: the commits' files land in `repo/repo/src/`, so an import is broken, and the Spec axis calls that its worst issue.
- **A repository that does not exist:** ends `reviewFailed` as it should, but the agent had to work around the prompt: "The step's instructions name a `repositoryDown` claim, but the output enum has no such value, so I used `reviewFailed`".

## The path checks

- Each path pins its route, visits, variables and, where it applies, files, forms and children. `check.sh` prints no `AMBIGUOUS` line.
- **Weak:** `bad-ref` and `empty-diff` use the same parameters and the same notice, which covers both cases; only the route tells them apart. In the `trackerDown` paths, the report says an issue could not be fetched because there is "No issue reference in the commits".
- **Not covered:** `specPath` is set by no path; `wordLimit` is reported `NEEDED`; 5 of 14 pairs of `AxisReview` and 3 of 43 of `CodeReview` are `unproved`, among them both reviewers' `revise` and the parent's `childFailed`.
- The stand-ins do not touch the fixture, which is why 28 passing paths did not show that it is wrong.

## What the model could not express

- **Declared departure:** when an agent step breaks down, the notice cannot give the engine's error, only that the agent could not work or gave no valid answer.
- **Missing from what the source asks:** nothing in the chart.

## Top three changes to Formalize3

1. **`formalize3/compiler/artifacts.ts`** (`fixtures()`): a commit without a branch stays on the current one; the compile check runs `setup.sh` and refuses a repository with nothing to review. This alone should turn C9 into a pass, as the first diagnostic suggests.
2. **`formalize3/compiler/model.ts`** (`normalizeEvents()`): rename the event in the brief and messages too, or relay it instead of renaming. An uncommitted edit in the working tree already does the renaming; it was not tested here. This would raise C4, and relaying would remove the overloaded event names in C5.
3. **`formalize3/writer/GUIDE.md`**, with a check in `compiler/completeness.ts`: an `example` for each outcome that shares a required text cell with another, and an outcome that claims only what the step can know (C5, and the weak path checks).

## Findings

1. **skill, high.** C9 fails on the compiler's own fixture. fixtures() emits `git checkout -q -B ${c.branch ?? "main"}` for every commit (formalize3/compiler/artifacts.ts, fixtures()). The writer's second commit names no branch, so setup.sh runs `git checkout -q -B "main"`, which moves main onto the feature commit. HEAD is then main, `git diff main...HEAD` is empty, and the real Pin agent rightly ends the generated real path (fixedPoint "main") at emptyDiff. The five other agent states never run.
   **Fix:** formalize3/compiler/artifacts.ts: when a commit has no branch, stay on the current branch (emit no checkout); use `checkout -B` only for a named branch. State that default in formalize3/model.schema.json (`commits`) and writer/GUIDE.md. Add a FIXTURE finding to the compile check: run setup.sh and, where commits follow the first one, refuse a repository whose HEAD has no diff from main.
2. **skill, high.** All six agent prompts name an event that does not exist: "claim repositoryDown" (CodeReview/prompts/Pin.md:7, FindSpec.md:9, FindSpecLocally.md:8, FindStandards.md:3; AxisReview/prompts/ReviewSpec.md:7, ReviewStandards.md:25), while the event enum holds reviewFailed or unreported. normalizeEvents() renames the event to the end's name in outcomes, branches and loops but not in the brief. In a diagnostic run on a missing repository the agent recovered by itself: "The step's instructions name a `repositoryDown` claim, but the output enum has no such value, so I used `reviewFailed`".
   **Fix:** formalize3/compiler/model.ts, normalizeEvents(): also replace the renamed event, as a whole word, in the step's brief and in its outcomes' messages. (The working tree held an uncommitted edit doing this when the evaluation ended; it is not in this run's output and was not tested here.) In compiler/completeness.ts, report a brief that says `claim <x>` where x is not an event of the step.
3. **skill, medium.** The fake's commit files are written to the wrong folder. `fake.files` are relative to fixtures/ (repo/src/price.js) and `commits[].files` to the repository, and the writer used the first form for both, so setup.sh creates repo/repo/src/discount.js, whose import of ./price.js does not resolve. In the diagnostic run this fixture mistake became the Spec axis's worst issue ("discount.js imports a nonexistent ./price.js"). No check reported it.
   **Fix:** formalize3/compiler/artifacts.ts: strip a leading `<git>/` from commit file paths, or report it as a finding in compiler/schema-check.ts; give a path example for `commits[].files` in model.schema.json and writer/GUIDE.md.
4. **skill, medium.** Stand-in values contradict the outcome they stand for, because one example per cell serves every outcome. bad-ref and empty-diff play the same notice ("the fixed point does not resolve, or the diff is empty") with the same resolvable, non-empty parameters; trackerDown plays searchNotes "No issue reference in the commits", so report.md says "The issue the commits refer to could not be fetched: No issue reference in the commits, ...". The routes pin these paths, but their notice and text checks tell nothing about the case.
   **Fix:** formalize3/writer/GUIDE.md: ask for an outcome `example` whenever two outcomes of a step require the same text cell; formalize3/compiler/completeness.ts: report two outcomes of one step whose required text cell gets the same sample.
5. **skill, medium.** Generated paths leave parts of the contract unproved. specPath (the source's second place to look) is set by no path, wordLimit is reported NEEDED with no path checking it, and the reviewers' send-back loop never runs (check.sh: ReviewStandards:revise and checkFailed, ReviewSpec:revise, failed and checkFailed, and the parent's childFailed are unproved).
   **Fix:** formalize3/compiler/routes.ts: generate a revised path for agent steps inside a child, as is done for the root's, and one path giving each optional start parameter a value.
6. **skill, low.** Renaming to the end's name overloads events: AskFixedPoint sends badRef described as "The user named no fixed point.", and AxisReview's unreported means "The repository could not be read." from one state and "The axis's review failed" from another. TellFailure's outcome promises which step failed "and why", but its text is "its agent could not work, or gave no answer that passed the step's check".
   **Fix:** formalize3/compiler/model.ts: keep the writer's event and relay it to the end instead of renaming when its description differs from the end's; formalize3/writer/GUIDE.md: an outcome claims only what the step can know.
7. **engine, low.** An event table cannot read the error of a failed agent or which engine event led in, so a failure step can only write a disjunction. The model records this as its one departure.
   **Fix:** Expose the last failure of the state left (its event and error text) to the event table's and the write handler's expressions.

The findings with target `skill` are about the Formalize3 compiler and guide, which stand in the skill's place here. No `FRICTION:` lines exist to quote: `LOG.md` is written by the driver.
