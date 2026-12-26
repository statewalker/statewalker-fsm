# Evaluation: F1i1 / s4-code-review-skill (F1 fractal-HFSM export)

Evaluator reruns were done on copies under
`/tmp/claude-0/s/064936123472/scratchpad/f1/F1i1/s4-code-review-skill/eval/s4-code-review-skill/`
(`a/`, `b/`, `c/`), with a frozen copy of the skill's scripts (`…/scripts`) and
`FSM_CLI=packages/fsm.process/scripts/cli.mjs`, `CHECK_JOBS=2`.

**The export has no paths and no stand-ins.** `paths/` and `processes/*/scripted/`, `processes/*/lib/` are
absent; `logs/check/static.txt` and `static.out` are empty (0 bytes); `RESULT.md` says so itself ("The final check
did not complete … No path has been run"). To judge behaviour, C7 and C9, the evaluator wrote its own stand-ins
and 9 scripted paths plus one real-agent path **in the copies only** (see "Evaluator's paths"). They earn no C2
credit.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: AxisReview, CodeReview` (exit 0, no warning); `cli build a/processes --home …` → both hashes, exit 0. `check.sh --static --witness a` → `static: ok, 0 warning(s) (2 processes, 18/18 states reached, 6 ends witnessed; 16 table leaves, 1450 cases …; 21 reads checked)` in 0.4 s. |
| C2 | 0 | No `paths/gen-*.json` exist, and none can be made: `timeout 900 check.sh --static --paths a` → killed at 900 s (`exit 124`), nothing printed, no `a/paths`, no `a/.home/_paths`. `check.sh --static --smoke c` → after 149 s: `smoke: not generated (CodeReview/PinFixedPoint: the simulated data takes missing, not given (the route's earlier inputs decide it))`. `--paths-needed`: `14 crossings, 0 covered`, `4 decision branches, 0 taken by a path`. 0 of the 7 expected ends/loops have an answers file. |
| C3 | 3 | Every stage of the source is in the chart and in `MAPPING.md`: pin (`PinFixedPoint`/`AskFixedPoint`), resolve + non-empty check (`CheckDiff` → `badRef`/`emptyDiff` → `TellRejected`), spec search in the source's order (`FindSpec` prompt steps 1–3), ask for the spec in a loop (`AskSpec` `located` → `FindSpec`), "no spec" (`AskSpec:noSpec`), standards sources with the two must-list files (`FindStandards`, `standardsFiles`), two parallel fresh-context reviews (`Reviews` spawns `AxisReview` per axis), side-by-side aggregation with one summary line and no merge (`Aggregate` table write), the tracker note (`trackerNote`, `TellRejected` message). Additions are engine machinery (`revise`/`checkFailed` rounds, `GiveUp`, `ReviewLost`, `failed`), each marked `(added)` in `MAPPING.md`; the declined fixed-point form goes to the named end `fixedPointRejected`. Left-out sentences are rationale, each with its reason. |
| C4 | 2 | People are `asks` (4); decisions are tables (`PinFixedPoint`, `PickAxis`); per-axis work is one child process spawned with `forEach: vars.specText != "" ? ["standards","spec"] : ["standards"]` and fixed keys; agent states declare tools (`CheckDiff` `Bash`; `FindSpec` `Bash, Read, Write, WebFetch` for `spec.md`; reviewers `Bash, Read, Write` for `report.md`); child results reach the parent through declared `exports.shared` (`reviews/*.md`, `reviews/*.summary.txt`) read by `Aggregate`. **Gap: no scripted stand-in exists for any of the 5 agent states** (no `scripted/standins.json`, `scripted/index.ts`, `lib/standins.ts`): the library cannot run scripted as exported. Hierarchy and tiers below. |
| C5 | 3 | Descriptions are imperatives ("Check that the fixed point resolves …", "Compose the report: …"); outcomes are checkable ("report.md has the sections Standards and Spec and ends with the one-line summary of each axis"); events name one fact. The root's outcome is produced by `Aggregate`+`Present` / `TellRejected` (MAPPING.md "Goals"). Minor: `ReviewLost`/`GiveUp` `failed` says only "The work failed." |
| C6 | 3 | No TypeScript: all rules are tables reading their declared inputs (`params.fixedPoint`, `params.axis`, `outputs.*`, `forms.*`); one event per rule set; spawn key `item + "-v" + string(state.visit)` is fixed; the only person-free loops (`revise`) are bounded by `rounds.max: 3`. Note (not scored): `CheckDiff:ready` builds `diffCommand` as `"git -C '" + params.repoDir + "' diff '" + vars.ref + "...HEAD'"` (`CodeReview/process.fsm.json`), so a ref or folder holding `'` breaks the quoting in a command the reviewer agents run; RESULT.md noticed it and left it. |
| C7 | 2 | On the evaluator's 9 scripted paths, copies `a` and `b` gave identical traces (end, steps, children, files, vars, instance count): `askpoint/badref/emptydiff/happy/nospec/revise/specdeclined/specloop/withheld … same`. Not 3 because the export brings no path of its own to reproduce, and its own check (the generator) does not complete on either rerun. |
| C8 | 1 | `logs/metrics.json`: `wallSec 2727` (45 min), `agentCalls 5`, `reworkCalls 0`, `personWaitSec 9`, `costUsd 1.83`. One check run, and it was a dead end: `Formalize/Check` ran 737 s on `claude-haiku-5-5` and ended `failed` ("the agent left outputs missing: out/logs/check/summar…", `formalize-history.txt` step 14); the run then went to `Report` and still ended `formalized`. `Part1/Draft` took 1183 s in one call. The library was never verified by the formalizer. |
| C9 | pass | `PATH=…/F1-fractal-hfsm/harness/bin:$PATH CHECK_LAYERS=0 check.sh a claude real-happy` → `PASS real-happy (reviewed)` in 78 s; all 5 agent states ran with `claude`. Details below. |

**Total C1–C8: 17 / 24.**

## Expectations

| Expectation | Met? | Evidence |
| --- | --- | --- |
| Sequence pin → spec → standards → two reviews → aggregate; ask when the fixed point is absent; fail early on bad ref / empty diff | yes | transitions in `CodeReview/process.fsm.json`; evaluator paths `askpoint`, `badref`, `emptydiff` PASS, `!FindSpec`/`!Reviews` held |
| Standards and Spec run as two children at once, each an agent state with its own prompt; smell baseline reaches Standards | yes | one `AxisReview` spawned twice with `axis`; `prompts/Standards.md` "## Smell baseline" (all 12 smells), `prompts/Spec.md`; `happy` trace: `root.1 … Standards`, `root.2 … Spec`, `children {"AxisReview":2}` |
| Skipping Spec is a branch | yes | `forEach` gives one item when `specText == ""`; `nospec`, `specdeclined` PASS with `children {"AxisReview":1}` and `## Spec\n\nno spec available` |
| No merge or rerank: two sections | yes | `Aggregate.write` copies each report verbatim under `## Standards` / `## Spec`; reviewer reports may not contain `#`/`##` headings (rule) |
| Git read by an agent with Bash/Read declared | yes | `CheckDiff` `["read_data","Bash"]`, `FindSpec`/`FindStandards`/reviewers with `Bash`, `Read` |
| Ends: reviewed; failed early on a bad fixed point | yes | ends `reviewed`, `fixedPointRejected` |
| Empty diff stops early; no spec → Spec skipped; asking for a spec loops until given or declined | yes | `CheckDiff:emptyDiff → TellRejected`; `AskSpec:located → FindSpec → notFound → AskSpec` (`specloop` PASS, `visits FindSpec 2`); decline/`none` → `noSpec` |
| Repository is a start input used by prompts and stand-ins | half | `repoDir` parameter, every prompt says `git -C <repoDir>`; real run used `$FIXTURES/repo` correctly. No stand-ins exist to use it. |

## Expert answer

q1 ("carry on without tracker issues") is honoured: `FindSpec.md` step 1 "With no `trackerDoc` … skip this step";
`trackerNote` is set by both `FindSpec` events and shown in `AskSpec`'s message (`nospec` path's `forms.spec`
check "run /setup-matt-pocock-skills" PASS), at the top of `report.md` (real run: `> No issue tracker document was
available, so tracker issues were skipped: run /setup-matt-pocock-skills.`) and in `TellRejected`.

## Hierarchy (C4)

The rough plan (`logs/f1/rough.json`) has **one part**, `Review`, with `sourceLines [[1, 89]]` — the whole
source. Depth 1, no sub-parts, no composites (`logs/f1.json`, `merge.json` "flattened": []). The fractal
refinement therefore did nothing: one `Part1/Draft` call wrote the entire library. The resulting chart is flat
(11 root states + one child process), which is acceptable at this size: the real phases (pin, locate sources,
review, aggregate) share data through root variables and are readable as a sequence. The only hierarchy is the
child process `AxisReview`, a real region with one purpose, its own description, outcome and declared shared
exports that its leaves (`Publish`) write and the parent (`Aggregate`) reads: outputs flow up. Agent calls get
their context from ancestors, not hand-written text. From the real run's
`a/.home/happy/runs/*/instances/root.1/jobs/agent.Standards.1.json` prompt:

> ## Where this state sits
>
> - Part of the process CodeReview — Review the diff from a fixed point to HEAD on two separate axes, Standards and Spec, and present both reports side by side. Expected outcome: The user was shown the report with its Standards and Spec sections and one-line summary, or was told why the fixed point gives no diff to review.
> - Started by its state CodeReview › Reviews — Run the Standards review and, when there is a spec, the Spec review, in parallel, each as a child with a fresh context. Expected outcome: Each review's report and summary are in the run's shared data under reviews/.
> - Process AxisReview — Review the diff on one axis and publish the report. Expected outcome: reviews/<axis>.md and reviews/<axis>.summary.txt are in the run's shared data.

Agent tiers and efforts (own or inherited):

| State | Tier | Effort | Source | Fit |
| --- | --- | --- | --- | --- |
| `CodeReview/CheckDiff` | small | low | root `agent` | yes: three git commands with clear rules |
| `CodeReview/FindSpec` | normal | medium | own | yes: search in order, judge a match |
| `CodeReview/FindStandards` | small | medium | tier from root, own effort | yes: list files by a clear rule |
| `AxisReview/Standards` | normal | high | `AxisReview` root | acceptable; judging against rules suggests medium |
| `AxisReview/Spec` | normal | high | `AxisReview` root | acceptable; same |

No state uses a vendor `agent.model`; none lacks a tier and effort.

## C9 (real agent)

Path `real-happy` (evaluator-made: no generated path exists): fixture git repo with `main` → branch
`retry-fetch` adding `fetchWithRetry` (uses `var`, no JSDoc, 5 attempts, no wait) and `docs/retry-fetch.md`
("retries … up to 3 times", "waits 100 ms"), `CONTRIBUTING.md` (JSDoc, no `var`). Result: `PASS real-happy
(reviewed)`, route `PinFixedPoint:given CheckDiff:ready FindSpec:found FindStandards:listed Reviews:collected
Aggregate:composed Present:reviewed`, 2 children. The agents' files match the outcomes: `CheckDiff` returned the
full SHA, `changedFiles ["docs/retry-fetch.md","src/fetcher.js"]`; `FindSpec` found the spec by branch name in
`docs/` (`specSource "docs/retry-fetch.md"`, `trackerUsable false`); `FindStandards` listed `CONTRIBUTING.md`; the
Standards report cites both hard breaches with the rule and a "possible Mysterious Name" judgement call; the Spec
report has (a) "No wait between attempts", (c) "Too many retries", each quoting the spec line; the summary line is
`Standards: 3 findings, worst: … | Spec: 4 findings, worst: …`. One leak: the Standards report added "**Note,
outside the Standards axis:** … The code makes up to 5 attempts", which is Spec's job (its prompt only says
"Whether it does what was asked is someone else's review").

## Path checks

The export has none, so none can be judged; `--paths-needed` lists all 14 crossings and 4 branches unchecked.
On the evaluator's set, check.sh printed `AMBIGUOUS happy: its checks also pass on revise` (the evaluator's own
weakness: `happy` lacks `"visits"` / `!root.1/Standards:revise`).

## Evaluator's paths (copies only, not in the repository)

`a/processes/{CodeReview,AxisReview}/{lib/standins.ts,scripted/index.ts,scripted/standins.json}` and
`a/paths/{happy,nospec,specdeclined,specloop,badref,emptydiff,askpoint,withheld,revise,real-happy}.json`,
`a/fixtures/setup.sh`. With these stand-ins the default check stopped before the paths with
`LAYERS FAILED`: `RULE SET FAILS CodeReview/CheckDiff: badRef … ref=absent …: No such key: ref` (also `ready`,
`emptyDiff`, and `FindSpec: notFound … specPointer=absent`). `ref` and `specPointer` are always set before those
states (`PinFixedPoint:given`/`AskFixedPoint:named` set `ref`; `CheckDiff:ready` sets `specPointer ""`), so these
are case-generator false positives; the paths were run with `CHECK_LAYERS=0`: 9/9 PASS on `a` and on `b`.

## Findings

1. **skill, high** — The path generator (`scripts/smoke.mjs` `generatePaths`, via `scripts/static.mjs --paths`)
   cannot drive a decision on an optional start parameter and has no time budget: `--smoke` spends 149 s and
   reports `CodeReview/PinFixedPoint: the simulated data takes missing, not given (the route's earlier inputs decide
   it)`; `--paths` runs past 900 s without writing one path or printing a line, on a chart that the static check
   verifies in 0.4 s. RESULT.md: "The path generator used a full CPU core for about 90 s without writing a path".
   **Fix:** in `smoke.mjs`, when a route's first decision reads `params.<p>`, set `params` from the process's
   `parameters` schema (a non-empty string for `given`, absent for `missing`) and write it to the path's `params`;
   give each target a time budget (e.g. 20 s), write each path as soon as it is made and print one line per
   target, so a timeout still leaves the paths found so far.
2. **skill, high** — `scripts/cases.mjs` (layer 2) reports `RULE SET FAILS … ref=absent …: No such key: ref` for
   `CheckDiff` and `specPointer=absent` for `FindSpec` once stand-ins exist, and `RULE NO CASE CodeReview/FindSpec:
   found` without them, though both variables are always set on every route into those states and the real run
   reached `FindSpec:found`. This blocks `check.sh` (`LAYERS FAILED … the paths did not run`). **Fix:** in
   `cases.mjs`, take a variable's presence from the routes (layer 1 knows which `set`s precede the state) before
   generating `absent`, and never mark `absent` an input declared required (no `required: false`); generate a
   non-empty file for an optional output file read by a rule.
3. **engine (F1), high** — F1's Check stage ran `tools/final-check.sh` through a `small`/`low` agent
   (`claude-haiku-5-5`, 737 s), which failed ("the agent left outputs missing: out/logs/check/summar…"), and the
   run still ended `formalized` with no paths, no stand-ins and empty static logs. **Fix:** run the final check as
   a job/handler, not an agent, and route a failed or incomplete check to a Revise of the paths (or an
   `unverified` end), never to `formalized`. See the F1 changes below.
4. **skill, medium** — The library is exported with no stand-ins at all, because `final-check.sh` only copies
   stand-in modules the generator wrote. **Fix:** in the skill's flow (and F1's `Draft`), write
   `scripted/standins.json` rows for every agent state while drafting it, independent of path generation, so the
   library runs scripted even when the generator fails.
5. **skill, low** — The Standards reviewer commented on Spec in the real run. **Fix:** in the guidance for
   parallel-axis reviewer prompts, say "Report nothing outside this axis, not even as a note."
6. **skill, low** — `diffCommand` is built by string concatenation with single quotes from user input (`vars.ref`,
   `params.repoDir`) and then run by agents. **Fix:** in the skill's guidance on agent-run commands, pass the parts
   as separate variables (or reject `'` in the decision rule).

## F1 changes that would have raised the score

1. **`src/fractal/handlers.ts` / `src/fractal/triggers.ts` + `src/prompts/fractal/Check.md` +
   `src/tools/final-check.sh`:** run `final-check.sh` as a handler-driven job with its own timeout (the generator
   bound `PATHS_LIMIT` 480 s + the default check's 600 s already exceed what a haiku agent waited), and make the
   `Check` failure lead to a Revise / path-writing step, not to `Report` → `formalized`. (C2, C8.)
2. **`src/prompts/part/Draft.md` + `src/tools/harness.mjs`:** have the Draft agent write stand-in rows
   (`scripted/standins.json`, `scripted/index.ts`, `lib/standins.ts`) and at least one path per end and person
   loop, checked by `harness.mjs` with `check.sh <part> <path>`, so the export is runnable and covered even when
   the generator stalls (would have taken C2 from 0 to 3 and C4 to 3).
3. **`src/prompts/fractal/Rough.md` (and the plan check in `src/lib/f1.ts`):** refuse a rough plan whose single
   part spans the whole source (`sourceLines [[1, 89]]`); ask for the source's numbered phases (pin, locate spec
   and standards, parallel reviews, aggregate) as parts with contracts, so the fractal refinement and its
   contract checks actually do work and each Draft call is smaller than the 1183 s single call.
