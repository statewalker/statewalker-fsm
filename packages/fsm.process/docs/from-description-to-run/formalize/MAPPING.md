# MAPPING (Formalize)

The source is `DESIGN.md` beside this file: Formalize turns a written process into an `@statewalker/fsm.process` library in stages, each checked in code, with parallel children and a questions loop. The root process is `Formalize`; its six children are `Cast`, `Data`, `Outside`, `States` (the analyses) and `Code`, `Paths` (the build).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Intake. Copy the source into `source.md`" | `Formalize/Intake` | agent work (Bash `cp`): handlers cannot read host files |
| "and number its lines" | `Formalize/NumberLines` | code: `source.lines.md` |
| "Inventory. Find every element the source names" (with entities and `processes`) | `Formalize/Inventory` | agent work, checked, bounded |
| "Analyse, four children in parallel" | `Formalize/Analyse`, children `Cast`, `Data`, `Outside`, `States` | parallel children of four kinds, a join |
| each child's "own small FSM (agent, check, revise)" | `Prepare` (code: the parent's texts in) → `ListRoles` / `ListData` / `ListSystems` / `ListStates` (agent, checked, bounded) → `Publish` (code: the result to the shared data) | per child |
| (engine) a child's check bound must reach the parent | `Stopped` in each child: `failures/<kind>.md` in the shared data, `checkFailed` | code |
| (engine) a timed-out child must fail its parent | `TimedOut` in each child, `failed` | code |
| "The join waits for all four. A child that fails ends the run `childFailed`" | `Analyse` `analysed`, `childFailed` | join |
| "Gaps (code). Merge the four files … detect what is missing" | `Formalize/Gaps` | code: `model/model.json`, `model/questions.json` |
| (coordinator) a child gets the spawning state's context; a question two stages ask is asked once | `Analyse`, `Build` give each child `context` (`goal`, `parent`, `part`, `siblings`, `round`, `previous`), written by its `Prepare` to `context.json`; `Gaps` merges a question another stage asked (`merged`), `Record` answers both (path `dedup`, its `files`) | code |
| "Clarify, while questions are open and fewer than two rounds have run" | `Gaps` `ask` / `settled` | a decision (`openQuestions`, `analyseRounds`: three analysis rounds, a round of questions or a redo of States each taking one) |
| (evaluation fz1/s1, finding 3) a role a step names but no state has is States' omission, not a question; a role no step names is asked with the default "keep the role and add the step the source names for it", never "drop it" | `Gaps` `redoStates` → `Analyse` (only `States` again, its `context.previous.reason` naming the role, the item and its quote; `statesRedo`); `checkFailed` when the three rounds are spent (path `idle-role`, its `route`, `children` and `files`) | a decision (`omissions`) |
| (evaluation fz1/s1, finding 1) a loop through a person (a person's state in it can leave it), or one an answer says has no limit, needs no bound | `ListStates`' check takes `bound: null` for it and still requires a whole-number bound for a loop no person can leave; Gaps asks a loop's limit only then; `CheckPaths` wants no `bound` cover for it (path `unbounded-loop`, its `files`) | code (the States check, Gaps, `CheckPaths`) |
| (evaluation fz1/s1, finding 2) a loop through a person also gets the repeat path: the same question twice, the work back unchanged | `CheckPaths` requires `loop:<item>:repeat` for each such loop; `WritePaths.md` item 3 (path `repeat-cover`, its `route`) | code (`CheckPaths`) |
| "`answerer` `agent` / `person`" | `Formalize/Answerer` | a decision on `answerer` (`byAgent`, `byPerson`) |
| "an Owner agent answers each question from the source and `ownerNotes`" | `Formalize/Owner` | agent work, checked, bounded |
| "a form addressed to the owner shows the questions; the owner answers or declines" | `Formalize/OwnerForm` | a person's form for an expert outside the run: each question with its id, item, the source's words, options and the default choice; answers as JSON text of `[{ id, answer, kind }]`; re-asked when none names an open question (`unusable`) |
| "Answers are appended to `model/answers.json`, and the run goes back to Analyse" | `Formalize/Record` | code (`rounds`): each answer with `kind` (`fact`, `assume`) and `by` (`expert`, `owner agent`); an id the expert left out as `assume` |
| "Events. For each state, its events as observable facts" (`observedOn`, `measure`) | `Formalize/Events` | agent work, checked (the event lint of `scripts/mapping.mjs`, ported), bounded |
| "Chart. Write `out/processes/<Name>/process.fsm.json`" | `Formalize/Chart` | agent work with Bash (validate), checked, bounded |
| "Build, two children in parallel" | `Formalize/Build`, children `Code`, `Paths` | parallel children, a join |
| "Code: triggers, handlers, prompts and scripted stand-ins" | `Code/WriteCode` | agent work with Bash, checked, bounded |
| "Paths: `out/paths/*.json` and `out/fixtures/`" | `Paths/WritePaths`, `Paths/CheckPaths` | agent work, then a code check (`pathProblems`): it reads files at computed paths |
| (engine) the build children's files back into the root's `out/` | `Formalize/Assemble` | code (`codeFiles`, `pathFiles`) |
| "Verify. Run `checkScript out`" | `Formalize/Verify` | agent work with Bash, its verdict checked in code |
| "A failing path goes back to the stage at fault … At most three rounds" | `Verify` `toChart`, `toCode`, `toPaths`, `roundsOut` | routes (`verifyRounds`, `redo`) |
| "Report. Write `out/MAPPING.md` … then copy `out/` to `target`" | `Formalize/Report` | agent work with Bash (lint, export), checked, bounded |
| (engine) the two success ends | `Formalize/Outcome` | a decision on `verified` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the source cannot be read | `Intake` `failed` (path `missing-source`, its `route`) |
| a stage's output fails its check | `revise` back to the stage, the reason as `facts.reason` ("Check: …"); `checkFailed` on the third (`Inventory`, `Owner`, `Events`, `Chart`, `Verify`, `Report`, and in the children `ListRoles`, `ListData`, `ListSystems`, `ListStates`, `WriteCode`, `CheckPaths`); path `inventory-bound` |
| a child ends on its check's bound | its `Stopped` writes `failures/<kind>.md`; the join sends `checkFailed` naming the child and reason (paths `cast-bound`, `paths-bound`, their `files`) |
| an agent fails or runs out of time | `failed`, `timedOut` ends (a child's: `TimedOut`, then `childFailed`); path `child-fails` |
| questions open, fewer than two rounds | `Gaps` `ask` → `Answerer` → `Owner` or `OwnerForm` → `Record` `recorded` → back to `Analyse` (loop, bounded at two rounds; path `two-rounds`, its `visits`) |
| a role a step names has no state | `Gaps` `redoStates` → `Analyse` (States alone) → `Gaps`, within the three analysis rounds (path `idle-role`); after them `Gaps` `checkFailed` |
| the owner's form names no open question | `OwnerForm` `unusable` back to `OwnerForm` with a note (path `person-declines`, its `forms`) |
| the expert declines the form | `OwnerForm` `declined` → `Record`: no answers, every open question recorded as `assume` with the formalizer's recommended choice, `by` `expert` (path `person-declines`, its `route`) |
| Verify finds a fault | `toChart` (then both build children), `toCode`, `toPaths` (only that child), at most three rounds (path `verify-sendback`, its `children`), then `roundsOut` → `Report` → `unverified` (path `unverified`) |
| success | `Outcome` `formalized` after `verified` (path `formalized`) |

States carry `holds: { label, facts }` (DESIGN "States are facts"): the analysis children write it, the States check requires a label on every state and no two states in sequence with the same `holds`; events carry `observedOn` and, for a clock or a measure, `measure: { of, threshold }`.

## Cast

| role | states | sends |
| --- | --- | --- |
| caller (starts the run: `Formalize`) | (none: gives `source`, `target`, `fsmCli`, `checkScript`, `skillDir`, `ownerNotes`, `answerer`) | |
| formalizer | `Intake`, `Inventory`, `Analyse`, `Events`, `Chart`, `Build`, `Verify`, `Report`, `ListRoles`, `ListData`, `ListSystems`, `ListStates`, `WriteCode`, `WritePaths` | `copied` (`Intake`), `written` (`WritePaths`) |
| owner | `Owner`, `OwnerForm` | `answered` (`OwnerForm`), `declined` (`OwnerForm`) |
| (check, decision, clock) | `Inventory`, `Owner`, `OwnerForm`, `Events`, `Chart`, `Verify`, `Report`, `Gaps`, `Answerer`, `Outcome`, `ListRoles`, `ListData`, `ListSystems`, `ListStates`, `WriteCode`, `WritePaths`, `CheckPaths` | `listed`, `revise`, `checkFailed`, `answered` (`Owner`), `unusable`, `drawn`, `verified`, `toChart`, `toCode`, `toPaths`, `roundsOut`, `reported`, `ask`, `settled`, `redoStates`, `checkFailed` (`Gaps`), `byAgent`, `byPerson`, `formalized`, `unverified` |
| (handler, join) | `NumberLines`, `Record`, `Assemble`, `Analyse`, `Build`, `Prepare`, `Publish`, `Stopped`, `TimedOut` | `numbered`, `recorded`, `assembled`, `analysed`, `built`, `childFailed`, `prepared`, `published`, `checkFailed` (`Stopped`) |
| (engine) | every agent state, `TimedOut` | `failed`, `timedOut` |

## Goals

- `Formalize` ends `formalized` when every path of the exported work folder passed (`Verify` `verified`, then `Report`, `Outcome`); `unverified` when Verify's three rounds ran out and `RESULT.md` names the failing paths; `checkFailed` when a stage's check failed three times (its name and last reason in `facts.reason`, a child's through `failures/<kind>.md`); `childFailed` when a child failed; `failed` when the source could not be read or an agent failed; `timedOut` when an agent ran out of time.
- The analysis children (`Cast`, `Data`, `Outside`, `States`) each end `published` with `model/<kind>.json` in the shared data, or `checkFailed` with `failures/<kind>.md`, or `failed`.
- The build children (`Code`, `Paths`) each end `published` with `build/<kind>.json` (every file written, by path) in the shared data, or `checkFailed`, or `failed`.

## Departures (the engine)

- Intake and Report are agent states (Bash `cp`): handlers run in an isolate with no host files.
- The build children's files cross as a `{ path: content }` map down and a shared `build/<kind>.json` up; `Assemble` writes them back.
- The Clarify form's answer is one string field holding JSON text of `[{ id, answer, kind }]`: the engine's answer schemas are flat.
- The build children's rewritten outputs are optional: a state's first visit must change every required output (`checkOutputs`), and a later round is given the previous files.
- `CheckPaths` is a code leaf: the Paths check reads files at computed paths.
