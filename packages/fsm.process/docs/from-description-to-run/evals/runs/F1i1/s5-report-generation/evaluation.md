# Evaluation: s5-report-generation, F1i1 (F1 fractal HFSM export)

Evaluator reruns: in `/tmp/claude-0/s/064936123472/scratchpad/f1/F1i1/s5-report-generation/eval/s5-report-generation/`, using a frozen copy of the skill scripts (`scripts/`), with `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs` and `CHECK_JOBS=2`.

- `a/`, `b/`: copies of the work folder exactly as exported.
- `a2/`, `b2/`: the runnable copies that `check.sh --static --paths` makes in `a/.home/_paths` and `b/.home/_paths`. These hold `lib/standins.ts` and `scripted/index.ts`.
- `c/`: a copy of `a2` with three evaluator paths added: `ev-capped`, `ev-onefix` and `ev-change`.

## Scores

| Id | Score | Evidence |
|---|---|---|
| C1 | 3 | `cli validate a/processes` printed `valid: ReportSection, TechnicalReport` (exit 0). `cli build a/processes --home …` printed both hashes (exit 0). In `check.sh`, `validate: ok; build: ok`. |
| C2 | 2 | **Static harness.** `check.sh --static --paths a` (and `b`) gave `static: ok, 0 warning(s) (2 processes, 15/15 states reached, 7 ends witnessed …)` and `paths: 8 generated … (8 pass, 0 fail) … ends 2/2, decision branches 8/9`. The 8 paths it generated are byte-identical to the session's `paths/`.<br>**Expected paths covered (4 of 5):**<ul><li>happy path: `gen-approved-1`;</li><li>outline sent back: `gen-approved-3`;</li><li>final changes: `gen-approved-2`;</li><li>cancel: `gen-abandoned-1` (final approval) and `gen-abandoned-2` (outline).</li></ul>**Missing:** "a section that needs two fix rounds". The Review stand-in always returns `verdict: "accept"` (`processes/ReportSection/scripted/standins.json`), and `RESULT.md` says so: "no path loop … goes through `fixRequested` or `capped`".<br>**Two further faults:**<ul><li>**The exported folder does not run its own paths.** `check.sh a` stops with `RULE NO CASE TechnicalReport/WriteReport/Approve: changesRequested …` and `LAYERS FAILED … the paths did not run`. With `CHECK_LAYERS=0` all 8 paths `FAIL (expected …, got failed)`, with history `the agent failed: no scripted stand-in for TechnicalReport/DraftOutline`. The export has `scripted/standins.json` but no `scripted/index.ts` or `lib/standins.ts`.</li><li>**The paths pass only in the harness.** In `a2` and `b2` all 8 pass (`CHECK_LAYERS=0`).</li></ul> |
| C3 | 3 | Every stage of the source is present: Brief, Outline + approval loop, parallel Sections, Draft↔Review bounded at 2, Assemble + intro/conclusion + appendix, Final approval with re-run of named sections only, and both ends (`MAPPING.md` tables, checked against `process.fsm.json`). Nothing is invented. `abandoned` on a declined brief is a declined form routed to an end the source names. `checkFailed` and `failed` are the engine's failure ends. The evaluator's `c/ev-capped` showed the cap is right: Draft reached visit 3 (two fixes), then `capped`, and the appendix holds `### H1 - fix 3`. |
| C4 | 3 | **Primitives:**<ul><li>people are `asks` (AskBrief, ApproveOutline, Approve);</li><li>data decisions are `when` rules;</li><li>Sections spawns one `ReportSection` per outline section with key `"section-"+item.id+"-v"+string(state.visit)` and `skipIf` for unnamed sections on later visits. `c/ev-change` (2 sections, change `s2`) ended with `children: {"ReportSection":3}`, and only H2 shows `changes=shorter`;</li><li>results reach the parent through exported shared data (`sections/*.md`, `notes/*.md`);</li><li>agent states have prompts and stand-ins. Draft and Frame have `Write`; Review and DraftOutline return variables.</li></ul>**Hierarchy:** `PlanReport` and `WriteReport` are real phases with one purpose each, a description and an outcome. Each has declared outputs its leaves write: `brief` from AskBrief, `outline` from DraftOutline, `report.md` from Assemble. These are rolled up to the root's `outputs`.<br>**Agent prompt context:** agent prompts get ancestor context from the engine. The C9 `agent.Draft.1.json` says: "- Started by its state TechnicalReport › WriteReport › Sections — Write and review, each in its own ReportSection sub-process and all at once, every section of the outline; … - variable `brief` = {…} … - variable `outline` = {…}".<br>**Tiers:**<ul><li>DraftOutline: normal / medium (own);</li><li>Frame: normal / medium (from WriteReport);</li><li>ReportSection/Draft and ReportSection/Review: normal / medium (from the ReportSection root).</li></ul>All four are writing or judging against rules, so these fit. No vendor `agent.model` is set.<br>**Path checks:** the path checks are weak (see C2 and the findings): every path pins only `route` + `expect`, and `check.sh` prints `AMBIGUOUS gen-approved-1: its checks also pass on gen-approved-2 … -6`. |
| C5 | 2 | Descriptions are imperatives and outcomes are checkable. The lint (`check.sh a2`) reports:<ul><li>`AskBrief.abandoned "…declined to give the brief, or the request for it expired." joins two facts`;</li><li>`ApproveOutline.abandoned … joins two facts`;</li><li>`MAPPING.md Goals: TechnicalReport can end on checkFailed, failed, which Goals does not name`;</li><li>`MAPPING.md lacks: ReportSection/published TechnicalReport/briefGiven … outlineDrafted … outlineApproved … collected … framed`.</li></ul>`Review.capped` carries the send-back `message` meant for the no-rule case: cosmetic. |
| C6 | 3 | There is no hand code: all triggers are CEL `when`/`set`/`write`. Spawn keys are fixed per visit. The person-free loops are bounded: Draft↔Review by `maxFixRounds` (`fixRequested` needs `int(vars.fixRounds) < int(params.maxFixRounds)`), and every agent `revise` by `rounds.max: 3` → `checkFailed`. `fixRounds+1` lives in an event's `set`, applied once per transition, not in an effect. Imports: none. |
| C7 | 3 | All 8 paths were rerun on `a2` and `b2`. Ends are the same: abandoned ×2, approved ×6. Instance counts are the same: 2, 1, 2, 3, 2, 2, 2, 2, so `gen-approved-2` re-spawns one child. `report.md` is identical (`cmp`) on every path that writes one. Only the `.git` object ids under run folders differ (timestamps). |
| C8 | 3 | `logs/metrics.json`:<ul><li>`wallSec: 889` (machine), `personWaitSec: 0`, no question rounds;</li><li>`agentCalls: 8`, `reworkCalls: 1` (Part Draft ×3 for 2 parts: Verify round 1 returned `fault` and PlanReport was redrafted; `formalize-history.txt:119`);</li><li>`Check` ran 2 times;</li><li>no restarts (`restarts.json`), no dead end;</li><li>cost $2.52.</li></ul> |
| C9 | pass | `PATH=…/F1-fractal-hfsm/harness/bin:$PATH check.sh a2 claude gen-approved-3` printed `PASS gen-approved-3 (approved)`, with real claude on `agent.DraftOutline.1`, `agent.DraftOutline.2` (the outline sent back, a person loop through an agent state), `agent.Draft.1`, `agent.Review.1` and `agent.Frame.1`. Route: `…ApproveOutline -sentBack-> DraftOutline -outlineDrafted-> ApproveOutline -outlineApproved-> … Approve -approved->`. `report.md` (417 words) has the title, Introduction, the section, Conclusion and "No reviewer notes remain." The writer stated its assumptions about the placeholder brief "x", as its prompt asks. Review returned `{"verdict":"accept","fixes":[]}`, so the real Draft↔Review loop was not exercised. |

**Total C1–C8: 22 / 24.**

## Expectations

| Expectation | Met? |
|---|---|
| Brief form (subject, audience, questions ≤ 8) | yes. The `brief` ask; `briefGiven` checks `<= params.maxQuestions`, no duplicates; the `reask` path is `gen-approved-4`. |
| Outline: agent + approval loop, reason passed back | yes. `sentBack` sets `comments` and `reason`; DraftOutline gets `comments` and `outline`. |
| Sections fan-out, parallel, Draft↔Review bounded to 2, notes kept, results to parent | yes. `spawn.forEach`, `capped` → Publish with `notes`, shared `sections/`/`notes/`. Proved by the evaluator's `ev-capped`; not by any session path. |
| Assemble: code join in outline order + agent intro/conclusion + appendix | yes. Collect (code), Frame (agent), Assemble (code). |
| Final approval: approve / change named sections (new spawn keys) / cancel | yes. `-v<visit>` keys and `skipIf`. Proved with 2 sections by `ev-change`. The session's `gen-approved-2` has one section only, so it cannot show "only those". |
| Ends approved, abandoned (outline or final) | yes. |
| Paths: happy, outline back, two fix rounds, final change to one section, cancel | 4 of 5. Two fix rounds is missing. |

## Expert answers and hierarchy

- **Expert answers:** none. `logs/f1/questions.json` is `{"questions": []}`, `metrics.json` has `questionRounds: 0`, and there are no `r<n>-form.md` files, so there is nothing to honour. The choices made without asking (`maxFixRounds` counted afresh per re-spawn, intro and conclusion rewritten after changes) are listed in `RESULT.md` under Ambiguities.
- **Hierarchy:** `rough.json` has two parts, `PlanReport` and `WriteReport`. These match the source's two phases, and each has data the other uses: `brief` and `outline` flow from PlanReport into WriteReport as its declared `inputs`. The `ReportSection` child process is the right unit for the per-section region. There are no seams and nothing was flattened (`merge.json`).

## Findings

1. **engine / F1 export, high: the exported library cannot run its own paths.**
   - **What happens:** `bash check.sh <work>` on the delivered folder fails twice. First come the layers (`RULE NO CASE … Approve: changesRequested`, `LAYERS FAILED`). With them off, every path ends `failed` with "no scripted stand-in for TechnicalReport/DraftOutline".
   - **Cause:** `alternatives/F1-fractal-hfsm/src/tools/final-check.sh` runs only `check.sh --static --paths out`, then `rm -rf out/.home`. That deletes the `.home/_paths/processes/*/{lib/standins.ts,scripted/index.ts}` wiring the paths need, and the default `check.sh out` gate is never run.
   - **Fix:** before the `rm`, copy `lib/standins.ts` and `scripted/index.ts` from `out/.home/_paths/processes/<P>/` into `out/processes/<P>/`. Then run `CHECK_JOBS=2 bash "$check" out` as a second gate, and send its failures back like the static ones.
2. **F1, high: generated paths never exercise agent-decided loops or a multi-item fan-out.**
   - **What happens:** the "two fix rounds" expectation has no path. The auto-generated Review stand-in always accepts, even returning `fixes: ["x"]` with `accept`. Every brief has one question `"x"`, so `gen-approved-2` cannot show that only named sections are re-spawned. `check.sh` prints `AMBIGUOUS gen-approved-1 …` and `paths-needed: 17 crossings, 0 covered`.
   - **Fix:** add a step to `src/prompts/fractal/Check.md` (or a new stage in `src/fractal/handlers.ts`) after `--static --paths`. For each agent-decided loop or cap (here `Review:fixRequested`, `Review:capped`), it writes one path with stand-in rows that reject on attempts 1 to N. Give fan-outs at least 2 items, and add `children` and `visits` checks to each path so it pins what makes it distinct.
3. **skill scripts / engine, medium: `static.mjs` and `layers.mjs` disagree.**
   - **What happens:** the static check passes (`+1 events produced only with route data`), but the default `check.sh` layer (`cases.mjs`) fails on the same rule, because it reads `vars.outline`, which no generated case supplies.
   - **Fix:** in `.claude/skills/fsm-process-from-description/scripts/cases.mjs`, take the static check's route data for such rules, as `static.mjs` does, or downgrade to a warning when `static.json` witnessed the event. Otherwise the Part Draft prompt (`src/prompts/part/Draft.md`) must write `processes/cases.json` for every rule that reads `vars`.
4. **F1, low: MAPPING.md and event lint left unfixed.** The issues are missing event names, Goals lacking `checkFailed`/`failed`, and two `abandoned` descriptions joining facts with "or". Fix: in `src/prompts/fractal/Report.md`, run `check.sh --mapping out` and fix its lines before returning, and make the event-description lint a gate in `final-check.sh`.
5. **scenario, low:** `expectations.md` could say that the "final changes to one section" path needs at least two sections to be meaningful.

## Top three changes to F1 (under `alternatives/F1-fractal-hfsm/src/`)

1. `tools/final-check.sh`:
   - keep the stand-in wiring (`lib/standins.ts`, `scripted/index.ts`) in `out/processes` instead of deleting it with `out/.home`;
   - gate on a full `check.sh out` (with layers), not only `--static --paths`.
2. `prompts/fractal/Check.md` plus a stage in `fractal/handlers.ts`: write a path for each agent loop or cap, with rejecting stand-in rows, use at least 2 items in fan-outs, and pin `children` and `visits`.
3. `prompts/part/Draft.md`:
   - write `processes/cases.json` entries for rules reading `vars` (here `Approve.changesRequested`), so the cases layer passes;
   - keep event descriptions to one fact;
   - name the failure ends in MAPPING Goals (or have `prompts/fractal/Report.md` run `check.sh --mapping` and fix).
