# Evaluation: s9-formalizer (v2gen, export of the Formalize process)

**Total 10 / 24. C9: not run.** The run ended `checkFailed` before Make, Prove and Finish, so there are no paths, stand-ins, `MAPPING.md` or `RESULT.md`. The design itself is good, with one real routing defect. The check that stopped the run pointed at that defect, but gave the wrong reason and a fix that would not have cured it.

## How this was judged

- By reading only. No path, build or chart was run. One shell command, a file listing, was attempted at the start and refused; it changed nothing.
- Validation is the supplied `eval/validate.txt`: `valid: DesignPhaseInside, Formalize`, `exit 0` (`--strict`).
- Behaviour claims come from the chart and the engine source, and are marked "by reading".
- Besides the work folder, the run's raw engine log was read (`v2gen/s9-formalizer/home/runs/5e5a2cb8…`), because the exported history cuts records at about 200 characters.

`chart` below is `processes/Formalize/process.fsm.json`.

## Why the run stopped

The full last reason (raw root log, step 109):

> Check: processes/Formalize/process.fsm.json: ProveRules requires output designPhases, which DrawTopLevel also writes: on a route through it the agent may keep that value and the visit fails ("declared outputs did not change"); make it "required": false and check its value in the rule.

The brief says Validate refused the chart a third time. The history shows something different: Validate refused twice, and the first strike was Merge's.

| Step | Stage | Result | `triesDesign` |
| --- | --- | --- | --- |
| 66 | Merge | `stageFlat` in Design (and Write) sent back | 1 |
| 76 | Validate | `A2` warnings sent back (Write, Deliver, Abort) | 2 |
| 89 | Validate | **valid** | still 2 |
| 90 | GapReview | sends five phases back | still 2 |
| 109 | Validate | one new fault, made in the gap-review round | 3: `checkFailed` |

`valid` resets only `triesValidate` (`formalize.ts:516`), and GapReview's `sendBack` does not reset `triesDesign` either (`formalize.ts:540`). The new fault therefore got no repair round, although the library had just validated clean.

### The defect behind it

- `DrawTopLevel` writes `designPhases` as a list of phase **objects** (chart:2043).
- `ProveRules` writes `designPhases` as a list of **strings** (chart:3356). Variables are instance-wide (`docs/authoring.md:319`), so the second replaces the first.
- On a rule fault, `DesignEntry` evaluates `vars.designPhases.filter(p, p.id == vars.fault.phase)` (chart:1806), now over strings.
- An error in a rule's `set` makes the engine skip to the next rule (`event-tables.ts:1380-1382`). The next rule is `draw`, `"when": "true"` (chart:1810).
- Result, by reading: **a rule fault silently redraws the whole design from the top level** instead of mending the rule's phase. This breaks source line 44.
- The check's advice (`"required": false`) would leave the overwrite in place.
- Merge has a check for this (`merge.ts:275-281`), but its `typeOf` returns only `"array"` for both schemas (`merge.ts:29`), so it reported no seam (`logs/merge.json`: `"seams": []`).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | Strict validation is clean. No build was run or supplied, so the "both clean" needed for a 3 is not shown. |
| C2 | 0 | No `paths/`: none of the 7 minimum paths exists. |
| C3 | 2 | Every step, person, loop and end is drawn (table below). The rule-fault send-back does not go where the source says. No `MAPPING.md`. |
| C4 | 2 | Right primitives, sound hierarchy, fitting tiers. No stand-in for any agent state; proof verdicts are only the agent's own report. |
| C5 | 2 | Imperative descriptions, checkable outcomes, one fact per event. `DesignEntry`'s outcome, "A rule fault goes to the phase it names" (chart:1728), does not hold. |
| C6 | 2 | No code, bounded loops, spawn key fixed per visit (chart:2152). One variable name carries two shapes, which misroutes a rule fault. |
| C7 | 0 | Nothing to run twice. |
| C8 | 0 | The run gave up. 991 s of machine time (1047 s wall, 56 s waiting on the expert), 34 agent calls, 4 rework calls, $12.16; four Detail rounds, 19 `WritePhase` calls. |
| C9 | not run | No paths or stand-ins; this evaluation could not run commands. |

## Expectations

| Expectation | Result |
| --- | --- |
| Roles: owner by form, agents, tools as outside systems | Met. The tools are run by agent steps with `Bash`. |
| Phases Read to Report | Met. Model sits in `Read`; `Deliver` is Report; `Abort` is added for the failed end. |
| Data declared from phase to phase | Mostly. `designPhases` crosses phases outside the plan's contract. |
| Question loop, at most 3 rounds, then defaults | Met: `AskAgain`, `SettleByDefault` (chart:1464-1536). |
| Design once per phase, independent ones together | Met: spawned `DesignPhaseInside` children in dependency waves (chart:2150-2183). |
| Send-backs, 3 per step, then unverified | Counts and routes for design, each phase and writing (chart:3638-3660). The rule route then breaks on entry to Design. |
| Empty gap list skips questions; declined keeps default | Met (chart:910, chart:1453). |
| Ends verified, unverified, failed | Drawn. "Failed" is `inputsUnusable`, since the engine reserves `failed`. |
| Unverified still delivers library and report | Partly. A Prove or Write agent that fails its own check three times ends the run `checkFailed` with no report. |
| Rules as tables, stand-ins as data, tier and effort, no vendor model | Tables, tiers and efforts met. No stand-ins were made. |
| The 7 minimum paths | None. |

## C4 in detail

**Hierarchy.** The seven top composites are real phases with one purpose, each with a description and an outcome. Their outputs are written by leaves inside (the strict validator accepts them). `ReadSource`, `DesignTopDown`, `WriteFiles` and `Report` group real stages. Shared rules sit in descriptions, for example Write's "never program code" (chart:2283), so prompts stay short.

**Context gap.** `WriteLibrary` must write charts for an engine whose format it is never shown. The run's own note says so: "Write is not handed `engineCli`, so its agents have no declared way to the engine's chart format and examples" (`logs/merge.json`, notes.Write). In real use this would probably cost send-backs at validation.

**Self-reported proof.** `valid` tests `validateExit == 0` as claimed by the agent (chart:3213); no tool output is kept as a file. `ProveRules` checks phase ids against a list the same agent returns (chart:3418), so that test proves little.

**Tier and effort**, own or inherited. All fit the work, and no vendor model is named.

| Agent state | Tier | Effort |
| --- | --- | --- |
| CopySource | small | low |
| ListItems | normal | medium |
| ModelProcess | big | high |
| WriteQuestions | normal | medium |
| CheckAnswers | normal | medium |
| DrawTopLevel | big | high |
| DrawPhaseInside (child) | big | high |
| JoinPhases | big | high |
| WriteLibrary | big | high |
| WritePaths | normal | medium |
| ValidateLibrary | small | low |
| ProveRoutes | normal | medium |
| ProveRules | normal | high |
| ProveDataPaths | small | low |
| CheckCoverage | normal | medium |
| MeasureLibrary | small | low |
| WriteReport | normal | medium |
| CopyToTarget | small | low |
| ReportFailure | normal | low |

**"Where this state sits".** The generated library never ran, so it has no prompt to quote. As a stand-in, this is from Formalize's own last Validate call (`agent.Validate.3.json`); it shows the mechanism, not this library's context:

> - Inside Formalize › Draw — Design the library top-down: plan its workflows, lifecycles and phases with their contracts and seams, detail every phase in parallel (one Detail child each: its states, events and prompts), merge the fragments by code with the seam and contract checks, validate and lint the library, then review it once for missing interactions; a fault goes back to the phases at fault alone.

**Path checks.** There are none to judge.

## Does the library honour each expert answer?

15 of 16 are honoured in the chart. One is drawn but broken in effect. None was replaced by the form's default, including the four where the expert chose differently from it (marked *).

| Answer | Honoured |
| --- | --- |
| data:work-folder | Yes: `CopySource`, `mktemp`, never the target |
| data:default-loop-limit | Yes: parameter `defaultLoopLimit`, 3; prompts record each use |
| outside:engine-validate-build-step | Yes: `ValidateLibrary` opens Prove |
| states:decline-form | Yes: every asked question must be `declined` (chart:1450) |
| states:contradiction | Yes: marked `open`, asked again, then defaulted |
| states:condition:DrawTopLevel | Yes: a guide; the rule sets no maximum |
| states:fault:JoinPhases | Yes: `unjoined` returns to `JoinPhases` |
| states:bound:JoinPhases | Yes: `designJoinLimit` 4, counted over the whole run |
| states:validate:ProveDataPaths * | Yes: before routes; a refusal is a data fault, to the writing |
| states:tools:ProveDataPaths * | Yes: checked in `CopySource`; later `unusable` goes to Abort |
| states:route-fault | **Broken in part**: a route fault restarts at the top level as asked, but a rule fault does too, not "to the rule's phase" |
| states:count:SendBackFault | Yes: separate counts for design, each phase and writing |
| states:unproven:ChooseEnd * | Yes: `pathMissing` goes to the writing, then unverified |
| gap:conflict:I33+I34 | Yes: independent phases together, dependent ones after |
| gap:conflict:I51+I55 | Yes: an unshown item prevents `verified` (chart:3952) |
| states:unjoined * | Yes: `writtenUnproven` goes to Deliver; the report must say "not proven" |

## Top three changes to Formalize

1. **Reset the design counter when the merged library validates clean.** File: `formalize/processes/Formalize/triggers/formalize.ts`. Add `triesDesign: 0` to the `valid` result (line 516) and to GapReview's `sendBack` (line 540). The gap round is already limited to one, so this stays bounded. This run would have had two more rounds for a one-output fault.
2. **Make Merge catch one variable name with two shapes.** File: `formalize/processes/Formalize/lib/merge.ts`. Compare array items and object properties, not only `schema.type` (lines 29 and 275-281). Reword the message in `formalize.ts:297`: when the types differ, say to rename the output, not to make it optional. The fault would then surface as a seam with a fix that works.
3. **Keep off-contract variables from colliding, and act on the phases' notes.** File: `formalize/processes/Detail/prompts/WritePhase.md`: a variable outside the plan's contract is prefixed with the phase's id, as the prompt already asks for `constants`. File: `formalize/processes/Formalize/prompts/GapReview.md`: read `notes` in `merge.json` and turn each unmet need into work. That would have caught the missing chart format in Write.

## Findings

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill | high | The design counter survives a clean validation, so the gap review's own round had no repair budget. | `formalize.ts:516, 540`: reset `triesDesign`. |
| skill | high | `designPhases` has two shapes; Merge sees only "array", and the later check suggests a fix that keeps the overwrite. | `merge.ts:29, 275-281` and the message at `formalize.ts:297`. |
| skill | high | `reference/tables.md` says an output another state also writes becomes `"required": false`. It does not say that variables are instance-wide or that a different meaning needs a different name. | `reference/tables.md`, "Required outputs": add both. |
| skill | medium | Write's agents are not told the engine's chart format; the phase noted it and nothing acted on it. | `GapReview.md`: act on `notes`. `Plan.md`: a phase writing files for an outside tool is handed that tool's path or format. |
| skill | medium | A failed Draw delivers nothing: no report, no list of what is missing. The files had to be staged by hand. | `formalize/processes/Formalize/process.fsm.json`: route Draw's `checkFailed` through a short report and export. |
| skill | low | Two questions asked the same thing (when to validate); the expert wrote "This is the same choice as in outside:engine-validate-build-step". Two `gap:conflict` questions already contained their answer and ended in ".?". | `formalize.ts`, Gaps: merge questions about the same step, and word conflicts as questions. |
| engine | medium | An error in a rule's `set` silently falls through to the next rule, so a catch-all hides it. | `src/definitions/event-tables.ts:1380`: record the error in the step, or fail when `when` held but `set` failed. |
| engine | medium | `validate --strict` accepts one variable declared as a list of objects in one state and a list of strings in another. | Validator: warn on incompatible schemas for one variable name. |

There is no `LOG.md`, so there are no `FRICTION:` lines to quote; the phases' notes in `logs/merge.json` are used instead.
