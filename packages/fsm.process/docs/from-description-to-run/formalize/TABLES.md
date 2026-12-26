# Formalize v1.2 with events tables

Can Formalize v1's own decisions move out of trigger code into events tables while its checks stay code? This note
inventories v1.2's trigger and handler code by what each function does, then describes the converted copy,
`formalize-tables/` beside this folder, and measures it against v1.2.

## Inventory (v1.2, commit 99553df8)

There are 2,853 code lines in all (non-blank, non-comment) across `processes/*/triggers`, `handlers` and `lib`. Each
top-level function or constant is counted once, in the class its body is mostly:

| class | lines | what it is |
| --- | --- | --- |
| (a) a decision on variables or file presence | 234 | `bounded` (×7, the revise / checkFailed bound), the joins (`join`, `pathsJoin`), `Intake`, `Gaps`' routing, `Answerer`, `Record`'s and `Slice`'s events, `sendBack`, `planBack`, `validated`, `proveSendBack`, `noting`, `Outcome`, the `*Failed` states, the children's `Prepare`/`Publish`/`Stopped`/`TimedOut` events, the fault-to-route maps (`ROUTE_BY_FAULT`, `REDO_BY_FAULT`) |
| (a + b) a trigger that runs a check and routes on it | 191 | `Inventory`, `Owner`, `OwnerForm`, `Plan`, `Validate`, `GapReview`, `Check`, `Verify`, `Report`, `ListRoles`, `ListData`, `ListSystems`, `ListStates`, `WritePhase`, `CheckCases`: about half calls the check, half routes |
| (b) a computed check over file content | 1,806 | the lints (`inventoryProblems`, `ownerProblems`, `tableProblems`, `hierarchyProblems`, `chartTextProblems`, `tierProblems`, `unreadSets`, `reportProblems`, `gapProblems`, `castProblems`, `dataProblems`, `outsideProblems`, `statesProblems`, `questionProblems` ×4, `phaseProblems`, `eventProblems`, `chartProblems`), check-summary parsing (`layerFaults`, `triage`, `scopeRouting`, Verify's smoke and path lines), the gap detection (`detectGaps`, `dedupe`, `subjectOf`, `omittedRoles`), the slice (`computedIndexes`, `leavesBefore`, `promptReads`), the merge (`mergeLibrary`, `planProblems`, `contractOf`, `declareSharedCells`, `wouldFailD5`, `routeSeams`, `stageSeams`), `chartTexts`, the owner form's questions and its answer's reading |
| (c) a file operation | 541 | `share`, the children's `Prepare` (copy inputs in), `Publish` (copy the result to shared data), `Stopped` (write the failure), `NumberLines`, `Record` (merge the answers into `model/answers.json`), `Build`'s `buildFiles`, `Assemble`, `removeStale`, `libraryDigest`, `CheckTimedOut`, `stageFailed`, `Measure`, the brief and context excerpts (`excerpt`, `modelSlice`, `contextOf`, `seededDeclines`), the JSON and text helpers |

So the code's decisions are a small part: 234 lines of pure routing plus about 95 lines of routing at the end of the
mixed triggers, about 330 lines (12%). The rest is checks (63%) and file work (19%).

### What (b) and (c) could become

| item | lines | could become | done here |
| --- | --- | --- | --- |
| children's `Prepare` (Cast, Data, Outside, States), `Publish`, `Stopped`, Paths' `Stopped` | ≈ 70 | a declarative `write` (`${}` content from variables and `files`) | yes |
| Detail's and Paths' `Prepare`/`Publish`, the `*Failed` states, `CheckTimedOut` | ≈ 60 | a `write` once the engine allows computed shared paths (now E1: only literal shared paths) and a `${}` over a file's current content; or a "write each" entry, `{each: "<list expr>", path: "<expr>", content: "<expr>"}` | no: kept as handlers |
| `Build`'s file map, `Assemble` | ≈ 30 | the same "write each" entry over a `{ path: content }` map | no |
| `Record` (merge answers into JSON), `Measure` (counts over charts) | ≈ 95 | a CEL `json(text)` / `toJson(value)` pair would make Record a `write`; Measure stays code | no |
| `NumberLines` | 7 | a CEL `lines(text)` function plus a `write` | no |
| the check summary of the static check (Verify's `Check` leaf) | ≈ 20 | a table already: `startsWith`, `contains` on `files[...]` | yes (CheckOutput) |
| the lints, the merge, the slice, gap detection, form answer reading | ≈ 1,700 | code: they parse JSON, walk charts and compare texts. The engine feature that would help is a **check step**, `check: { fn: "lib/<file>#<name>", into: "<var>" }`: the engine calls a pure function `(files, vars, params) => facts` and stores its result, so the table decides on `vars.<var>`. That removes the handler boilerplate (reading files, setting the variable), about 5 lines per check leaf, and lets the validator see what the function reads | no: kept as plain handlers that set one facts variable |

## The converted copy (`formalize-tables/`)

It started from v1.2 (99553df8). Every (a) decision is now a table:

- **Checked agent stages.** Each checked agent leaf (Inventory, Owner, Plan, Validate, GapReview, Check, Report, the
  children's List* leaves, WritePhase, WriteCases) sends `written` from a one-row table. A new code leaf beside it,
  named `Check<thing>`, runs the old problem function and sets one facts variable, such as `{ problems, reason }`. That
  leaf's table holds the bound in sight:
  - ok when `problems` is empty, which resets the counter;
  - `checkFailed` when the counter + 1 ≥ 3;
  - otherwise `revise` back to the agent, with the counter + 1.

  The new leaves are CheckInventory, CheckAnswers, CheckPlan, CheckLibrary, CheckReview, CheckOutput, CheckReport,
  CheckRoles, CheckData, CheckSystems, CheckStates and CheckPhase, plus Paths' CheckCases, which already existed.
- **Two decisions over files** are now read by code leaves too: ReadAnswers reads the owner's form answer against the
  open questions, and ReadPaths reads `build/paths.json`.
- **Joins, Gaps, Answerer, Record, Slice, Merge, Verify, Measure, Outcome and the failure states** decide in their
  tables, on variables their handlers leave. The most involved tables are CheckLibrary's 10 rows (the merged library's
  lint, the plan's faults, the stage's own send-back, the departures, single versus many) and Verify's 7 rows (rounds
  out ×3, to chart, to paths, verified).
- **The children's** Prepare, Publish and Stopped are declarative `write`s; Cast, Data, Outside and States keep only
  their check handler.
- **Two clock leaves keep a one-line trigger.** Formalize's `Check` and Paths' `WriteCases` are agents with an `at`
  deadline. A table leaf must send every event its routes name, and no rule can send `deadlinePassed` (the clock sends
  it), so cases.mjs reports NO CASE. Each keeps `observe(() => "written")`.
- **Agent prompts and tiers are unchanged** (13,299 prompt words in both).

Behaviour is unchanged on every scripted path. Two outputs differ in form only:

- the children's `previous.json` is compact JSON where v1 wrote it pretty;
- a child's `Stopped` without a reason writes "the check failed three times".

One checker change was needed, in `.claude/skills/fsm-process-from-description/scripts/dataflow.mjs`. A table leaf with
a handler counted its declared outputs as written only through rule sets, so every check leaf reported MISSING OUTPUT.
The handler runs before the table, so its declared outputs now count as written, as they did for trigger leaves. This
does not change v1.2's own result (8 errors, 33 warnings, before and after).

## Checks

| check | v1.2 (`formalize/`) | tables (`formalize-tables/`) |
| --- | --- | --- |
| `check.sh <folder>` (layers 1–2, then every path) | 55 paths pass | 55 paths pass (the path routes rewritten for the check leaves; `formalized` now takes `Answerer:byAgent`) |
| layer 2 (cases) | 1 table leaf, 142 cases | 71 table leaves, 13,925 cases (4 hand cases in `processes/cases.json`), no finding |
| `check.sh --mapping` | ok | ok (MAPPING.md names the new leaves) |
| `cli validate --strict` | valid: 7 processes | valid: 7 processes |
| `check.sh --static` on the formalizer | 8 errors, 33 warnings | 3 errors, 29 warnings |

The tables variant has fewer static errors: v1.2's 8 READ BEFORE WRITE errors come down to 3, all in Detail, where
Prepare's handler copies `context.json`, `model/model.json` and `plan.json` and the analysis cannot see it. Its new
warnings are rule warnings the cases now expose: unreachable rows such as Analyse's `checkFailed` (the children's
failure joins), and one `Verify` `toPaths` rule no witness route builds data for.

## Measures

| | v1.2 | tables | change |
| --- | --- | --- | --- |
| states | 61 | 75 | +14 (the check and read leaves) |
| transitions | 173 | 187 | +14 |
| table leaves / rows | 1 / 2 | 71 / 130 | |
| events decided in a table / in code | 2 / 112 | 122 / 4 | the 4 in code are the two clock leaves' `written` and `deadlinePassed` |
| trigger code lines | 1,097 | 4 | −1,093 |
| handler lines | 1,014 | 973 | −41 |
| lib lines | 742 | 1,591 | +849 (the checks moved out of the triggers) |
| code lines in all | 2,853 | 2,568 | −285 (−10%) |
| chart bytes (7 charts) | 108,543 | 176,738 | +63% |
| prompt words | 13,299 | 13,299 | none |

Routing a reader can see: in v1.2, 2 of 114 decided events are in the chart; everything else is in trigger code and
the chart names only the event. In the tables variant, 122 of 126 are in the chart, each with its condition, its
reason text and what it sets. Every bound (three tries) and every send-back target is visible next to the event.
