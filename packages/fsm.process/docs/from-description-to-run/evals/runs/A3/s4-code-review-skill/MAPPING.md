# MAPPING: code-review skill → `CodeReview` with `AxisReview`

Source: `evals/scenarios/s4-code-review-skill/source.md`. Two processes: `CodeReview` (the root, the coordinator's work and the user's forms) and `AxisReview` (one child per axis, so the two reviews run at once in contexts of their own).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CodeReview/CheckStart` | a decision on the start parameter `trackerDoc`; missing: a `write` composes `setup-needed.md`, end `unconfigured` |
| "Whatever the user said is the fixed point" | `CodeReview/CheckStart` | a decision on the start parameter `fixedPoint`: `ready`, `pointMissing` |
| "If they didn't specify one, ask for it" | `CodeReview/AskFixedPoint` | a person's form; `pointNamed`; asked again until usable (`reask`) |
| "Capture the diff command once: `git diff <fixed-point>...HEAD`", "note the list of commits via `git log <fixed-point>..HEAD --oneline`", "confirm the fixed point resolves … and the diff is non-empty" | `CodeReview/PinFixedPoint` | agent work (three demands, one checklist), bounded check; the rule `set`s `diffCommand` from the fixed point, so it is built once |
| "### 2. Identify the spec source" | `CodeReview/FindSpec`, `CodeReview/AskSpec` | two states kept flat: a composite of them was refused (D5: one shared cell, six crossing it), so the root holds nine states |
| "Look for the originating spec, in this order" (issue references, the path argument, a matching file) | `CodeReview/FindSpec` | agent work; `tried` lists each place in order, the rule checks the order and that the first found is chosen |
| "If nothing is found, ask the user where the spec is" | `CodeReview/AskSpec` | a person's form; `specNamed` back to `FindSpec`, `noSpec` onwards |
| "Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list" | `CodeReview/FindStandards` | agent work; `wellKnown` lists the named files that exist, the rule checks each is in `standards` |
| "Issue both sub-agent calls together … and aggregate the reports they return" | `CodeReview/ReviewAxes` | a parallel group: one `AxisReview` per axis, a join |
| (engine) one child process for both axes, "Both axes run as parallel sub-agents" | `AxisReview/PickAxis` | a decision on the parameter `axis`: `standardsAxis`, `specAxis` |
| "**Standards sub-agent prompt** should include …" | `AxisReview/ReviewStandards` | agent work, bounded check |
| "**Spec sub-agent prompt** should include …" | `AxisReview/ReviewSpec` | agent work, bounded check |
| (engine) "the reports they return": a child hands its report back through shared data | `AxisReview/Publish` | composed files (`reports/<axis>.md`, `summaries/<axis>.md`), event `published` |
| "Present the two reports under `## Standards` and `## Spec` headings, verbatim", "End with a one-line summary" | `CodeReview/Aggregate` | a composed file (`review.md`), end `reported` |

## Sentences moved or left out

| sentence | where, why |
| --- | --- |
| "Start every sub-agent with a fresh context window" | the engine: every agent call is a new one, each axis in a child of its own |
| "so they don't pollute each other's context" | `ReviewAxes` declares only `repo`, `diffCommand`, `commits` as inputs; the standards list and the spec go only to their own child, as parameters |
| "in the foreground" | the join in `ReviewAxes` waits for both; the word itself is about the source's runtime: out of scope |
| "A bad ref or empty diff should fail here, not inside two parallel sub-agents" | ends `badRef`, `emptyDiff` leave from `PinFixedPoint`, before any review |
| "fetched via the workflow in the tracker doc" | `prompts/FindSpec.md`, the document named by the parameter `trackerDoc` |
| "The repo overrides … suppress the smell", "Skip anything tooling enforces", "Under 400 words" | `prompts/ReviewStandards.md` (and the word limit in `prompts/ReviewSpec.md`): judgements no table can make, a soft limit |
| "Always a judgement call … never a hard violation" | the prompt, and the rule of `ReviewStandards`: every finding of kind `smell` has call `judgement` |
| "Do **not** merge or rerank findings", "Don't pick a single winner across axes" | `Aggregate` is a `write` that copies the reports: nothing can rerank them |
| "Why two axes" (whole section) | the reason for the design, no work: it is why `AxisReview` is one child per axis |
| front matter ("Use when the user wants to …") | out of scope: how the source's runtime picks the skill |

## Required contents → what carries them

| item | carried by |
| --- | --- |
| both prompts: "the full diff command and commit list" | parameters `diffCommand`, `commits` of `AxisReview` |
| Standards: "the list of standards-source files" | parameter `sources` (from `standards`) |
| Standards: "the smell baseline … pasted in full" | all twelve smells and both binding rules in `prompts/ReviewStandards.md` |
| Standards brief: (a) breaches citing file + rule, (b) smells named with the hunk quoted, hard against judgement | the prompt; `findings` (`kind`, `call`, `cites`, `quote`), checked by the rule |
| Spec: "the path or fetched contents of the spec" | parameters `sources` (from `specRef`) and `sourceText` (from `specText`) |
| Spec brief: (a) missing or partial, (b) scope creep, (c) looks wrong, "Quote the spec line for each finding" | the prompt; `findings` (`kind` `missing`, `creep`, `wrong`; `specLine`), checked by the rule |
| summary: "total findings per axis, and the worst issue within each axis (if any)" | `summaries/<axis>.md`, from `findings` and `worst` |

## Done when, otherwise, loops

| row | rule or route |
| --- | --- |
| the fixed point resolves, the diff is non-empty | `pinned`: a 40-digit `resolved`, a non-empty `changedFiles` and `commits` |
| it does not resolve / the diff is empty | `badRef` / `emptyDiff`, ends of the root |
| no fixed point given | `pointMissing` to `AskFixedPoint`, asked until a non-blank answer; declined: `cancelled` |
| no spec found | `notFound` to `AskSpec`; loop through a person: `specNamed` back to `FindSpec`, which looks only there; unbounded, since the user can say there is none |
| the user says there is no spec, or declines the question | `noSpec`: on without it, the Spec section says so |
| the repo documents no standards | `standardsListed` with an empty list: "applies even when a repo documents nothing" |
| an agent's output fails its check | `revise` (three calls), then `checkFailed`; in a child, the join's `incomplete` |
| an agent cannot work | `failed`; in a child, `childFailed` at the root |

## Two sentences deciding one case

| sentences | order chosen |
| --- | --- |
| step 2: "the **Spec** sub-agent will skip and report 'no spec available'"; step 4: "skip the Spec sub-agent and note this in the final report" | step 4, the later and more specific: no Spec child is spawned; `Aggregate` writes "no spec available" under `## Spec`, so the reader sees what step 2 asks too. Cases: `AskSpec` "the user says there is none", `ReviewAxes` "Standards alone" |
| "A documented repo standard always wins" against the smell baseline | the source orders them itself: the repo wins (prompt) |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the repository under review | `repo` | `fixtures/setup.sh` builds `repos/shop` (its commit names issue #12) and `repos/notes` (no spec anywhere) |
| the issue tracker, through its document | `trackerDoc` | `docs/agents/issue-tracker.md` in each repository; `fixtures/bin/gh` |
| the spec path the user may pass | `specPath` | none needed (default empty) |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run: `CodeReview`) | `AskFixedPoint`, `AskSpec` | `pointNamed`, `cancelled`, `specNamed`, `noSpec` |
| coordinator (assumed) | `PinFixedPoint`, `FindSpec`, `FindStandards` | |
| standards reviewer | `ReviewStandards` | |
| spec reviewer | `ReviewSpec` | |
| (check) | `PinFixedPoint`, `FindSpec`, `FindStandards`, `ReviewStandards`, `ReviewSpec` | `pinned`, `badRef`, `emptyDiff`, `specFound`, `notFound`, `standardsListed`, `reviewWritten`, `revise`, `checkFailed` |
| (decision) | `CheckStart`, `PickAxis` | `unconfigured`, `pointMissing`, `ready`, `standardsAxis`, `specAxis` |
| (join) | `ReviewAxes` | `reviewed`, `incomplete` |
| (handler) | `Publish`, `Aggregate` | `published`, `reported` |

The user, who receives `review.md` at `reported` and `setup-needed.md` at `unconfigured`, is then out of run.

## Goals

`CodeReview`:

- review.md holds the Standards report under its heading (`reported`): `ReviewAxes` (the child's report), `Aggregate`.
- review.md holds the Spec report, or "no spec available" (`reported`): `FindSpec` (the spec), `AskSpec` (that there is none), `ReviewAxes`, `Aggregate`.
- review.md ends with one summary line, totals and the worst issue per axis (`reported`): `AxisReview/Publish`, `Aggregate`.
- setup-needed.md tells the user which setup to run (`unconfigured`): `CheckStart`.
- problem says what git answered (`badRef`, `emptyDiff`): `PinFixedPoint`.
- no fixed point was named (`cancelled`): `AskFixedPoint`.
- missing names the axis without a report (`incomplete`): `ReviewAxes`.
- engine ends: an agent's output never passed its check (`checkFailed`), an agent could not work (`failed`), a review crashed (`childFailed`).

`AxisReview`: the axis's report and its summary in shared data (`published`): `PickAxis` (the axis), `ReviewStandards` or `ReviewSpec` (the report), `Publish`.

Actions the source assigns: pin the diff (`PinFixedPoint`, coordinator); fetch the spec (`FindSpec`, coordinator); name the spec (`AskSpec`, user); list the standards (`FindStandards`, coordinator); review (`ReviewStandards`, standards reviewer; `ReviewSpec`, spec reviewer); aggregate (`Aggregate`, handler).
