# Evaluation: s4-code-review-skill, v12 (a Formalize export)

Evaluated in a fresh context, on copies (`…/eval/s4-code-review-skill/{a,b}`), with a frozen copy of the skill's scripts and `FSM_CLI` set to the repository's CLI.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `cli validate processes`: `valid: AxisReview, CodeReview` with one warning, `warning D5 CodeReview CodeReview/SpecSource: "SpecSource" shares 2 cells inside and 6 cross it …`. `cli build --home` published both bundles (`AxisReview 0fa97f…`, `CodeReview 2eb09d…`). Warnings only. |
| C2 | 0 | The export has no `paths/`. `check.sh a` and `check.sh b` both stop at `VALIDATE FAILED (logs/check/validate.txt)`, exit 1. The export's own summary says `paths: not generated (validate --strict fails: check.sh would not run the paths)`. None of the seven expected ends or loops has a path: reviewed, bad ref, empty diff, declined fixed point, setupNeeded, no spec, the AskSpec↔ReadSpec loop. The static layer gives a witness for every end (`witness CodeReview end notReviewed: … CaptureDiff:notReviewed`, `… end reviewed: … Aggregate:reviewed`), but witnesses are not runs. |
| C3 | 3 | MAPPING.md maps every sentence of the source. Every stage, decision, person, wait and the parallel pair is in the chart. The additions are each backed by an expert answer: ReadSpec (`states:condition:AskSpec`), the `setupNeeded` stop (`states:route:CheckTracker`) and decline-means-no-spec (`states:decline-after:AskSpec`). The two conflicts are resolved by answered questions. The rationale ("Why two axes") is marked out of scope with its reason. |
| C4 | 2 | **Right:** AskFixedPoint and AskSpec are `asks`. PickAxis is a trigger. ReviewAxes spawns `AxisReview` once per axis with `forEach ["standards","spec"]`, a fixed key `item + "-v" + string(state.visit)` and `skipIf: item == "spec" && vars.specMissing` (the no-spec branch). Each child hands its report up through the shared `<axis>-report.md` (PublishReport). Git work declares `Bash`/`Read`, and the reviewers declare `Write` for `report.md`. `repository` is a start parameter that the prompts use. Waits are agent `timeout: 20m`. **Faults:** there are no scripted stand-ins: no `processes/*/scripted/` folder exists, so the "prompt with a scripted stand-in" part is missing. The SpecSource composite is not a region with one purpose in data terms: D5 says more crosses it than stays inside. **Hierarchy:** PinChange and SpecSource each have a description, an outcome and declared `outputs` (PinChange: diffCommand, commits, reason; SpecSource: spec, specMissing) that their leaves write. Agent prompts get their context from the ancestors' descriptions and inputs. Quote from the C9 run's `jobs/` StandardsReview prompt, section "Where this state sits": "- Part of the process CodeReview — Review the committed changes between a fixed point and HEAD … - Started by its state CodeReview › ReviewAxes — Run the Standards side and the Spec side at once, each sub-agent with a fresh context window … variable `specMissing` = false … - Process AxisReview — Review the change along one axis … variable `axis` = "standards"". **Tiers (own or inherited):** CheckTracker small/low; PinFixedPoint small/low; CaptureDiff small/low; ReadSpec small/low; FindSpec normal/medium (inherited from the root; small would do); FindStandards normal/medium (inherited, fits); StandardsReview normal/medium (inherited from AxisReview, fits judging against rules); SpecReview normal/medium (fits); Aggregate normal/medium (inherited; copying and counting is small/low). No `agent.model`. No agent state lacks a tier or effort. |
| C5 | 2 | Descriptions are imperatives and event descriptions name one fact ("The check found a non-empty diff from the fixed point."). The Goals section ties each composite's outcome to its children. **Gaps:** Aggregate's outcome "with no finding merged or reranked" is not checkable, and its rule checks only the headings, the no-spec note and the `Summary:` line (RESULT.md admits this). Five `READ BEFORE WRITE` warnings (pinnedFixedPoint, commits ×2, spec, `report.md`) leave the data each outcome depends on proved only by reading the rules. |
| C6 | 3 | No code files: every rule is a table rule over its own `outputs`/`files`/`forms`. The one handler, PublishReport, writes a fixed path. Spawn keys are fixed. Every agent loop has `rounds.max 3` → `checkFailed`. The only unbounded loop, AskSpec↔ReadSpec, has a person in it. The join rules are `children.all(… end == "reported")` and `children.exists(… end != "reported")`. |
| C7 | 0 | There are no paths to run twice. Copies a and b give the same validate output (`diff` of their `logs/check/validate.txt`: same) and the same refusal, but that does not show the runs reproduce. |
| C8 | 2 | `logs/metrics.json`: wall 1157 s, expert wait 36 s, machine 1121 s (~19 min), 20 agent calls, 3 rework calls, $6.10. Rootvisits: Analyse 3 (two `redoStates`), Validate 2 (one `sendBack` at step 45, about PinFixedPoint), Check/Verify 2, and WritePhase `revise` once (history line 609). Validate attempts are under 3, but the run ended accepting a failing strict check, with no paths. That is a dead end left for the owner, so 2, not 3. |
| C9 | pass | `check.sh <copy> claude` refuses on the D5, so I ran `cli run CodeReview --agent claude` on a copy against a fixture repository: a base on `main`, a `feature/csv-export` commit "Add CSV export (Closes #12)", `CONTRIBUTING.md`, the tracker doc, and `issues/12.md`, with the params `fixedPoint=main` and `repository=<fixture>`. It printed `ended (reviewed)`. Route: provided → pinned → captured → found → listed → ReviewAxes spawned root.1 (standards) and root.2 (spec) within 2 ms of each other → both `reported` → Aggregate `reviewed`. FindSpec fetched issue #12 through the tracker doc. FindStandards listed `CONTRIBUTING.md`. The Standards report cites both CONTRIBUTING rules as hard violations and gives Mysterious Name as a judgement call with the hunk quoted. The Spec report quotes the spec lines (missing header row, `toCsv` not exported, scope creep). The final `report` keeps both reports verbatim under `## Standards` and `## Spec` and ends "Summary: Standards: 3 findings, worst: …; Spec: 5 findings, worst: …". The repository was untouched (`git status` clean). |

**Total: 14 / 24.**

## Expectations

- Sequence (pin, fail early, find spec, standards, parallel reviews, aggregate): met in the chart, and the C9 run follows it.
- Two children at once, each an agent state with its own prompt, the smell baseline reaching Standards: met. The baseline is pasted in full in `AxisReview/prompts/StandardsReview.md`.
- Skipping Spec when there is no spec, as a branch: met by `skipIf` in ReviewAxes, then "no spec available" in Aggregate. Never run.
- Aggregation keeps two sections: met (C9).
- Git reading is declared through tools: met (`Bash`/`Read`).
- Ends: `reviewed` was run (C9). `notReviewed` (bad ref, empty diff, declined fixed point), `setupNeeded`, the no-spec skip and the AskSpec loop are in the chart and have static witnesses, but were never run.
- Repository as a start input: met (`repository` parameter). There are no stand-ins.
- Path checks: there are no path files, so no check exists to judge (no `AMBIGUOUS` lines are possible).

## Expert answers

All nine are honoured:

- `data:tracker-doc` and `outside:tracker-doc-location`: the `issueTracker` parameter, default `docs/agents/issue-tracker.md`, checked by CheckTracker.
- `data:standards-spec`: StandardsReview gets no spec ("You are given no spec: judge Speculative Generality from the diff and the commit list alone").
- `states:route:CheckTracker`: the run ends `setupNeeded`.
- `states:decline-after:AskSpec`: `declined` sets `specMissing` and goes on to FindStandards.
- `states:condition:AskSpec`: ReadSpec, with `unreadable` going back to AskSpec.
- `states:bound:StandardsReview`: `rounds.max 3` on every report.
- `gap:conflict:I31+I62`: no Spec child is started (`skipIf`).
- `gap:conflict:I1+I18`: only committed changes are reviewed; CaptureDiff runs a three-dot diff.

## Findings

1. **skill, high: the advisory D5 disabled all path verification.** Formalize records the D5 on `CodeReview/SpecSource` as "a data-scope warning (validate --strict): advisory, left for the owner" (RESULT.md, Contested checks). The skill's `static.mjs` (lines 214 and 221) and `check.sh` (line 91) treat the same warning as fatal: "paths: not generated (validate --strict fails …)". So a warning called advisory switched off every path. **Fix:** in `formalize/processes/Formalize/triggers/formalize.ts` `scopeRouting`, send a D5 on a composite inside a phase back to Detail ("flatten it into its parent") rather than recording it as `along` when nothing else is sent back. Or gate paths in `scripts/static.mjs` and `check.sh` on non-strict validate.
2. **skill, high: Formalize ended `formalized` (verified true) with no paths and no stand-ins.** The Paths stage only wrote `processes/cases.json`. **Fix:** in the Verify/Outcome check of `formalize/processes/Formalize/triggers/formalize.ts`, refuse `verified` while `paths: not generated` stands. Paths should hand-write the happy path and one path per end when generation is blocked.
3. **skill, medium: WritePhase drew a composite that hides no data.** SpecSource keeps 2 cells inside while 6 cross it. **Fix:** `formalize/processes/Detail/prompts/WritePhase.md` should apply the D5 test before drawing a composite.
4. **skill, low: agent tiers are inherited where they should be set per state.** Aggregate (copying and counting) and FindSpec (a fixed search order) inherit normal/medium where small/low fits. **Fix:** WritePhase.md should set a tier and effort per agent state.
5. **engine, low: `check.sh --cases` reports false `RULE NO CASE` lines.** It reports them for CaptureDiff `captured`/`notReviewed` and StandardsReview `drafted`, yet the real run reached `captured` and `drafted`. **Fix:** in `scripts/cases.mjs`, generate cases that satisfy every conjunct of a rule together. Or have WriteCases add a case for each such line.
6. **scenario, low: the expectations do not say what a declined fixed point should do.** **Fix:** state its expected end in `expectations.md`.

The export has no `FRICTION:` lines: there is no LOG.md, and grepping `logs/` finds none.

## Top three changes to Formalize itself

1. `formalize/processes/Formalize/triggers/formalize.ts` (`scopeRouting` / the Validate trigger): a strict data-scope error that blocks `--paths` must not be "left for the owner". Send it to Detail with a flattening fix, or fail Validate.
2. `formalize/processes/Formalize/triggers/formalize.ts` (Verify) and the `Paths` process: no `verified` and no `formalized` without at least the happy path and one path per expected end. That means writing the paths and stand-ins (`processes/*/scripted/standins.json`) when the generator cannot.
3. `formalize/processes/Detail/prompts/WritePhase.md`: group by data before drawing composites (the D5 rule, with this SpecSource case as the example), and set each agent state's tier and effort explicitly.
