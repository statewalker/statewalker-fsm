# Evaluation: s4-code-review-skill, run B2 (alternative B, hybrid)

Evaluator reruns in `/tmp/claude-0/s/447329204693/scratchpad/eval/B2/s4-code-review-skill/` with a frozen copy of the skill's scripts (`scripts/`) and `FSM_CLI=<wt>/packages/fsm.process/scripts/cli.mjs`. Copies `a`, `b` (scripted) and `c` (real agent). Outputs: `check-a.txt`, `check-b.txt`, `check-c-claude.txt`.

**Total 24 / 24. C9: pass** (with a caveat on the path's checks, below).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` → `valid: AxisReview, CodeReview`, no warning line; `cli build processes --home <tmp>` printed both hashes. check.sh: `validate: ok; build: ok`, `routes: ok`, `cases: ok (13 table leaves, 5388 cases, 30 from cases.json)`. |
| C2 | 3 | All 12 paths PASS on both copies (`check-a.txt`, `check-b.txt`). Expectation ends: report written (`main`, `gen-reported-1`), bad fixed point (`bad-ref`, `gen-badRef`), empty diff (`gen-emptyDiff`), no spec → Spec skipped (`no-spec-after-a-wrong-place`: `children {"AxisReview":1}`, report.md `## Spec\n\nno spec available`), ask-for-spec loop until given (`user-locates-spec`, `gen-reported-2`) or declined (`no-spec-after-a-wrong-place`, `gen-reported-3`), plus `unconfigured`, `cancelled`, `failed`. check.sh still exits 1 because of `AMBIGUOUS gen-reported-1: its checks also pass on gen-reported-2` (see C4 path checks). |
| C3 | 3 | MAPPING.md covers every sentence: fixed point (CheckFixedPoint/AskFixedPoint), fail early (PinDiff badRef/emptyDiff before ReviewAxes), spec order 1-2-3 enforced by FindSpec's `found`/`notFound` rules (`tried` sources `issue,argument,file`), ask-the-user loop (AskSpec ↔ FindSpec), standards (FindStandards, CODING_STANDARDS/CONTRIBUTING must be listed), two parallel children, smell baseline in `AxisReview/prompts/ReviewStandards.md` (all 12 smells + both rules), no-spec skip (`skipIf: item == "spec" && !vars.hasSpec`, Aggregate writes "no spec available"), aggregation unmerged (Aggregate's `write`). Additions are declared: `cancelled` (allowed), engine ends `checkFailed/failed/childFailed`, `PickAxis` (engine). Interpretation worth noting: a missing tracker stops the run (`unconfigured`) even when no issue is referenced; RESULT.md justifies it. "Under 400 words", "the repo overrides", "skip what tooling enforces" are in the prompts only (RESULT.md "Departures" says so). |
| C4 | 3 | People are `asks` (AskFixedPoint, AskSpec); decisions are tables (CheckTracker, CheckFixedPoint, PickAxis); the two reviews are one process spawned per axis (`ReviewAxes.spawn.forEach ["standards","spec"]`, key `item`), each an agent state with its own prompt; results reach the parent via declared `exports.shared` (`reviews/*.md`, `summaries/*.txt`) that Aggregate reads; tools declared (`Bash`, `Read`; FindSpec also `Write` for `spec.md`, `WebFetch`); `repo` is a start parameter given to every agent and the stand-ins. Hierarchy: root flat (a linear skill has no phase that needs a composite), root and child each with description, outcome and outputs (`report.md`, `notice`; shared exports). |
| C5 | 3 | Descriptions imperative ("Confirm that the fixed point resolves…", "Put the two reports side by side…"); outcomes checkable ("report.md holds the Standards report under ## Standards, then …"); events name one fact ("The coordinator found that the fixed point does not resolve."); root outcome produced by Aggregate (report.md) and CheckTracker/AskFixedPoint/PinDiff (notice), MAPPING.md "Goals". |
| C6 | 3 | Tables only; no trigger code; `scripted/index.ts` imports only `../lib/standins.ts`. Spawn keys fixed (`item`); `set` expressions assign, no increments; every agent loop bounded (`rounds: { max: 3, onExhausted: "checkFailed" }` on PinDiff, FindSpec, FindStandards, ReviewStandards, ReviewSpec); the unbounded loops go through a person (AskSpec, AskFixedPoint reask). |
| C7 | 3 | Copies `a` and `b`: every path same end, same children (`main` 2, `no-spec…` 1, `gen-reported-3` 1, …) and identical hashes of `report.md`, `spec.md` and the shared files (e.g. `main a 403a7994 / b 403a7994`). |
| C8 | 3 | LOG.md: 1 validate by hand, 5 static checks, ~9 min; metrics.json `wallSec 602`, `reworkCalls 0`, `designTurns 1`, `questionRounds 0`, cost $3.18. Two failed attempts (trial paths stopped on 4 warnings; generator 0/3 for want of start parameters) were each fixed in the next step, not abandoned. |
| C9 | pass | `check.sh c claude main` (no `paths/real-*.json` exists; `main` takes every agent state): `ended (reported)`, `children {"AxisReview":2}`, both children `reviewed` first try, ~45 s. `report.md` has `## Standards` (5 findings: thrown string, missing JSDoc, CONTRIBUTING magic numbers, possible Speculative Generality, possible Mysterious Name) and `## Spec` (6: four retries, no logging, …, cache scope creep), and the summary line `Standards: 5 finding(s), worst: String thrown instead of Error; Spec: 6 finding(s), worst: Four retries instead of at most three`. Every defect the fixture plants was found; `spec.md` holds issue #45. check.sh printed `FAIL main (files report.md: does not contain "> Spec: Each retry is logged"; … "Standards: 3 finding(s), worst: loadFeed throws a string…")` only because main.json pins the stand-ins' wording (the agent wrote `> Spec: - Each retry is logged…`). |

## Agent states: tier and effort

| state | tier / effort | fit |
| --- | --- | --- |
| CodeReview/PinDiff | small / low (own) | right: three git commands with clear rules |
| CodeReview/FindSpec | normal / medium (root) | right: ordered search with judgement on "matching the feature" |
| CodeReview/FindStandards | normal / medium (root) | acceptable; small/low would also do (listing files, light judgement) |
| AxisReview/ReviewStandards | normal / medium (AxisReview root) | right: judging a diff against rules |
| AxisReview/ReviewSpec | normal / medium (AxisReview root) | right |

No vendor `agent.model`; none without a tier.

"Where this state sits" from the C9 run (`c/.home/main/runs/5a63…/instances/root.1/jobs/agent.ReviewStandards.1.json`, `outcome.call.prompt`):

> - Part of the process CodeReview — Review the diff between HEAD and a fixed point the user supplies on two axes kept apart: Standards (…) and Spec (…). Expected outcome: When the review is done, report.md holds the Standards and the Spec findings under their own headings …
> - Started by its state CodeReview › ReviewAxes — Run the two reviews at the same time, one child per axis, each with a fresh context: Standards always, Spec only when there is a spec. …
>   - variable `hasSpec` = true — Whether there is a spec.
> - Process AxisReview — Review the diff on one axis alone, never looking at the other, and publish the report. …

The context comes from the ancestors' descriptions and inputs, not from hand-written text; the child's inputs are only its axis's material (`standards` given, `spec` not), as the source's "fresh context" asks.

## The path checks

- `main` pins route, 2 children and report text: distinct, but the text is the stand-ins' (fails under a real agent).
- `no-spec-after-a-wrong-place` pins visits, 1 child, the form's message and "no spec available": distinct.
- `user-locates-spec` pins visits and `Standards: 0 findings; Spec: 0 findings`: distinct.
- `bad-ref`, `cancelled`, `unconfigured` (with `vars.notice`), `repo-missing`: one end each.
- Generated paths: `gen-reported-1` checks only a route that `gen-reported-2` also takes → `AMBIGUOUS`, a vacuous check. `gen-badRef` duplicates `bad-ref`. All `gen-*` run with `fixedPoint: "no-such-ref"` (taken from bad-ref.json) though four of them expect `pinned`; they pass only because gated stand-in rows ignore the parameter.
- 11 of 13 crossings no path checks (`NEEDED … var standards`, `spec`, `diffCommand`, …).
- Unproved by any trace (bounded, statically covered): every `revise`/`checkFailed`, `failed` of the child, `childFailed`.

## Expectations

| expectation | met |
| --- | --- |
| sequence pin → spec → standards → parallel reviews → aggregate; ask when absent; fail early | yes |
| two children at once, each an agent with its own prompt; smell baseline reaches Standards | yes (one process spawned twice, `PickAxis`; baseline in ReviewStandards.md) |
| no-spec skip is a branch | yes (`skipIf`, one child) |
| aggregation keeps two sections | yes |
| git read by agents with Bash/Read declared | yes |
| ends: report written; bad fixed point | yes |
| empty diff stops; no spec → skipped; ask-for-spec loop until given or declined | yes |
| repository is a start input used by prompts and stand-ins | yes (`repo`, `$FIXTURES/repo`, `fixtures/setup.sh`) |

## Expert answers

No question round was opened (`questionRounds 0`, no `r<n>-form.md`): there is no expert answer to honour.

## Findings

See `evaluation.json` for the full list. The three that matter most:

1. **skill, high**: the generator takes start parameters from an arbitrary hand path (bad-ref's `fixedPoint: no-such-ref`) for all generated paths, and never drops an optional parameter, so `unconfigured`, `cancelled` and the fixed-point form are "not generated". FRICTION: "the generator takes start parameters only from a hand path in paths/…"; "with those parameters given, it does not leave optional ones out…". Fix in `scripts/static.mjs`/`scripts/smoke.mjs` (`paramsOf`): base parameters from `fixtures/smoke-params.json`; vary/omit an optional parameter a decision reads.
2. **skill, medium**: the generated loop-free path is AMBIGUOUS with the loop path and check.sh exits 1; nobody ran the full check. Fix in `scripts/static.mjs --paths`: write the route's `visits` (or negative steps) into each generated path; SKILL.md step 5: gate on the final full `check.sh <work>`.
3. **skill, medium**: no real-agent path (5b skipped) and `main.json` pins stand-in text, so the real run "fails" while ending right. Fix in `references/agents.md` and SKILL.md 5b: write `paths/real-<name>.json` with checks any correct agent meets (route, children, headings, fixture-forced facts).

Lower: self-reported "must be on the list" check and 11 unchecked crossings (`references/tables.md`, `testing.md`); spawn takes one process (FRICTION, `references/tables.md`); D2 ignores file reads in spawn parameters (FRICTION, engine `scopes.ts`); `cases.mjs` evaluates rows without declared inputs (FRICTION); expectations silent on the tracker sentence (scenario).

## Hybrid: changes that would have raised the result

1. **Check step feeds the generator the smoke parameters** (`alternatives/B-hybrid/processes/Hybrid/prompts/Check.md`, and the shell code that runs `--static --paths`): the Design prompt already makes the session write `fixtures/smoke-params.json`, but the generated paths ran with bad-ref's parameters; pass them in (or reject gen paths whose parameters contradict their route) so the generated paths are runnable by a real agent.
2. **Check step runs the full `check.sh <target>` once after keeping the paths** (`Check.md`): report `AMBIGUOUS`, `NEEDED` and replay lines as advice. Here it would have surfaced the exit-1 AMBIGUOUS line; `Verify.md` (C2) should send back an ambiguous or duplicate path.
3. **A real-agent step** (`prompts/Design.md` + `Check.md`, or a stage after Verify): have the design session write `.scratch/paths/real-main.json` with structure-only checks and have the shell run `check.sh <target> claude real-main` once; RESULT.md now says "Not done here" for 5b.
