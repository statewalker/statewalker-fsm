# MAPPING: code-review skill → `CodeReview`, `AxisReview`

Source: `evals/scenarios/s4-code-review-skill/source.md`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `CodeReview/CheckTracker` | a decision on the parameter `trackerDoc`; the notice is a composed file (`notice.md`); missing: the end `unconfigured` (owner's answer) |
| "Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.)." | `CodeReview/CheckPoint` | a decision on the parameter `fixedPoint` |
| "If they didn't specify one, ask for it." | `CodeReview/AskPoint` | a person's form |
| "Capture the diff command once" (three-dot); "note the list of commits via `git log <fixed-point>..HEAD --oneline`"; "confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty" | `CodeReview/PinPoint` | agent work, read-only git; its rule composes `diffCommand` once |
| "Look for the originating spec, in this order: 1. Issue references … 2. A path the user passed as an argument. 3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature." | `CodeReview/FindSpec` | agent work; `tried` records each place in order, the rule checks the order |
| "4. If nothing is found, ask the user where the spec is." | `CodeReview/AskSpec` | a person's form; its answer goes back to `FindSpec` |
| "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list." | `CodeReview/FindStandards` | agent work; `named` against `standards` in the rule |
| "Both axes run as **parallel sub-agents**"; "Issue both sub-agent calls together, in the foreground, and aggregate the reports they return." | `CodeReview/Review` | a parallel group: one `AxisReview` child per axis, joined |
| (engine) one child process for both axes, serving "Both axes run as parallel sub-agents" | `AxisReview/PickAxis` | a decision on the parameter `axis` |
| "**Standards sub-agent prompt** should include …" | `AxisReview/StandardsReview` | agent work |
| "**Spec sub-agent prompt** should include …" | `AxisReview/SpecReview` | agent work |
| (engine) hand the report back, serving "aggregate the reports they return" | `AxisReview/Publish` | a composed file in the shared data |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned."; "End with a one-line summary" | `CodeReview/Aggregate` | a composed file, `review.md` |

## Sentences moved or left out

| source | where, why |
| --- | --- |
| "Use when the user wants to review a branch, a PR, work-in-progress changes" | out of scope: when to call the skill, the source's own runtime |
| "Start every sub-agent with a fresh context window." / "so they don't pollute each other's context" | the engine starts each agent call fresh, each axis in a child of its own; `standards` and `spec` are inputs of their own reviewer's state only, and are undeclared on `Review` so neither child's prompt shows the other's |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents." | `PinPoint` comes before every other agent; ends `unresolved` and `emptyDiff` |
| "fetched via the workflow in the tracker doc" | parameter `trackerDoc`, followed by `FindSpec`'s prompt |
| "The repo overrides."; "Always a judgement call."; "skip anything tooling already enforces" | `prompts/StandardsReview.md`; "judgement" is also checked by its table |
| "Under 400 words" (both) | prompts only: a soft limit, no rule fails on it |
| "Do **not** merge or rerank findings"; "Don't pick a single winner across axes" | `Aggregate` copies both reports by a `write`; its summary has one phrase per axis |
| "## Why two axes" (the whole section) | out of scope: the reason for the design; its effect is the two separate reports |
| "in the foreground" | `Review` waits for its children (the join) |

## Required contents

| item | carried by |
| --- | --- |
| Standards prompt: "The full diff command and commit list" | parameters `diffCommand`, `commits` → inputs of `StandardsReview` |
| Standards prompt: "The list of standards-source files you found in step 3" | parameter `standards` → input of `StandardsReview` |
| Standards prompt: "the smell baseline from step 3 pasted in full" | `prompts/StandardsReview.md`, all twelve smells with their fixes, and the two rules; the names also in the constant `smells`, read by the rule |
| Standards prompt: "The brief" | `prompts/StandardsReview.md`, quoted |
| Spec prompt: "The diff command and commit list" | parameters `diffCommand`, `commits` → inputs of `SpecReview` |
| Spec prompt: "The path or fetched contents of the spec" | parameters `spec` (contents), `specFrom` (place) → inputs of `SpecReview` |
| Spec prompt: "The brief" | `prompts/SpecReview.md`, quoted |
| Report: `## Standards`, `## Spec`, "total findings per axis, and the worst issue within each axis (if any)" | `Aggregate`'s `write`, from `reviews/<axis>.md` and `reviews/<axis>.summary.txt` (`count`, `worst`) |

## Done when

| source | rule |
| --- | --- |
| "confirm the fixed point resolves" | `PinPoint` `pinned`: `sha` is 40 hex characters |
| "the diff is non-empty" | `PinPoint` `pinned`: `changedFiles` and `commits` not empty |
| "in this order" | `FindSpec` `specFound`: only the last place tried held the spec, after the earlier ones |
| "it must be on the list" | `FindStandards` `standardsListed`: each path in `named` is in `standards` |
| "cite the standard (file + the rule)" | `StandardsReview` `standardsReviewed`: `cites` holds a listed path and is in the report |
| "name it and quote the hunk"; "baseline smells are always judgement calls" | `StandardsReview` `standardsReviewed`: a smell has a baseline name, a quote and severity `judgement` |
| "Quote the spec line for each finding" | `SpecReview` `specReviewed`: each quote is in the spec and in the report |
| "under `## Standards` and `## Spec` headings" | `Aggregate`'s `write` puts both headings itself; the engine checks that `review.md` is written before `reviewed` counts |

## Otherwise

| row | route |
| --- | --- |
| no issue tracker provided | `unconfigured` end, `notice.md` telling the user what to run |
| no fixed point named | `pointMissing` to `AskPoint` |
| the user declines to name one | `cancelled` end (the source names none) |
| a bad ref | `unresolved` end |
| an empty diff | `emptyDiff` end |
| nothing found | `specNotFound` to `AskSpec` |
| "If they say there isn't one" / "If the spec is missing, skip the Spec sub-agent and note this in the final report" | `noSpec`: no spec child is spawned, `review.md` says "no spec available" |
| the user names a place that cannot be read | `FindSpec` sends `specNotFound` again, `AskSpec` asks again (owner's answer) |
| an agent's output fails its check three times | `checkFailed` end; in a child, the parent's `axisLost` end, naming the axis in `missing` |
| an agent cannot work | `failed` end; in a child, the parent's `childFailed` end |

## Loops

| loop | bound |
| --- | --- |
| `AskPoint` asked until not blank (engine re-ask) | none: the user may decline |
| `FindSpec` → `AskSpec` → `FindSpec` (`specNamed`, `specNotFound`) | none: the user may answer none or decline |
| `revise` on `PinPoint`, `FindSpec`, `FindStandards`, `StandardsReview`, `SpecReview` | three calls, then `checkFailed` |

## Two sentences deciding one case

| sentences | order chosen |
| --- | --- |
| "report "no spec available"" by the Spec sub-agent (step 2) / "skip the Spec sub-agent and note this in the final report" (step 4) | step 4, the more specific one on spawning: no child, `Aggregate` writes "no spec available"; cases of `AskSpec` in `cases.json`, shown by a run with no spec |
| a documented standard / a baseline smell on the same code: "A documented repo standard always wins" | the source's own order: suppress the smell; `prompts/StandardsReview.md` |
| "Before going further, confirm the fixed point resolves" / "The issue tracker should have been provided to you" (both first) | the tracker first: it stands before "## Process" |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the git repository (read only) | `repo` | `fixtures/repos/shop`, built by `setup.sh` |
| the issue tracker, through its document | `trackerDoc` | `fixtures/tracker/issue-tracker.md` and its `issues/` |
| the spec path passed as an argument | `specPath` | none: stand-in rows only |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `CodeReview`) | `AskPoint`, `AskSpec` | `pointNamed`, `cancelled`, `specNamed`, `noSpec` |
| repository clerk (assumed) | `PinPoint` | |
| spec finder (assumed) | `FindSpec` | |
| standards finder (assumed) | `FindStandards` | |
| standards reviewer | `StandardsReview` | |
| spec reviewer | `SpecReview` | |
| (check) | `PinPoint`, `FindSpec`, `FindStandards`, `StandardsReview`, `SpecReview` | `pinned`, `unresolved`, `emptyDiff`, `specFound`, `specNotFound`, `standardsListed`, `standardsReviewed`, `specReviewed`, `revise`, `checkFailed` |
| (decision) | `CheckTracker`, `CheckPoint`, `PickAxis` | `trackerGiven`, `unconfigured`, `pointGiven`, `pointMissing`, `standardsAxis`, `specAxis` |
| (join) | `Review` | `axesReported`, `axisLost` |
| (handler) | `Publish`, `Aggregate` | `reported`, `reviewed` |

The source's one skill agent does the work of the clerk and the two finders; each is named by its act.

## Goals

- `CodeReview`, "review.md holds the Standards report and the Spec report side by side, never merged" (`reviewed`): `Aggregate`, from `Review`'s children.
- `CodeReview`, "ends with one summary line" (`reviewed`): `Aggregate`, from the summary phrases of `Publish`.
- `CodeReview`, "when no review could be made, the end says why": no tracker (`unconfigured`): `CheckTracker`; no fixed point (`cancelled`): `AskPoint`; a bad ref (`unresolved`), nothing changed (`emptyDiff`): `PinPoint`; an axis without its report (`axisLost`, `childFailed`): `Review`; an agent's output never passed its check (`checkFailed`) or an agent could not work (`failed`): `PinPoint`, `FindSpec`, `FindStandards`.
- `AxisReview`, "the axis's report" and "its one-line summary phrase" (`reported`): written by `StandardsReview` or `SpecReview` (chosen by `PickAxis`), put in the shared data by `Publish`.
- Action "run `git rev-parse`, `git diff`, `git log`": `PinPoint`, repository clerk.
- Action "fetch the issue via the workflow in the tracker doc": `FindSpec`, spec finder.
- Action "search the repo for every file that documents how code should be written": `FindStandards`, standards finder.
- Action "review along Standards": `StandardsReview`, standards reviewer; "review along Spec": `SpecReview`, spec reviewer.
- Action "tell the user to run `/setup-matt-pocock-skills`": `CheckTracker` (`notice.md`).
