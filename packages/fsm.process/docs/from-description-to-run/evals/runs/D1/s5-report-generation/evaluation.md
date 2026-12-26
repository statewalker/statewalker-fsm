# Evaluation: s5-report-generation, D1 (alternative D, the compiler)

Total: **21 / 24**. C9: **pass**. Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| id | score | evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh`: `validate: ok; build: ok` on both copies; `cli validate --strict`: `valid: Report, Section`, no warnings. |
| C2 | 1 | All 7 paths pass, but they cover 3 of the 5 expected paths, and a fourth in part (about 0.7, under ¾). See the table below. |
| C3 | 3 | Every stage, person, decision and parallel group of the source is in the chart. The two retry states carry the owner's answer `section-failed`; cancelling at the brief is a recorded assumption that uses the source's own end. |
| C4 | 3 | Right primitives throughout. See "Primitives, hierarchy, tiers". |
| C5 | 3 | Imperative descriptions, checkable outcomes, one fact per event; `Assembly`'s outcome (`report.md`) is written by its child `Assemble`. Minor: two outcomes hold an "or" (`RetryDraft`, `RetryReview`), and `Section`'s says notes "if any" while `Publish` always writes `notes/<id>.md`. |
| C6 | 2 | Bounded loops, visit-based spawn keys (`section-<id>-v<visit>`), one event at a time, no imported trigger code. One dead rule: `Sections` `failed` can never fire, so a failed section ends the run `childFailed`, not `failed` as the model, `MAPPING.md` and `RESULT.md` say. |
| C7 | 3 | Same end, child count and hashes of every instance data file and shared file on both copies for all 7 paths (children 0, 8, 8, 0, 0, 8, 10). |
| C8 | 3 | 1 validate attempt (`compile.ts --check`), 4 `check.sh` runs, 240 s machine time (253 s wall less 13 s for the expert), $2.07, no dead end. |
| C9 | pass | `PASS real-approved (approved)`: 18 agent calls on `claude-sonnet-5-6`, $0.67. |

## C2: expected paths

| expected | generated path | verdict |
| --- | --- | --- |
| happy path | `approved` | covered |
| outline sent back once | `approve-outline-outline-sent-back` (twice) | covered |
| a section needing two fix rounds | none | **missing**: `unproved Section: … Review:acceptedAsIs, Review:fixesNeeded` |
| final changes to one section | `named-sections-sections-named` (twice) | covered |
| cancel at the outline or the final approval | `abandoned` declines `Brief` only | **partial**: the end is reached, but not from either place the source names; `unproved … ApproveOutline:abandoned, FinalApproval:abandoned` |

The chart itself is right on the missing routes. I wrote paths and stand-in rows for them on a copy:

| my path | result |
| --- | --- |
| cancel at the outline; cancel at the final approval | `abandoned`, both |
| one fix round | `approved` |
| two fix rounds | `approved`: 3 drafts and 3 reviews per section, and the last notes (`fix note 3`) in the appendix |
| changes to sections "1, 3" | `approved`, 10 children |
| rejection of the outline without a comment | asked again, then `approved` |
| writer fails once | retried, `approved` |
| writer always fails | **expected `failed`, got `childFailed`** |

## The path checks

No `AMBIGUOUS` line, but two main behaviours are not pinned. I broke each on a copy, and **all 7 paths still passed**:

1. Removed `skipIf` from `Sections`, so a change to one section rewrites all of them. The children went from 10 to 24; `named-sections-sections-named` still passes, because the path has no `children` check.
2. Set `remainingNotes` to `""` at the bound, so the reviewer's remaining notes are lost. Nothing fails, because no path enters the fix loop.

Weak checks:

- `forms` pins only the title on `approveOutline`, which every approved path shows alike.
- No path checks `report.md` or any other file.
- `check.sh` says this itself: 8 `NEEDED` lines (`redo`, `body.md`, `introduction.md`, `conclusion.md`, `id`, `remainingNotes`, `reviewNotes`, `section.md`), and `unproved` for 12 of `Section`'s 15 pairs and 10 of `Report`'s 26.

## The dead rule

- `processes/Report/process.fsm.json`, `Sections`: `failed` when `children.exists(c, c.status == "done" && !(c.end in ["accepted"]))`.
- A section out of retries ends `failed`, and the history shows `root.8 end {"status":"failed","event":"failed"}`: its status is not `done`. The engine sends `childFailed` instead (package README: "A failed child proposes `childFailed`").
- The effect is mild, since the run stops and nothing is assembled. The recorded answer is still wrong: "Sections ends the run as a failure (`failed`)".
- Layer 2 did not catch it, and the `unproved` line for `Sections:failed` was the only hint.

## Primitives, hierarchy, tiers

- **People** are forms: `Brief` (8 question fields), `ApproveOutline`, `FinalApproval` (shows `report.md`). An unknown section number is asked again, with the reason.
- **Sections** are one child each, running in parallel. Text and notes return through shared data. Joining and the appendix are code.
- **Hierarchy**: one composite, `Assembly` (Join, Frame, Assemble). It is a real phase: one purpose, three private files, and a declared output `report.md` written by its leaf. The other states sit under the root, which suits their number.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `Report/Outline` | normal | medium | fits |
| `Report/Assembly/Frame` | normal | medium | fits |
| `Section/Draft` | normal | medium | fits |
| `Section/Review` | normal | medium | fits |

"Where this state sits", from the C9 run (`root.1`, `agent.Draft.1.json`; the `sections` list shortened here):

> - Part of the process Report — Take a requester's brief through an approved outline and reviewed sections to an approved technical report. Expected outcome: report.md holds the report the requester approved; else the report is abandoned.
> - Started by its state Report › Sections — Write every section at the same time; on a request for changes, only the named ones. Expected outcome: Each section's text is in the shared data, sections/<id>.md, and its remaining reviewer notes in notes/<id>.md.
>   - variable `sections` = [{"id":"1", …}] (cut: the first 2000 of 2847 characters of its JSON)
>   - variable `redo` = []
>   - variable `changeRequest` = ""
> - Process Section — Write one section of the report and have it reviewed, revising until accepted or two rounds of fixes are spent. […]

The context comes from the ancestors. The generated "What to read" and "What to produce" lists then repeat the engine's own Inputs and Outputs sections in every prompt.

## C9

- The run ended `approved`. The outline had 8 sections with 3 points each, and `report.md` has 4,647 words: title, introduction, 8 sections in outline order, conclusion.
- The sections are 447 to 594 words, none repeats its heading, and the introduction and conclusion match the content.
- Every review accepted on the first round, so the notes are empty and the appendix is rightly absent. The fix loop has therefore not run with real agents.

## What the model could not express

The model declares no departures, and the library lacks nothing the source asks for. Three limits remain:

- The brief has eight fixed fields (`question1` to `question8`), because form fields are flat: there is no list field.
- One text carries the changes for all named sections, so each writer picks out its own part. Recorded as an assumption.
- `spawn.missing` cannot catch a child that failed, and neither the schema nor the guide says so.

## Findings

There are no `FRICTION:` lines: no skill session made this folder. The writer's closing message supports findings 1 and 2: "Not exercised by the paths: … the reviewer asking for fixes, acceptance after two rounds with the remaining notes … cancelling at the outline or the final approval."

1. **high, compiler** (reported under `skill`): no generated path covers a child's loops or branches. `coveringRoutes` runs on the root only, and `childRoute` takes first outcomes only.
   Fix: `compiler/routes.ts` and `compiler/artifacts.ts`: also run `coveringRoutes` on each spawned process, and lift each route into a root path with stand-in rows for the child.
2. **high, compiler**: the generated paths do not pin what makes them distinct (both broken copies pass).
   Fix: `compiler/artifacts.ts`, `generatePaths`: emit `children` counts (evaluate `forEach` and `skipIf` per visit) and `files` checks on written files, such as each section's heading and the remaining notes in `report.md`.
3. **medium, compiler**: a cancel is covered once per end, not once per form.
   Fix: `compiler/routes.ts`: drop the `continue` that skips a `decline` when another route already reaches its end by a decline.
4. **medium, compiler**: `spawn.missing` compiles to a rule that cannot fire when the child's other ends are failures.
   Fix: `compiler/model.ts`: report it in `--check`, and let the model route `childFailed`. `writer/GUIDE.md`: say `missing` is for a child that ended `done` at another end.
5. **medium, skill**: `scripts/check.sh` exits 0 with 8 `NEEDED` and 22 `unproved` items, so "verified" hides an untested fix loop.
   Fix: fail, or print a distinct last line, when a source loop bound is unproved. In `scripts/cases.mjs`, build children whose `status` agrees with their `end`, so that a rule like `Sections` `failed` is reported as unreachable.
6. **low, compiler**: agents are told their event means "The writer's section passed the check", which is not theirs to claim.
   Fix: `compiler/artifacts.ts`, `promptOf`: word the outcome as the agent's claim.

## Top three changes to alternative D

1. `compiler/routes.ts` (with `compiler/artifacts.ts`): covering routes for spawned processes, including `fixRounds-bound`. Raises C2.
2. `compiler/routes.ts`: one path per form's decline. With the first change, C2 reaches 3.
3. `compiler/model.ts` and `writer/GUIDE.md`: reject a `spawn.missing` that can never fire, and route `childFailed`. Raises C6 to 3.

The `children` and `files` checks (finding 2) would not change a score, but they matter most for trusting a pass.
