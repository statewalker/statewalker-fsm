# Evaluation: A4, s4-code-review-skill (alternative A skill, v23)

Evaluator: a fresh context; everything below was rerun with the frozen scripts copy
`/tmp/claude-0/s/950942491383/scratchpad/eval/A4/eval/s4-code-review-skill/scripts` (from `skill-v23b`),
`FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`, on two copies of the work folder
(`…/eval/s4-code-review-skill/a` and `…/b`, `logs/check` and `.home` removed first) and a third copy `…/c` for the
real-agent run.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` and `--strict`: `valid: AxisReview, CodeReview`, no warning; `cli build processes --home <tmp>`: both hashes printed. `check.sh` on both copies: `validate: ok; build: ok`. |
| C2 | 3 | Both copies: 12/12 `PASS` (a: 348 s, b: 177 s, under 8 min, so no fallback to named paths). Every expected end and loop is run by a path (table below). |
| C3 | 3 | Every stage, decision, person and the parallel group of the source is in `MAPPING.md` and the chart; nothing invented beyond documented engine ends. |
| C4 | 3 | Forms for the person, tables for data decisions, two spawned children for the axes, agent prompts with stand-ins and declared tools, repo a start input; tiers fit. |
| C5 | 3 | Imperative descriptions, checkable outcomes, one-fact event descriptions; composite outcomes produced by their children. One weak outcome (`PickAxis`). |
| C6 | 3 | Tables only; the fixed player (`lib/standins.ts` identical to `scripts/standins.ts`); spawn key `"axis-" + item`; every agent loop bounded by `rounds`. |
| C7 | 3 | a and b: identical PASS/AMBIGUOUS lines, identical instance counts per path, identical hashes of every data and shared file. |
| C8 | 2 | 2 validate attempts, but 14 `check.sh` runs, 34 min, and dead ends: a first full check of 10 min on paths that could not start, two checks stopped by hand, a first real run ending `checkFailed`. |
| C9 | pass | `check.sh c claude real-issue`: `PASS real-issue (reported)` in 42 s, five agent states played by claude. |

**Total: 23 / 24.**

## C1 Valid and built

```text
$ node cli.mjs validate processes --strict
valid: AxisReview, CodeReview
$ node cli.mjs build processes --home <tmp>
AxisReview 0f2cf0a2…
CodeReview 4a990010…
```

`check.sh` (copy a): `validate: ok; build: ok`, `routes: ok (AxisReview 11 pairs, 6 covering routes; CodeReview 28 pairs, 10 covering routes)`, `cases: ok (13 table leaves, 2165 cases, 12 from cases.json)`, `dataflow: ok`, `proof: AxisReview 3/3 ends; CodeReview 7/7 ends`.

## C2 Every path runs

Copy a and copy b, both: `PASS` for gen-reported, gen-unconfigured, gen-unpinned-1, gen-unpinned-2, own-badref, own-emptydiff, own-incomplete, own-located, own-nospec, own-notnamed, own-unconfigured, smoke; `exit 0`. The shared generator finished within its limit this time and regenerated the four `gen-*` paths.

| expectation | run by a path | only proved by the layers |
| --- | --- | --- |
| report written (both axes) | `smoke` (`children: AxisReview 2`, `specRef #42`), `gen-reported`, `own-located`, `real-issue` | |
| failed early, bad ref | `own-badref` (`vars.status badRef`, `!FindSpec`, `!Review`) | |
| empty diff stops early | `own-emptydiff` (`vars.status emptyDiff`) | |
| no fixed point → ask; declined | `own-located` (named), `own-notnamed` (declined, `status notNamed`), `gen-unpinned-2` (blank, re-asked, declined) | |
| no spec → Spec review skipped | `own-nospec`: `children: AxisReview 1`, `review.md` holds `## Spec\n\nno spec available` | |
| ask for a missing spec: a loop until given or declined | `own-located` (located, found), `own-nospec` (located, nothing there, asked again, "none") | `AskSpec` form declined (`noSpec` rule, proof), `AskSpec:reask` (case in `cases.json`) |
| extra: `unconfigured`, `incomplete` | `own-unconfigured` (`notice.md` names `/setup-matt-pocock-skills`), `own-incomplete` (`missing ["spec"]`) | |
| agent send-backs | `Pin:revise` and `ReviewStandards` revise (`own-located`), `ReviewSpec` to its bound (`own-incomplete`) | `FindSpec:revise`, `FindStandards:revise` |
| engine ends | | `failed`, `checkFailed` (root), `childFailed` (`logs/check/proof.md`: "engine") |

Path checks: each own path pins what makes it distinct (`status` per cause of `unpinned`, child count 1 vs 2, `missing`, `notice.md`, `specRef`). `AMBIGUOUS` lines (both copies):

```text
AMBIGUOUS  gen-reported: its checks also pass on smoke
AMBIGUOUS  own-notnamed: its checks also pass on gen-unpinned-2
```

The first is harmless (`smoke` is the same route with stronger checks). The second is a real gap of the hand path: `own-notnamed` does not pin `"visits": { "AskPoint": 1 }`, so it would not catch a stray re-ask. No `forms`/`vars` check is vacuous: `vars.status` differs between the three `unpinned` paths.

## C3 Fidelity

`MAPPING.md` against the source: pin the fixed point (`CheckPoint`, `AskPoint`, `Pin`: rev-parse, non-empty diff, commit list), capture the diff once (`diffCommand` set with `point`, `CodeReview/process.fsm.json:113-116,162-165`), the spec search in order with the tracker workflow (`FindSpec` prompt, rule at `:290`), ask when nothing found and "no spec" allowed (`AskSpec`), standards search with the `CODING_STANDARDS.md`/`CONTRIBUTING.md` must-list (`FindStandards`, rule at `:397`), the smell baseline pasted in full into `AxisReview/prompts/ReviewStandards.md`, both briefs verbatim in the prompts, the two reviews in parallel (`Review` spawn, `:424-425`), the side-by-side report with the one-line summary per axis, never reranked (`Report` write, `:464`). "Use when the user wants…" is marked out of scope with a reason. The `unconfigured` end for "If not, tell the user to run `/setup-matt-pocock-skills`" follows `reference/people.md:25` of the skill (a setup asked for first ends on an end named after the condition) and is listed in `RESULT.md`'s assumptions; `incomplete` and the round bounds are documented engine needs. No omission, no invention.

## C4 Right primitives

- People: `AskPoint`, `AskSpec` are `asks` forms with declines routed (`unpinned` with `status notNamed`; `noSpec`).
- Data decisions: `CheckTracker`, `CheckPoint`, `PickAxis`, the join in `Review`, all tables.
- Parallel work: `Review` spawns one `AxisReview` per axis, `forEach` `vars.spec == "" ? ["standards"] : ["standards","spec"]` (the skip is a branch of the spawn), joined by `reviewed`/`incomplete`.
- Agent work: five prompts, each with stand-ins (`scripted/standins.json`) and declared tools: `Pin` `read_data, Bash` (no file output); `FindSpec` `+ Read, Write` (writes `spec.md`); `FindStandards` `read_data, Bash, Read` (variables only); both reviewers `read_data, Bash, Read, Write` (write `report.md`).
- Outside resource: the repository is the required start parameter `repo`, named in every prompt; `fixtures/setup.sh` builds the fake git repository and the fake tracker.
- Child result to parent: each child publishes `axes/<axis>.md` and `axes/<axis>-summary.txt` to the run's shared data (`exports.shared`), read by `Report`; the child's end reaches the join.
- Hierarchy: `FixedPoint` (pin the point) and `Sources` (find what the axes review against) are real phases, each with a description, an outcome and declared `outputs` (`point`, `commits`, `diffCommand`, `status`; `spec`, `specRef`, `standards`) that their leaves write. `AxisReview`'s root has an outcome but no `outputs` block; its result flows through shared exports instead, which is acceptable. Contexts are kept apart: the reviewing leaves declare only their axis's material, and the spawning state's inputs are not shown to the child. Quoted from `c/.home/real-issue/runs/182d8ad6…/instances/…/jobs/agent.ReviewStandards.1.json` (the C9 run):

  ```text
  ## Where this state sits

  - Part of the process CodeReview — Review the changes between HEAD and a fixed point along two separate axes, Standards and Spec. Expected outcome: When the review was made, review.md holds the Standards report and the Spec report under their own headings, unmerged, then a one-line summary per axis; …
  - Started by its state CodeReview › Review — Run one reviewer per axis in parallel, each with a fresh context; skip the Spec axis when there is no spec. Expected outcome: axes/<axis>.md in the run's shared data holds each axis's report; …
  - Process AxisReview — Review the diff along the one axis given, apart from any other. …

  ## Inputs
  - variable `repo` = ".../repos/shop" …
  - variable `diffCommand` = "git -C '…/repos/shop' diff main...HEAD" …
  - variable `commits` = ["f0c2046 Count loyalty points","0216473 Add discount codes to the cart"] …
  - variable `standards` = [{"path":"CONTRIBUTING.md", …}] …
  ```

  No `spec` in the Standards reviewer's prompt; the Spec reviewer's prompt (scripted `own-located`) shows `spec`, `specRef` and no `standards`. The agents get their context from ancestors' descriptions and declared inputs, with no hand-written context text.
- Tiers and effort, none with `agent.model`:

  | agent state | tier | effort | fit |
  | --- | --- | --- | --- |
  | `Pin` (run three git commands, copy their output) | small | low | yes |
  | `FindSpec` (follow the tracker document, decide whether a document is the spec) | small | medium | yes |
  | `FindStandards` (list and classify docs) | small | medium | yes |
  | `ReviewStandards` (judge a diff against rules and the baseline) | normal | medium | yes |
  | `ReviewSpec` (judge a diff against the spec) | normal | medium | yes |

  The roots also carry `normal`/`medium` (`CodeReview/process.fsm.json:6`, `AxisReview/process.fsm.json:6`). The C9 run played the small states on `claude-haiku-5-5` and the reviewers on `claude-sonnet-5-6`.

## C5 Goals and events

Descriptions are imperatives ("Pin the fixed point…", "Search the repository for every file…", "Put the two reports side by side…"). Outcomes are checkable facts naming the variable or file. Events name one fact each ("The check found the diff since the fixed point empty.", `:211`). The goals table in `MAPPING.md` maps each composite's outcome to the children that produce it, and the chart agrees (e.g. `FixedPoint`'s `commits` from `Pin`, `point`/`diffCommand` from `CheckPoint`/`AskPoint`). Minor: `PickAxis`'s outcome "axis is standards or spec." restates its input rather than saying what the state settles (better: "the review goes to the reviewer of `axis`"). Not enough for a point.

## C6 Code

There is no trigger or handler code. `scripted/index.ts` only binds `play("<State>")`, and `lib/standins.ts` is byte-identical to the frozen `scripts/standins.ts` (`diff`: same). The spawn key is fixed (`"axis-" + item`) and nothing increments. Every agent loop is bounded (`rounds.max` 2 for `Pin`, `FindSpec`, `FindStandards`; 3 for the reviewers). The `AskSpec` loop has a person in it.

## C7 Reproducible

The two copies' summaries have identical `PASS`/`AMBIGUOUS` lines. For every path, the instance count (gen-reported 3, own-located 3, own-nospec 2, own-incomplete 3, the rest 1) and a hash over every instance data file and shared file are the same in a and b (`diff a.cmp b.cmp`: no difference).

## C8 Effort

From `LOG.md`: 2 direct validate attempts (one of them step 2), 14 `check.sh` runs, 34 min wall time (`logs/metrics.json`: 1522 s, $5.28). Dead ends:

- check 2 ran 10 min with `gen-unconfigured NOT ENDED after 300 s`, because generated paths lacked the required `repo` and `check.sh` did not see the CLI's refusal;
- check 9 and one other were stopped by hand;
- the first real run ended `checkFailed` at `FindSpec`, from a rule comparing `specRef` with `tried[0].ref`, so the rule was redesigned;
- `smoke` broke once when `own-badref` was added (the generator took `fixedPoint: no-such-branch` from it).

Most of these came from the scripts, not the session. Score 2.

## C9 Real agent: pass

`check.sh …/c claude real-issue` gave `PASS real-issue (reported)` in 42 s, with agent jobs for `Pin`, `FindSpec`, `FindStandards`, `ReviewStandards` and `ReviewSpec`, all claude. The path asks for the fixed point (answered `main`), and the spec comes from issue #42 through the fake tracker. The real `review.md` matches the outcomes:

- `## Standards` cites `CONTRIBUTING.md` for the float money, `console.log`, the missing JSDoc and the commit without an issue, and gives one smell as a judgement call ("Possible **Duplicated Code**").
- `## Spec` quotes spec lines for the expired code, the stacking codes and the missing rounding, plus scope creep for loyalty points ("not in the spec").
- The last line is `Summary: Standards: 5 findings (worst: …); Spec: 5 findings (worst: Expired codes are accepted…)`, one worst issue per axis and no ranking across them.

The run's shared data holds `axes/standards.md`, `axes/spec.md` and both summaries. The run had no agent loop; none was sent back.

## Findings

1. **skill, high**: required start parameters break generated paths silently. `reference/testing.md:22` says the generator fills a placeholder for a required start parameter. That held for the smoke path only. The `gen-*`/walk paths omitted `repo`, `cli run` refused with `parameters.repo is required`, and `check.sh` waited the full 300 s per path. FRICTION (21:05): "a required start parameter with no default (`repo`): the generated paths omit it, `cli run` answers `error: … parameters.repo is required`, and `check.sh` does not see that line: each such path waits its whole 300 s. testing.md says the generator fills a placeholder (true of the smoke path only). Gave `_params` in `cases.json`, which testing.md names for children only." Fix:
   - in `scripts/trace.mjs`/`check.sh`, report a `cli run` parameter error at once as `REFUSED: <message>`;
   - in `scripts/paths-needed.mjs`/`static.mjs`, fill a root's required parameters from `cases.json` `_params.<Root>` (else the placeholder) for every generated path;
   - in `reference/testing.md:36`, say `_params` also sets the root's start parameters and should be given whenever the root has a required parameter.
2. **skill, high**: generated paths and cases take their parameters from hand paths. The smoke generator and layer 2 both take start parameters from any path file. Adding `own-badref` gave the smoke path `fixedPoint: no-such-branch` and it failed. A hand case inherited the placeholder `specPath`. When the shared generator timed out with hand paths present, `walk-unconfigured` was built without the empty `trackerDoc` its route needs, and failed. FRICTION (21:19): "the smoke generator takes start parameters from any path file, `own-*` ones included: adding `own-badref` gave the smoke path `fixedPoint: no-such-branch`, and a path that passed before failed". FRICTION (21:07): "a hand case inherits the parameters of the generated path files". FRICTION (21:13): "with the hand paths present, the shared generator ran past its 240 s limit and wrote no path". Fix: in `scripts/static.mjs`/`cases.mjs`, take parameters only from `_params` and the route's own cases, never from `own-*`/`real-*` files; the walk fallback should use the route's decision cases (`CheckTracker` "no tracker") for its parameters. Change `reference/testing.md:36` "a case also starts from the paths' parameters" to match.
3. **skill, medium**: `reference/children.md:14` contradicts itself for contexts kept apart and omits the mechanism that makes them work. It asks the child root to declare every parameter as an input, and in the same paragraph to declare kept-apart material only on the leaf. The spawning state must still declare both axes' material among its reads, which is safe only because "Where this state sits" shows the spawning state's description and outcome, not its inputs. The session found this in `authoring.md`. FRICTION (20:51): "children.md says a child's root 'declares every parameter as an input' … and in the same paragraph that material kept apart goes 'only on the leaf that needs it'"; "The skill does not say this." Fix: in `children.md`, write the kept-apart recipe as one rule: the child root declares only the shared parameters; each axis's material is a parameter of the same name, empty for the other axis, declared on its leaf only; the spawning state's inputs are not shown to the child's agents; verify with one job's "Where this state sits".
4. **engine, medium**: the static walker ignores an inherited agent block. `static.mjs` `simulate` recognises an agent state only by its own `agent` block, so an inherited one (allowed by `chart.md`/`tables.md`) drops the agent's outputs, and `validate` gives no A3 for it. FRICTION (21:06). Fix: in `scripts/static.mjs`, resolve the agent block through ancestors as the engine does.
5. **engine, medium**: one blocked join hides every other branch in the generator. The shared generator reports seven unrelated items, `FindSpec:specMissing`, `AskSpec:noSpec` and more, all "not generated (CodeReview/Review: no child end makes its join take incomplete)". One unreachable join outcome abandons every branch, though `own-nospec` and `own-located` show those branches are generable. Fix: in the generator, skip only routes through `Review:incomplete`; give a stand-in-derived child end (a child ending `checkFailed`) when the child's chart has one.
6. **engine, low**: layer 2 does not try an optional-parameter decision both ways, and plays stand-in rows without the variables earlier rules `set` (`SET FAILS`). FRICTION (21:05, twice). Fix in `scripts/cases.mjs`: generate the present and absent case for each `has(params.x)` decision, and seed variables from the covering route's earlier `set`s.
7. **skill, low**: the `own-notnamed` path is `AMBIGUOUS` with `gen-unpinned-2` because it does not pin `"visits": {"AskPoint": 1}`. `reference/testing.md` could say that a hand path to an end shared with a generated loop path should pin the visit count of the loop's state.
8. **scenario, low**: the expectations list "ends: report written; failed early" and do not mention the no-tracker sentence. A reader may count `unconfigured` as an invention, though the skill's `people.md:25` prescribes it. Add "no tracker → an `unconfigured` end (or a notice and go on) is acceptable" to `expectations.md`.
