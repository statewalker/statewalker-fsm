# RESULT (Formalize)

Formalize is `DESIGN.md` converted with the skill `fsm-process-from-description`: a root process `Formalize` and six kinds of children (`Cast`, `Data`, `Outside`, `States`, `Detail`, `Paths`); the libraries it writes are CEL tables only (v1 final), each agent stage followed by a code check that sends the work back with `facts.reason` and ends `checkFailed` on the third failure. `MAPPING.md` maps each stage of DESIGN.md; `LOG.md` holds every action.

## Check

`cli validate --strict processes`: `valid: Cast, Data, Detail, Formalize, Outside, Paths, States`, no warning (the data-scope rules D1–D5, X1–X3 included). `check.sh .` (scripted stand-ins, `logs/check/summary.txt`):

```
validate: ok; build: ok
routes: ok (Cast 9 pairs, 3 covering routes; Data 9 pairs, 3 covering routes; Detail 9 pairs, 3 covering routes; Formalize 87 pairs, 27 covering routes; Outside 9 pairs, 3 covering routes; Paths 14 pairs, 5 covering routes; States 9 pairs, 3 covering routes; 17 ms)
cases: ok (1 table leaves, 426 cases, 0 from cases.json; 117 ms)
  paths-needed: 59 crossings, 27 covered, 32 no path checks; keep 9 of 53 paths: check-timeout, contested-lint, decline-after-approval, dedup-conflict, detail-fails, formalized, gap-sendback, real-s1, real-s3
  branches: 0 decision branches, 0 taken by a path
PASS       ancestor-inputs (formalized)
PASS       case-unproved (formalized)
PASS       cast-bound (checkFailed)
PASS       chart-fault (formalized)
PASS       chart-lint (formalized)
PASS       check-timeout (unverified)
PASS       child-fails (childFailed)
PASS       computed-read (formalized)
PASS       contested-lint (formalized)
PASS       decline-after-approval (formalized)
PASS       decline-asked-once (formalized)
PASS       dedup-conflict (formalized)
PASS       dedup-open (formalized)
PASS       dedup-options (formalized)
PASS       dedup (formalized)
PASS       detail-fails (unverified)
PASS       fan-out (formalized)
PASS       form-interp (formalized)
PASS       formalized (formalized)
PASS       gap-sendback (formalized)
PASS       hierarchy-lint (formalized)
PASS       hierarchy-outputs (formalized)
PASS       idle-role (formalized)
PASS       invented-condition (formalized)
PASS       inventory-bound (checkFailed)
PASS       last-round (formalized)
PASS       layers-case (formalized)
PASS       layers-rounds-out (unverified)
PASS       layers-route (formalized)
PASS       layers-validate (formalized)
PASS       lifecycle-tracked (formalized)
PASS       missing-source (failed)
PASS       one-phase (formalized)
PASS       paths-bound (unverified)
PASS       paths-timeout (unverified)
PASS       person-declines (formalized)
PASS       person (formalized)
PASS       plan-undriven (formalized)
PASS       required-output (formalized)
PASS       rerun-touched (formalized)
PASS       residue (formalized)
PASS       seam-one-phase (formalized)
PASS       set-unread (formalized)
PASS       smoke-fails (formalized)
PASS       stage-composite (formalized)
PASS       stale-reason (formalized)
PASS       strict-condition (formalized)
PASS       tier-lint (formalized)
PASS       two-phases (formalized)
PASS       two-rounds (formalized)
PASS       unbounded-loop (formalized)
```

v1.1 (static verification): no `AMBIGUOUS`, lint or `REPLAY` line (after `check.sh . scripted real-s1 real-s3`: both PASS); `check.sh --mapping .` prints `MAPPING.md: ok`. The libraries Formalize writes are now proved by `check.sh --static --smoke` (Check), read by Verify in code; this check of Formalize itself still runs its scripted paths, since its own stand-ins are code.

## Paths

| path | source (fixture) | end | what it shows |
| --- | --- | --- | --- |
| `formalized` | `sample.md` | `formalized` | one question round by the Owner agent; fz8: Plan one phase, one Detail child (`root.6`) revised once inside (a fact joining two facts), Merge, Validate `single` (one workflow, one phase, no seams: no GapReview, v1 final); every leaf a table, no departure, the player and `standins.json` written, `size.json` counts the tables, `coverage.json` names `real-leave` |
| `plan-undriven` | `undriven.md` | `formalized` | fz8: the plan's lifecycle `RequestStatus` has no driver; Plan `revise`, the second plan marks it `becomes: "data"` |
| `two-phases` | `phases.md` | `formalized` | fz8: two phases (`Approval`, `Booking`), two Detail children at once, Merge assembles a root with both composites and the route `Approval` `approved` → `Booking`; no seam, `model/events.json` rows tagged with their phase |
| `seam-one-phase` | `seam.md` | `formalized` | fz8: Booking reads `vars.dates`, which its contract does not give; Merge `sendBack` to Booking alone (round 2), Approval kept (round 1), three Detail children in all |
| `gap-sendback` | `gap.md` | `formalized` | fz8: the gap review finds the head's decline missing in Booking; `GapReview` `sendBack`, Booking alone detailed again, then `Validate` `checked` straight to Build (`gapRounds` 1) |
| `one-phase` | `abandoned.md` | `formalized` | fz8: one phase, its state the root; the lead's decline is named `abandoned` and counted as a decline by its `when` (`forms.review.status == "declined"`) |
| `detail-fails` | `detail-fails.md` | `childFailed` | fz8: the Booking child's agent fails; Detail ends `childFailed`, no Merge |
| `hierarchy-outputs` | `flat.md` | `formalized` | fz8 (fz6/s5 findings 1, 2): the root declares no outputs and the Task child's root does not declare its `task` parameter; Validate `sendBack`, the second fragment declares both |
| `stage-composite` | `stages.md` | `formalized` | fz8 (fz6/s5 finding 1): the source's review stage (Draft, Review) is left flat; Merge `sendBack` (`stageFlat`), the second fragment groups it in `ReviewStage` |
| `two-rounds` | `two-rounds.md` | `formalized` | the questions loop twice (a new role, then its state's missing decline), then settles at the two-round bound |
| `person` | `sample.md`, `answerer: person` | `formalized` | the form's message (id, item, the source's quote, the default), answered as `[{ id, answer, kind }]`; `by: expert`, `kind: fact` in answers.json and RESULT.md |
| `invented-condition` | `invented.md` | `formalized` | fz7: the first chart's Review rule requires `forms.review.value.reason != vars.reason`, which its `defaults` pre-fill; ChartTexts `reword`, the second chart drops the comparison and keeps the defaults |
| `person-declines` | `sample.md`, `answerer: person` | `formalized` | an unusable answer re-asks; the decline assumes for all (`kind: assume`, `by: expert`) |
| `missing-source` | `missing.md` | `failed` | Intake cannot read the source |
| `inventory-bound` | `quoted.md` | `checkFailed` | Inventory's check fails three times (typographic quotes copied as straight ones) |
| `cast-bound` | `anyone.md` | `checkFailed` | a child's bound: Cast keeps two starting roles; the join names it and its reason (`failures/cast.md`) |
| `child-fails` | `unreadable.md` | `childFailed` | the States child's agent fails |
| `dedup` | `dedup.md` | `formalized` | a question the Cast child and Gaps both ask is asked once and answered for both; Cast's round 1 has no `previous.json`, its round 2 one with its result and reason; the Paths child gets none; fz8 (small fixes): RESULT.md lists them in one row (`cast:head-declines (also gap:no-decline:HeadApproval)`) |
| `paths-bound` | `cases-bound.md` | `unverified` | v1.1: the cases' writer never gives the case: CheckCases' bound, `Build` `checkFailed` → `BuildFailed`, the work exported (`## Stage failures`) |
| `unbounded-loop` | `unbounded.md` | `formalized` | a send-back loop through the lead with `bound: null` passes the States check; no `gap:unbounded` question; Paths writes twice, exit and repeat, no bound path; MAPPING.md says "no limit" (evaluation fz1/s1, finding 1) |
| `idle-role` | `idle-role.md` | `formalized` | States folds the head's step into the lead's, so the department head has no state; Gaps sends States back alone (`redoStates`, the reason naming the role, item I15 and its quote in the child's `previous.json`), no idle-role question; then the usual question round (finding 3) |
| `chart-lint` | `chart-lint.md` | `formalized` | the chart's first event text names the default of `hoursLimit` (1000); `ChartTexts` sends it back (`reword`), the second chart names the parameter, then Build (fz2/s1, findings 1 and 4) |
| `rerun-touched` | `dedup.md`, `answerer: person` | `formalized` | the expert answers `cast:head-declines` alone: round 2 reruns Cast and States, Data and Outside keep their round-1 results; the answer keeps its question's text (finding 3) |
| `residue` | `residue.md` | `formalized` | v1 final: a cross-collection rule (no two requests of one employee overlap): the first Detail lists `Review` as residue kind `rule`, Validate refuses it (tables only); the second records a `departure` (`routes: true`, the table keeps the source's nearest reading); `Validate` `departures` → Gaps asks `gap:departure:Leave/Review`, the answer recorded, a new plan; no trigger written; RESULT.md lists it under `## Departures` |
| `dedup-conflict` | `conflict.md` | `formalized` | fz4: States' conflict `gap:conflict:I11+I15` and Cast's `cast:head-first` share an item and roles, and are both asked (never merged) |
| `last-round` | `last-round.md` | `formalized` | fz4: Cast asks a new question every round; after the third analysis round Gaps asks once more (`askLast`), `Record` `recordedLast` puts the answers into the model and goes to Events |
| `form-interp` | `shows.md` | `formalized` | fz5: the first chart lists the lead's form as residue because it shows the request; Validate refuses it (a form showing run data is `${}` and `defaults`), the second words the form with `${}`, no residue |
| `fan-out` | `fanout.md` | `formalized` | fz5: a `spawn` per open task joined in the rules, a child `Task` handing its line back with `write` (`shared: true`), the parent composing its file with `write`: no residue, Code skipped, `code-size.json` counting the spawn and the writes |
| `set-unread` | `mood.md` | `formalized` | fz5: Chart's first chart sets `mood`, which nothing reads; `ChartTexts` sends it back, the second drops the set |
| `decline-after-approval` | `confirm.md` | `formalized` | fz5: the employee confirms the booked dates last, a decline there ending `closed` as the lead's refusal does; Gaps asks `gap:decline-after-approval:Confirm` (and no such question for the lead's or the head's own steps) |
| `decline-asked-once` | `confirm-asked.md` | `formalized` | v1 final (fz8/s1): States asks `states:decline-after:Confirm` itself; Gaps asks no `gap:decline-after-approval:Confirm` beside it |
| `computed-read` | `computed.md` | `formalized` | fz6: the first chart's agent rule reads `shared["cover/" + vars.task + ".md"]`; `ChartTexts` `reword`, the second chart drops it |
| `required-output` | `shared-output.md` | `formalized` | fz6: both agent states require `items`; `ChartTexts` `reword` ("declared outputs did not change"), the second chart makes it `"required": false` |
| `chart-fault` | `chart-fault.md` | `formalized` | the cases' writer finds the chart wrong: `Build` `chartFault` → Slice, Detail again, then Check, `toPaths` again and the case written |
| `tier-lint` | `model.md` | `formalized` | fz7 (tiers): the first chart pins the agent states to `agent.model` with no tier or effort; `ChartTexts` `reword`, the second puts `normal`/`medium` on the root, inherited by both agent states (`size.json`: `byTier`, `byEffort`) |
| `hierarchy-lint` | `hierarchy.md` | `formalized` | fz6 (hierarchy): the first chart groups the leaves in a composite `Handle` with no description or outcome, and its agent prompts read `teamSize`, which no state declares as an input; `ChartTexts` `reword`, the second chart gives `Handle` a description, an outcome, `teamSize` as an input and `items` as an output |
| `dedup-options` | `dedup-options.md` | `formalized` | fz8 (small fixes, fz6/s3 finding 2): Cast and Data each ask two questions about the employee's item I1; one pair shares only the main actor (the starting role), the other also two words but other options: the four are asked apart (no `mergedWith`) |
| `dedup-open` | `dedup-open.md` | `formalized` | fz8 (small fixes): Cast's and Data's questions on the head's refusal have the same options and are merged; the expert's answer names neither option, so `data:head-refusal` stays open and the second form asks it alone (`OwnerForm` twice, `Analyse` three times) |
| `ancestor-inputs` | `ancestor.md` | `formalized` | fz8 (small fixes, fz6/s3 finding 5): the root declares `dates`, Draft does not; Draft's only stand-in row keys on `dates`, and the library's player (`ancestorInputs`) reads it from "Where this state sits" (the generated library is not run by the scripted Check: the player itself was tried by hand, LOG.md) |
| `layers-validate` | `rule-typo.md` | `formalized` | v1.1: `check.sh --static` after the first valid library finds a rule holding for no input (`ERROR RULE NO CASE Leave/Review`); `Validate` `sendBack` to its phase, the next round clean |
| `layers-route` | `route-fault.md` | `formalized` | v1.1: the static check finds `ERROR REACH UNREACHABLE Leave/Booked`; `Verify` (code) `toChart` to Draw, the next round clean |
| `layers-rounds-out` | `route-fault-again.md` | `unverified` | v1.1: the same reach fault every round over an unchanged library: `Verify` `roundsOut`, RESULT.md quotes the error |
| `layers-case` | `case-needed.md` | `formalized` | v1.1: a cross-field rule needs a hand case: `Verify` `toPaths`, Build spawns Paths (`WriteCases` writes `out/processes/cases.json`), the next check clean |
| `check-timeout` | `deadline.md`, `checkDeadline: $NOW` | `unverified` | v1 final: the check runs past its deadline: `Check` `deadlinePassed` → `CheckTimedOut` `outOfTime` → Measure, Report (`## Unverified`: the check ran out of time), the summary marked `CHECK TIMED OUT`; Verify never runs |
| `lifecycle-tracked` | `tracked.md` | `formalized` | v1 final (fz8/s1): Plan's tracked lifecycle with no `variable` is refused (`Plan:revise`); tracked in `status`, the merge refuses it until a driving step writes it (`lifecycleUnwritten`, `Merge:sendBack`); one phase and no seams, so `Validate:single` (no GapReview) |
| `case-unproved` | `case-unproved.md` | `formalized` | v1.1: a rule still unproved after its hand case is recorded, not sent back: RESULT.md `## Contested checks` |
| `smoke-fails` | `smoke-fails.md` | `formalized` | v1.1: the smoke path does not end once: `Verify` `toChart`, the next round clean |
| `paths-timeout` | `paths-timeout.md` | `unverified` | v1.1: WriteCases past its deadline; TimedOut, Salvage, CheckCases with what was kept; Build `built` with a stage failure |
| `stale-reason` | `stale-reason.md` | `formalized` | v1.1 (v1/s2): a Validate send-back, then a chart fault; Slice gives the chart fault's reason, not the stale one |
| `contested-lint` | `contest.md` | `formalized` | v1.1: the phase contests an advisory lint with a reason; it is recorded, not sent back (`## Contested checks`) |
| `real-s1`, `real-s3` | the s1 and s3 `source.md` | `formalized` (expected) | for the real agent only; dry runs below |

The sample source (`processes/Formalize/scripted/sources.json`, written to `$FIXTURES/sources/` by `fixtures/setup.sh`) is a leave request: the request's lifecycle (pending, signed by the lead, approved, booked; expired when nobody reviews it within two days) driven by a two-step approval workflow (lead, then head), with one agent step (a coverage note) and one send-back. Each variant adds one line that its stand-ins key on.

## Real paths (step 5b)

`real-s1.json` and `real-s3.json`: `answerer: person` (the questions go to an expert agent outside the run, through the Clarify form, driven with `cli start`/`inspect`/`answer`); plain start parameters in `real-s1.params.json` and `real-s3.params.json`. Their `answers` decline the form twice, so an unattended `check.sh <work> claude real-s1` assumes for all. Checks: the route through every stage, `model/inventory.json` holding `processes`, `model/events.json` holding `observedOn`, `model/answers.json` an expert's answer, `out/MAPPING.md` with `## Cast` and `## Goals`, `out/logs/check/summary.txt` with `PASS`, `out/logs/mapping.txt` `MAPPING.md: ok`, `verified: true`.

Dry runs (`check.sh . scripted real-s1`, `real-s3`): both PASS (`formalized`). The stand-ins cannot read host files, so for a source outside their table Intake plays the sample: the dry run proves the wiring and the parameters, not the real sources' content. By hand, in a fresh copy of the skill's example: Intake's `cp`/`cmp`, Chart's `cli validate out/processes`, Verify's `check.sh out` (23 s, all PASS), Report's `check.sh --mapping out` and export `cp -R out/. <target>`, each once. Not run with the real agent (as asked).

## Departures from DESIGN.md

- **Intake and Report are agent states** (Bash `cp`), not code: handlers run in an isolate with no host files.
- **Files cross to and from the build children as maps**: a `files` parameter down, a shared `build/<kind>.json` up, each agent returning `written`; `Assemble` writes them back into `out/`.
- **The States shape gains `next: [{ when, to }]`, `reads` and `conflicts`**: Gaps needs routes and a decision's condition, which DESIGN's shape lacks.
- **`holds` is `{ label, facts }`, events carry `observedOn` and `measure`** (DESIGN's "States are facts", as refined); the States check requires a label and no two states in sequence with the same `holds`, the Events check `observedOn` and, for a clock or a measure, what it measures, its threshold and a `(clock)`/`(check)` sender.
- **The Clarify form's answer is JSON text in one string field** (`answers`), because the engine's answer schemas are flat (string, number, integer, boolean): `[{ "id", "answer", "kind": "fact" | "assume" }]`. An id left out is `assume` with the formalizer's recommended choice; a decline assumes for all and goes on to Record (DESIGN: "answers or declines each").
- **Each answer records `kind` and `by`** (`expert` from the form, `owner agent` otherwise); Report's check requires every answer in RESULT.md.
- **Chart's check** accepts only P1 and A3 on the first visit, the code-owned codes once code exists (a revisit from Verify).
- **Verify leaves the lint lines on `MAPPING.md`** to Report, which writes it and must reach `MAPPING.md: ok`.
- **The Paths child's check is a code leaf** (`CheckPaths`, handler plus trigger): it reads path files at computed paths, which a trigger cannot watch.
- **Rewritten outputs of the build children are optional**: the engine wants every required output changed on a state's first visit (src/core/instance.ts `checkOutputs`), and a later round is given the previous files.
- **Agent timeouts are leaf `timeout`s** (Plan, GapReview 30m; Verify 45m; Check 30m, its `timedOut` and `deadlinePassed` going to `CheckTimedOut` and Report; Validate 10m; the others 20m), so `timedOut` is an end elsewhere; a child's `timedOut` goes to its `TimedOut` leaf, which fails it.

- **After evaluation fz1/s1** (three faults): a loop through a person, or one an answer says has no limit, may have `bound: null` (States check, Gaps, CheckPaths, the prompts; a loop no person can leave keeps its bound, and no question pre-assumes a number); CheckPaths requires a `loop:<item>:repeat` path for each loop through a person; a role a step names but no state has sends States back from Gaps (`redoStates`, a round within the three analysis rounds, `checkFailed` after them), and the idle-role question's default keeps the role.
- **After evaluation fz2/s1** (iteration fz3): the chart's texts are linted before Build in a code step `ChartTexts` (the skill's event lint, ported, and a lint for a parameter's default named in a text), and a Verify with lint lines alone sends Chart back to reword in place (`textOnly`), the code and the paths kept; WriteCode's check accepts `out/logs/validate.txt` in `written`; a question round reruns only the analyses its answers touch, States always with them; Verify and Report read less (Report the charts' keys from `out/logs/chart-texts.json`, never the code) and Report makes the exported summary current; cheaper models for Intake (Haiku) and for Inventory, Cast, Data, Outside, Events, Verify and Report (Sonnet). Not yet measured on a real run.
- **Each child sees the spawning state** (fz6, hierarchy; earlier a hand-passed `context` parameter with constants copied from the chart): the engine shows a child's agents the spawning state and the root; the child's description says its part; its parameters are `round` and, on a redo, `previous`. Gaps merges duplicate questions across stages.
- **Tiers and effort** (fz7): every agent state asks for `agent.tier` and `agent.effort`, inherited from the root or a phase (Formalize: root `normal`/`medium`, five overrides; the children: on their roots), never a vendor's `agent.model`; the same is required of the libraries Formalize writes (ChartTexts) and counted by Measure. The models are today's through the claude preset's mapping (small Haiku, normal Sonnet, big Opus).
- **Phases** (fz6, hierarchy): the root's stages sit in six phase composites (Read, Model, Draw, Make, Prove, Finish), each with a description, an outcome and declared outputs; the root declares the run's settings as inputs, so the prompts read them from "Where this state sits".

- **After the engine's events tables** (iteration fz4): the libraries Formalize writes have a CEL events table on every leaf a table can express, the agent prompts written by Chart, and code only for the residue (`out/logs/residue.json`: kinds `rule`, `built`, `code`, `standin`); Build runs Paths before Code (`BuildCode`), and skips Code when the residue is empty; agent stand-ins are rows (`scripted/standins.json`) played by the skill's fixed player (`scripts/standins.ts`, copied with a generated `scripted/index.ts`); `Measure` writes `code-size.json` and `coverage.json`; Gaps asks a last round instead of assuming and never merges a conflict; check.sh stops a path waiting on an answered-out form. A hand trial of the new prompts on s1 (Chart, WritePaths, WriteCode through `claude -p`, outside the engine): every leaf a table, four form states residue `code` (their forms show the request), 32 lines of handler code against fz3's 115 in triggers, handlers and stand-ins, 14 paths all passing (LOG.md, fz4).

- **After the engine's table features** (iteration fz5): no generated code where a table reaches: forms worded with `${}` and `defaults`, fan-outs with `spawn` joined in the rules, files and a child's result with `write`; residue only for a cross-collection rule, a structure built step by step, a whole simulated world, or a computation or call no CEL expression gives; a `set` nothing reads refused; Code beside Paths (no stand-in residue) or skipped (no residue); the rounds paths written by `CheckPaths`' code; Measure fails a passing path with no trace; Gaps asks a decline after the approvals. Hand trial on s1: Chart and WritePaths through `claude -p`, no residue, 0 lines of code, 17 paths all passing, $1.33 for Events, Chart and WritePaths (LOG.md, fz5).

- **After the fz5 evaluations and PERFORMANCE.md** (iteration fz6): Chart and WritePaths on Sonnet; the check run once per round by a Haiku `Check` state (the CLI host has no command job, so a code state cannot run it), `check.sh` running `CHECK_JOBS` paths at a time with the CLI bundled once, and reporting a run stalled on an answered form no rule took; Verify reads only. Fewer paths: declines generated per distinct end, one `bound-*` per process, `sendback-*` per distinct agent-state shape (with `visits`), the repeat being the twice path, a re-ask path required for a guarded form. ChartTexts refuses a computed `shared`/`files` read in a rule (and the engine's validate, E1), a guarded form rule without a `message`, and a required agent output another state also writes. `chartFault` from Paths to Chart before Verify, the paths kept when the chart's routes, asks and rules did not change. Prompts carry the engine facts and `model/brief.md`. Start parameter `style` (`tables`, `code`) for the experiment. Hand trial: LOG.md (fz6).
- **The user's rule on models** (iteration fz7, tiers): Formalize's stages and the libraries it writes name a tier and an effort per agent state, inherited, never a model; ChartTexts refuses a written agent state with neither and any `agent.model` (path `tier-lint`); `code-size.json` counts agent states by tier and effort; the evaluator judges under C4 whether they fit the work. DESIGN.md's "Models by stage" lists a smaller tier each stage could later take.
- **After the fz6 controlled comparison** (fz7, fixes from fz6): in code style Code runs before Paths (`BuildPaths`), and Paths runs its checks on Code's files; no rule compares a form's answer with what its defaults pre-filled; a person loop's repeat resubmits those values unchanged; every event an expert's answer decided is on some path; Events starts from a seeded decline per person's state; a code-style form trigger never waits on an answered form; agents' scratch files stay in `./.scratch/`.
- **Top-down design** (iteration fz8): Draw is Plan (the workflows, lifecycles, phases, contracts and seams, checked in code), Slice, Detail (a child `Detail` per phase, run in parallel, keyed `phase-<id>-v<visit>`, redoing only the phases sent back), Merge (code: the fragments assembled and the seams and contracts checked), Validate (`cli validate`, with the old Chart and ChartTexts lints run in code) and GapReview (once). The Events, Chart and ChartTexts states are gone; their checks live in `lib/checks.ts` and the triggers. The root's outputs are the plan's, else those of the phases that end the run. Start parameter `grouping` (`phases`, `deep`) for the user's grouping experiment. Hand trial: LOG.md (fz8).

- **Tables only** (v1 final, the coordinator): no code generation. The `style` parameter, the Code child, `BuildCode`, `BuildPaths` and the residue kinds `rule`, `built`, `code`, `standin` are gone; what a table cannot express is a `departure` (the reading the table keeps, its reason), listed under `## Departures` and asked in Gaps when it changes a route (`Validate` `departures`). `size.json` replaces `code-size.json` (table leaves, rules, interpolations, spawns, writes). Robustness after fz7c/s1 (a code-style run timed out after 65 minutes with no form open): `check.sh` stops a run waiting on nothing (`trace.mjs waits`) and puts the inspect lines in the summary; Check runs `check.sh` in the background and polls `exit.txt`; past `checkDeadline` or its timeout `CheckTimedOut` reports what the run has; Verify's check refuses "no defect found" and a non-chart fault when every path stopped in one state, and stops a repeated send-back with no change as `unverified`. After fz8/s1 and fz7/s5: one question for a late decline, no GapReview for one workflow in one phase, a tracked lifecycle tracked in a variable its driving steps write, a child's parameters what its agents need, path hygiene (LOG.md, "v1 final (tables only)").

## Assumptions and untested

- Every scripted answer is a stand-in's (`Owner` assumes; `person` paths answer by script).
- Untested: `timedOut` (no stand-in runs long; no path shortens a 20-minute leaf), `failed` of every agent but Intake and ListStates, Owner's and Report's and Verify's own check bounds, a `revise` of the analysis children, the chart's validator `revise`, a route `toChart` (not texts only) followed by a pass, whether the cheaper models keep the quality (the next real run on s1 and s3 measures it), Gaps' `checkFailed` after three rounds with a role still omitted (seen once, by a stand-in that forgot its fix, before that stand-in kept its previous result), and every real agent state. The real runs on s1 and s3 are the next step. v1 final: the departures question, the background Check and its deadline, the waits-on-nothing stop and Verify's structural rule are tried only scripted (the stop also on the tiny fixture library with the real engine); `check.sh`'s quiet-tick test asks `trace.mjs waits` every 12 ticks, so a run waiting on nothing stops in about 12 s, not 6. fz4: the player is tried in the engine on a copy of the `Proposal` example only (the s1 trial has no agent state), Formalize's own stand-ins stay code; a `Chart` send-back on an `E1` line is not scripted (the Chart stand-in writes its own validator output). fz5: the generated `bound-*` path is tried only on the `Proposal` copy (the scripted Leave chart has no transition for the rounds' `checkFailed`); Code beside Paths is tried only scripted; the s5 trial (spawn and write by a real Chart) is not run. fz6: `style: code` is tried only scripted (no real Chart or Code run in that style yet); the `Check` state's real run (Haiku running `check.sh`) and `chartFault` from a real formalizer are untried; the scripted Chart stand-in writes its own validator output, so the engine's new E1 shows only in the unit test; the fz6 trial runs single stages outside the engine, from fz5's models, so no full-run time or score is measured. fz7: the tiers are tried only scripted (the stand-ins ignore tier and effort); a real run's agent records should show the tier, the effort and today's models (Haiku, Sonnet, Opus as before), and the "could later be" tiers are untried; `edge` falls back to `small` on the claude preset. fz8: Plan, Detail and Merge were run by hand outside the engine (s3, s1), without the Detail child's own check, the Validate agent or GapReview; GapReview, `grouping: deep` and a several-phase library on a real run are untried; the scripted libraries' charts route through tables the stand-ins keep minimal, so the seam fixpoint is tried on the stand-ins' routes only.
