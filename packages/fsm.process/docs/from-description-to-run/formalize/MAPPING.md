# MAPPING (Formalize)

The source is `DESIGN.md` beside this file: Formalize turns a written process into an `@statewalker/fsm.process` library in stages, each checked in code, with parallel children and a questions loop. The root process is `Formalize`; its six children are `Cast`, `Data`, `Outside`, `States` (the analyses) and `Code`, `Paths` (the build).

## Phases (fz6 hierarchy)

The root's stages are grouped in six phase composites, each with a description, an outcome and declared `outputs` its leaves write (validate O1; required ones checked when a leaf's event leaves the phase); an agent call inside a phase is shown the root's and the phase's description, outcome and inputs ("Where this state sits"), so the prompts do not restate them.

| source | state | kind |
| --- | --- | --- |
| "Intake", "Inventory" | `Formalize/Read` (`Intake`, `NumberLines`, `Inventory`): `source.md`; `source.lines.md`, `model/inventory.json` | a phase |
| "Analyse", "Gaps", "Clarify" | `Formalize/Model` (`Analyse`, `Gaps`, `Answerer`, `Owner`, `OwnerForm`, `Record`): `model/model.json`, `model/questions.json`, `model/answers.json`, all optional (a child's failure leaves them unwritten) | a phase, its loop inside |
| "Events", "Chart" | `Formalize/Draw` (`Events`, `Chart`, `ChartTexts`): `model/events.json`; the charts, `out/logs/residue.json`, `out/logs/chart-texts.json`, `processes` | a phase, entered at `Chart` on a send-back |
| "Build" | `Formalize/Make` (`Build`, `BuildPaths`, `BuildCode`, `Assemble`): `pathFiles`, `codeFiles` | a phase, entered at `BuildCode` for `toCode` |
| "Verify" | `Formalize/Prove` (`Check`, `Verify`): `out/logs/check/summary.txt`, `model/verify.json`, `verified` | a phase; its send-backs leave it for `Draw` or `Make` |
| "Report" | `Formalize/Finish` (`Measure`, `Report`, `Outcome`): `out/logs/code-size.json`, `out/logs/coverage.json`; `out/MAPPING.md`, `out/RESULT.md`, `exportedTo` | a phase |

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
| (coordinator, fz6 hierarchy) a child's agents see the spawning state; a question two stages ask is asked once | the engine shows each child's agents the spawning state (`Formalize › Model › Analyse`, `Formalize › Make › Build`) and the child's own description, which says its part of that state's outcome; `Analyse`, `Build` pass only `round` and, on a redo, `previous` (`{ result, reason }`), written by its `Prepare` to `previous.json` (paths `dedup`, `idle-role`, `rerun-touched`, their `files`); `Gaps` merges a question another stage asked (`merged`), `Record` answers both (path `dedup`, its `files`) | code |
| (fz6 hierarchy) a composite of the written library says what its states do together, and an agent prompt reads only declared inputs | `ChartTexts` `reword` for a composite (the root too) with no description or outcome, and for a prompt whose `read_data` sentence (or `vars.<name>`) names an instance variable neither the state nor an ancestor declares as input (path `hierarchy-lint`, its `route` and `files`) | code |
| (coordinator, fz7 tiers) every stage says which kind of model runs it and with which effort, in Formalize and in the libraries it writes | Formalize's agent states ask for `agent.tier` and `agent.effort`, inherited: the root `normal`/`medium`, `Read` `low`, `Intake` and `Check` `small` (`Check` `low`), `Owner` `big`, `Chart` `high`; the children's roots `normal`/`medium` (`Cast`, `Data`, `Outside`, `Paths`) and `big`/`high` (`States`, `Code`); no `agent.model` (DESIGN.md, "Models by stage"). In a written library `ChartTexts` `reword` for an agent state with no tier or effort, its own or inherited, and for any `agent.model` (path `tier-lint`, its `route` and `files`); `Measure` counts the agent states by tier and effort per process in `code-size.json` (`byTier`, `byEffort`) | code |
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
| (evaluation fz2/s1, finding 1 and 4) the chart's texts pass the skill's event lint before Build, and a text names a parameter, never its default ("1000 euros" while `financeThreshold` defaults to 1000) | `Formalize/ChartTexts`: its handler collects every chart's state keys, event texts, outcomes and parameter defaults into `out/logs/chart-texts.json`, its trigger runs `scripts/mapping.mjs`'s lints ported (one fact per event, an engine sender not worded as a role, an engine failure with no domain wording) and the default lint; `reword` back to `Chart`, one counter (`triesChart`) with Chart's validate check (path `chart-lint`, its `route` and `files`) | code: a trigger cannot read a file at a computed path |
| "Build, two children in parallel" (fz4: one after the other, the code built from the paths' fixtures) | `Formalize/Build` spawns `Paths` (when the round redoes the paths), then `Formalize/BuildCode` copies its files, writes the stand-in player (`lib/standins.ts`, `scripted/index.ts`) and spawns `Code` only for a residue (`out/logs/residue.json` not empty) and a round that redoes the code, else `skipped` (path `formalized`, its `children`; path `residue`; path `standin-player`) | children one after the other, joins |
| (fz4) the leaves' events as tables; code only for the residue | `Chart` writes every leaf's `events` as a CEL table, the agent prompts and `out/logs/residue.json`; `ChartTexts`' trigger refuses a leaf with no table and no residue entry, an agent table with no `event` output, untyped outputs, no `rounds` or no prompt; `Chart`'s check allows only the residue's `P1` (path `residue`, its `route`) | code |
| (fz4; fz3/s3 finding 1) a coded stand-in's data names only what the fixtures hold; a later round's build removes what the previous round wrote and no longer names | `Code/CheckCode` (`checked`, `revise` back to `WriteCode`, one counter with it: path `standin-player`, its `route`); `BuildCode` and `Assemble` remove stale files (path `unverified`, its `files`) | code |
| (fz4) the code's size and the paths' coverage, for Report | `Formalize/Measure` `measured`: `out/logs/code-size.json`, `out/logs/coverage.json` (path `formalized`, its `files`) | code |
| (fz5) forms worded from the run's data, fan-outs, composed files and a child's result in the chart, never code | `Chart` writes `${}` with `defaults`, `spawn` with its join in the rules, `write` (a child's `shared: true`); `ChartTexts`' trigger refuses a residue entry whose reason is a form showing run data and a `code` entry naming nothing beyond the table features (path `form-interp`, its `route`; path `fan-out`, its `children` and `files`), and a `set` nothing reads (path `set-unread`, its `route`) | code |
| (fz5) Code beside Paths when the residue has no stand-in | `Build` spawns `Code` beside `Paths` (`codeEarly`), `BuildCode` then `skipped` (path `residue`, its `route` and `vars`) | children in parallel, a join |
| (fz5) the coverage needs every passing path's trace | `Verify` declares `out/logs/check/*.trace.json`; `Measure` `failed` when a passing path has no trace, naming it (`untraced`; path `untraced`, its `route`; path `formalized`, its `files`) | code |
| (fz5) a decline after the approvals ending on an earlier refusal's end is asked | `Gaps` asks `gap:decline-after-approval:<state>` (that end, or one of its own; path `decline-after-approval`, its `files`) | code |
| (fz5) the engine's rounds paths written by code | `Paths/CheckPaths` writes `sendback-<state>` and `bound-<state>` and their rows (`when: { path }`) from the chart's `rounds` and a path through the state (path `rounds-generated`, its `files`) | code |
| (fz6) a decline is a mechanical path | `Paths/CheckPaths` writes `decline-<state>` per distinct end the root's `declined` rules lead to, covering every decline ending there (path `declines-generated`, its `files`) | code |
| (fz6) a form guarded on a field's value is re-asked by the engine | `Paths/CheckPaths` refuses paths with no `<State>:reask` route for such a form (path `declines-generated`: `reask-*` written after the send-back); `ChartTexts` refuses such a rule without a `message` | code |
| (fz6, s5 finding) a computed `shared[...]` or `files[...]` read only in `spawn` or `write` | `ChartTexts` `reword` (path `computed-read`, its `visits`); the engine's validate E1 | code |
| (fz6, s3 finding 1) a chart fault the paths' stage proved goes to Chart before Verify; a chart change keeping every route, ask and rule keeps the paths | `Build` `chartFault` → `Chart` (`chartFaults`, at most twice), `Build` keeps `build/paths.json` (path `chart-fault`, its `route`, `visits` and `children`) | a route, and code (`chartSignature`) |
| (fz6, the experiment) the same library with code in place of tables | start parameter `style` (`tables`, `code`): Chart writes events as `{ name: fact }` and lists every leaf as residue, `ChartTexts` checks that, Code writes a trigger per leaf, Paths writes the declines and rounds paths itself; `code-size.json` and `RESULT.md` name the style (path `code-style`; path `formalized`: `tables`) | a parameter read by the stages and the checks |
| (fz6, PERFORMANCE.md) the check runs once per round, outside the verdict | `Formalize/Check` (small tier, low effort, one foreground `check.sh` call, `CHECK_JOBS` paths at a time; after a chart-only fix the named paths first) `checked` → `Verify`, which only reads (path `formalized`, its `route`) | agent work, its files checked in code |
| (fz6) the paths' formalizer reads a brief, not the model | `Paths/Prepare` writes `model/brief.md` (ends, loops, person states, every chart's states, rules, asks, outputs) | code |
| (fz6) a required output another state also writes | `ChartTexts` `reword` (path `required-output`) | code |
| (fz7, fz6c/s1: Paths beside Code had no triggers and stubbed them) in code style the paths run on the code | `Build` spawns `Code` alone and returns `codeBuilt` (`pathsAfterCode`) → `BuildPaths`, which spawns `Paths` with Code's files (shared `build/code.json`) and the stand-in player among its inputs (`paths-c<n>`), `built` → `BuildCode` `skipped`; `chartFault`, `checkFailed`, `childFailed` as `Build`'s (paths `code-first`, `code-style`, their `route` and `vars`) | a route and a join |
| (fz7, fz6/s1: "resubmitted" held only for an edit differing from what was sent back) no condition the source does not state | `ListStates.md` asks a stricter reading (`states:condition:<State>`); `ChartTexts` `reword` for a rule comparing a form's answer with the `vars.<x>` its `defaults` pre-fill (`prefilled` in `chart-texts.json`; path `invented-condition`) | code |
| (fz7, fz6/s1: the repeat path got past a re-ask with a third answer) a person loop's repeat resubmits the pre-filled values unchanged | `Paths/CheckPaths` `revise` for a repeat path re-asking the edit state, never resubmitting its defaults' values, or giving answers not one per pinned visit (path `honest-repeat`, its `route` and `files`); `Verify.md`: such a re-ask is a chart fault | code |
| (fz7, fz6/s1: `Order:rejected`, an expert's answer, untaken) every event an answer decided is taken by a path | `Events.md`'s `answer` on a row, and `states:decline-after:`, `gap:decline-after-approval:`, `gap:no-decline:` for a decline; `Paths/CheckPaths` `revise` until a route takes each (path `answer-proof`); a decline so decided gets its own generated path (path `declines-generated`) | code |
| (fz7, fz6/s1: "person's state FillIn has no decline event") a decline row per person's state before the agent writes | `Formalize/Events`' handler seeds `declined` (`seeded: true`) where the model gives the decline's `to` | code |
| (fz7, fz6c/s1: a trigger returned `undefined` for a whitespace answer) a code-style form trigger never waits on an answered form | `WriteCode.md` (the re-ask event with its reason); `Code/CheckCode` `revise` for an `undefined` return outside a status test and for a value test with no self-loop | code |
| "Code: triggers, handlers, prompts and scripted stand-ins" | `Code/WriteCode` | agent work with Bash, checked, bounded |
| "Paths: `out/paths/*.json` and `out/fixtures/`" | `Paths/WritePaths`, `Paths/CheckPaths` | agent work, then a code check (`pathProblems`): it reads files at computed paths |
| (engine) the build children's files back into the root's `out/` | `Formalize/Assemble` | code (`codeFiles`, `pathFiles`) |
| "Verify. Run `checkScript out`" | `Formalize/Verify` | agent work with Bash, its verdict checked in code |
| "A failing path goes back to the stage at fault … At most three rounds" | `Verify` `toChart`, `toCode`, `toPaths`, `roundsOut` | routes (`verifyRounds`, `redo`) |
| (evaluation fz2/s1, finding 1) only lint lines with every path passing: the chart's texts are fixed in place, the code and the paths kept | `Verify` `toChart` with `textOnly`, `Chart` rewords, `ChartTexts` `kept` → `Verify` without `Build` (path `texts-only`, its `children` and `visits`) | a route (`textOnly`) |
| (evaluation fz2/s1, finding 2) `WriteCode.md` asks for `out/logs/validate.txt` among the files written | `WriteCode`'s check accepts it in `written`; `Build` gives a later round no log, so the child writes it afresh | code |
| (evaluation fz2/s1, finding 3) a question round reruns only the analyses its answers touch | `Analyse`: by id prefix (`cast:`, `data:`, `outside:`, `states:`), a `gap:` by the item it names (state, role, data, system, inventory item), else its type; `States` whenever another runs; the others keep their shared results; a `redoStates` stays States alone (path `rerun-touched`, its `children`) | code (`kindsTouched`) |
| (evaluation fz2/s1, finding 5; cost) Verify and Report read only what they need; the exported summary is current | `Verify` declares only `fsmCli`, `checkScript` and reads the summary and the failing paths' traces; `Report` reads `model/model.json`, `model/events.json`, `model/answers.json` (each answer with its `question`), `out/logs/chart-texts.json` and the summary, lints `MAPPING.md` and puts the lint's `MAPPING.md: ok` in the summary in place of the check's `MAPPING.md` lines (its check refuses a stale summary; path `formalized`, its `files`) | agent work, checked |
| "Report. Write `out/MAPPING.md` … then copy `out/` to `target`" | `Formalize/Report` | agent work with Bash (lint, export), checked, bounded |
| (engine) the two success ends | `Formalize/Outcome` | a decision on `verified` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the source cannot be read | `Intake` `failed` (path `missing-source`, its `route`) |
| a stage's output fails its check | `revise` back to the stage, the reason as `facts.reason` ("Check: …"); `checkFailed` on the third (`Inventory`, `Owner`, `Events`, `Chart` with `ChartTexts` (`reword`), `Verify`, `Report`, and in the children `ListRoles`, `ListData`, `ListSystems`, `ListStates`, `WriteCode`, `CheckCode`, `CheckPaths`); path `inventory-bound` |
| a child ends on its check's bound | its `Stopped` writes `failures/<kind>.md`; the join sends `checkFailed` naming the child and reason (paths `cast-bound`, `paths-bound`, their `files`) |
| an agent fails or runs out of time | `failed`, `timedOut` ends (a child's: `TimedOut`, then `childFailed`); path `child-fails` |
| questions still open after the third analysis round | `Gaps` `askLast` → `Answerer` → `Owner` or `OwnerForm` → `Record` `recordedLast` → `Events` (the answers put into `model/model.json`, no analysis after; path `last-round`, its `route` and `vars`) |
| a conflict question (`gap:conflict:*`) | never merged with another stage's question (path `dedup-conflict`, its `files`) |
| questions open, fewer than two rounds | `Gaps` `ask` → `Answerer` → `Owner` or `OwnerForm` → `Record` `recorded` → back to `Analyse` (loop, bounded at two rounds; path `two-rounds`, its `visits`) |
| a role a step names has no state | `Gaps` `redoStates` → `Analyse` (States alone) → `Gaps`, within the three analysis rounds (path `idle-role`); after them `Gaps` `checkFailed` |
| the owner's form names no open question | `OwnerForm` `unusable` back to `OwnerForm` with a note (path `person-declines`, its `forms`) |
| the expert declines the form | `OwnerForm` `declined` → `Record`: no answers, every open question recorded as `assume` with the formalizer's recommended choice, `by` `expert` (path `person-declines`, its `route`) |
| Verify finds a fault | `toChart` (then both build children; for lint lines alone, `textOnly`: `ChartTexts` `kept` back to `Verify`), `toCode`, `toPaths` (only that child), at most three rounds (path `verify-sendback`, its `children`), then `roundsOut` → `Report` → `unverified` (path `unverified`) |
| success | `Outcome` `formalized` after `verified` (path `formalized`) |

States carry `holds: { label, facts }` (DESIGN "States are facts"): the analysis children write it, the States check requires a label on every state and no two states in sequence with the same `holds`; events carry `observedOn` and, for a clock or a measure, `measure: { of, threshold }`.

## Cast

| role | states | sends |
| --- | --- | --- |
| caller (starts the run: `Formalize`) | (none: gives `source`, `target`, `fsmCli`, `checkScript`, `skillDir`, `ownerNotes`, `answerer`) | |
| formalizer | `Intake`, `Inventory`, `Analyse`, `Events`, `Chart`, `Build`, `BuildPaths`, `BuildCode`, `Verify`, `Report`, `ListRoles`, `ListData`, `ListSystems`, `ListStates`, `WriteCode`, `WritePaths` | `copied` (`Intake`), `written` (`WritePaths`) |
| owner | `Owner`, `OwnerForm` | `answered` (`OwnerForm`), `declined` (`OwnerForm`) |
| (check, decision, clock) | `Inventory`, `Owner`, `OwnerForm`, `Events`, `Chart`, `ChartTexts`, `Verify`, `Report`, `Gaps`, `Answerer`, `Outcome`, `ListRoles`, `ListData`, `ListSystems`, `ListStates`, `WriteCode`, `CheckCode`, `WritePaths`, `CheckPaths` | `listed`, `revise`, `checkFailed`, `answered` (`Owner`), `unusable`, `drawn`, `checked`, `kept`, `reword`, `verified`, `toChart`, `toCode`, `toPaths`, `roundsOut`, `reported`, `ask`, `askLast`, `settled`, `redoStates`, `checkFailed` (`Gaps`), `byAgent`, `byPerson`, `formalized`, `unverified` |
| (handler, join) | `NumberLines`, `Record`, `Assemble`, `Measure`, `Analyse`, `Build`, `BuildPaths`, `BuildCode`, `Prepare`, `Publish`, `Stopped`, `TimedOut` | `numbered`, `recorded`, `recordedLast`, `skipped` (`BuildCode`), `measured`, `assembled`, `analysed`, `built`, `codeBuilt` (`Build`), `childFailed`, `prepared`, `published`, `checkFailed` (`Stopped`) |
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
- `CheckPaths` is a code leaf: the Paths check reads files at computed paths. So is `ChartTexts`, for the chart's texts.
- Models by stage (`agent.tier`, `agent.effort`, inherited along the state path; the host maps tiers to models): `small` for `Intake` and `Check`; `normal` for `Inventory`, `ListRoles`, `ListData`, `ListSystems`, `Events`, `Chart`, `WritePaths`, `Verify`, `Report`; `big` for `ListStates`, `WriteCode`, `Owner`. Effort `low` for `Intake`, `Inventory`, `Check`; `high` for `ListStates`, `Chart`, `WriteCode`; `medium` for the rest (DESIGN.md, "Models by stage").
