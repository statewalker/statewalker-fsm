# Evaluation: v1 / s4-code-review-skill (Formalize v1, ended `checkFailed`)

The run exported only `logs/`: no `processes/`, `paths/`, `MAPPING.md` or `RESULT.md`. As for fz7/s3, the library is scored from the run home. That is the root instance's `data/out` of run `379d82da-135f-42d5-9bf3-b563adcf02f4`, in `fzi/v1/s4-code-review-skill/home`. It holds 4 processes, 9 prompts, `logs/residue.json` and `logs/validate.txt`, and no paths. Anything that needs paths scores 0.

## Why it ended `checkFailed`

Machine time was 1256 s and cost was $9.03 (`logs/metrics.json`). Of that, `Detail/WritePhase` took 10 calls and $6.08: three rounds of three phases.

The root history (`instances/root/log/*.jsonl`) shows these steps:

1. **Step 17, `redoStates`.** Model's check found roles with no state ("role review coordinator is named by item I16 … but no state has it"). One rework.
2. **Design round 1, step 53: Validate `sendBack`.** The strict validator reported:
   - **D1** on the root `CodeReview`: `commits`, `diffCommand`, `fixedPoint` and `spec` are shared by states of different phases, "declared only at PinDiff, FixedPointPinning, SpecSource, TwoAxisReview; declare them in its cells".
   - **D5** on `PinDiff`: it "groups states that share no cell (6 cross it)".
   - **D5** on `PinDiff/FixedPointPinning`: it "shares 2 cells inside and 5 cross it".
   - Three noise lines: "out/logs/validate.txt does not mention process AxisReview / StandardsReview / SpecReview".
3. **Design round 2, step 65: Merge `sendBack`, `stageFlat`.** The text was: "the source's stage "1. Pin the fixed point" maps to PinFixedPoint, FixedPointGiven, AskFixedPoint, CaptureDiff, DiffReviewable, which share fixedPoint, resolves, diffEmpty and no composite of the phase groups alone: make the stage a composite". Detail had ungrouped `FixedPointPinning` to meet the validator's D5, and Merge's own check demanded the group back.
4. **Design round 3, step 72: `checkFailed`.** The third round of `triesDesign` failed. `FixedPointPinning` was back, and **D1** and the `PinDiff` **D5** were unchanged, plus the same three noise lines. `Formalize/Draw` `Validate checkFailed → ""` ended the run with nothing exported.

**Root causes (all checked against the code):**

- **D1 could not be fixed by any stage that was sent the fault.**
  - Each Detail child writes only its phase's composite. The root `CodeReview` is assembled by `Formalize/lib/merge.ts`.
  - `merge.ts` never declares the plan's `contracts.variables` in the merged root's `cells`: `grep cells merge.ts` finds only the `stageFlat` check.
  - So the four crossing variables stay undeclared at the common parent whatever the phases do. The fault "naming states" went to every phase each round.
  - s1 and s5 escaped this because they have one phase, which is the whole library: its Detail writes the root.
- **D5 on `PinDiff` is a Plan fault, sent to Detail.**
  - The plan put `CheckTracker` and `TellSetup` in one phase with the fixed-point stage, and they share nothing.
  - Detail is told "The plan's contract wins over what you would design alone" (`Detail/prompts/WritePhase.md`), so it cannot regroup the phase.
- **Two checks conflict.** Merge's `stageFlat` (a source stage whose states share cells must be a composite) and the validator's D5 width rule (a group whose cells mostly cross it hides nothing) pulled `FixedPointPinning` in opposite directions in rounds 1 → 2 → 3.
- **The noise lines are a false fault on every round.**
  - Under `--strict`, the validator prints no `valid:` line when it warns. I checked this: `cli validate --strict` exits 1 with only the two warnings, while the plain `validate` ends `valid: AxisReview, CodeReview, SpecReview, StandardsReview`.
  - `chartProblems` (`Formalize/lib/checks.ts:101`) then reports that each process is "not mentioned".

## Would v1.1 (4628441c) have avoided it?

**No for the failure; yes for the loss of the work.**

- **What is unchanged in v1.1:**
  - `Formalize/lib/merge.ts` is byte-identical to the snapshot's (`diff` reports nothing).
  - `chartProblems` still demands each process name in `validate.txt` (`lib/checks.ts:101`).
  - D and X warnings are still hard problems, not `advisory:` (`lib/checks.ts:108-110`), so `triage` cannot let them through at the bound.
  - `sendBack` still ends on `CHECK_FAILED` at the third design round (`triggers/formalize.ts:526-532`).
  - The same three rounds and roughly the same $6 of Detail would have been spent.
- **What changes:**
  - `Draw checkFailed → DrawFailed → Measure → Report` (`Formalize/process.fsm.json`). Path `formalize/paths/detail-fails.json` pins this: `Outcome:unverified`, with `## Stage failures` in RESULT.md.
  - So v1.1 would have exported the library unverified, with MAPPING.md and RESULT.md, instead of only logs.
- **A new defect that would have met it:** v1.1's static check **crashes on this very library** (below), so its Check and Measure would have had no `static:` line to report.

## Rerun

Copies `a`, `b` and `c` were made of the home's `out/processes`, with `logs/model/{states,cast,data,outside}.json`. They were run with frozen-v1's CLI and a copy of its `check.sh`, one after the other.

```
VALIDATE FAILED (logs/check/validate.txt):
warning D1 CodeReview CodeReview: "CodeReview" scopes cells its states share without declaring them: variable commits (CaptureDiff, FindSpec, Review) … variable spec (…); declare them in its cells (or inputs/outputs)
warning D5 CodeReview CodeReview/PinDiff: "PinDiff" groups states that share no cell (6 cross it): ungroup them, or group the states that share data
exit 1
```

- Copy `b` gave identical output.
- `cli build` succeeds.
- `check.sh --routes --cases` reports 12 `ROUTE MODEL` findings. These are the model's parallel Standards/Spec flow against the chart's spawn-and-join, for example "CodeReview/Review: the model moves to ReviewStandards (started: the Standards axis), the chart never does".
- It also reports 9 `RULE NO CASE`/`GAP` findings. Most of them are generator limits: `params.axis == "standards"`, and files no case makes.

**The repository's new `check.sh --static`, run on copy `c` with the repository's CLI:**

```
TypeError: must.get is not a function or its return value is not iterable
    at dataflowOf (scripts/dataflow.mjs:330:44)
```

- The cause is in the composite-outputs loop, which spreads `must.get(k)` for every edge source in `g.edges`.
- `fixpoints` (`dataflow.mjs:160`) never reaches some nodes, so their entry is undefined. These are `CodeReview/PinDiff/FixedPointPinning/AskFixedPoint#0`, `…/DiffReviewable#0`, `SpecSource/SpecFound#0`, `AskSpec#0`, `SpecReadable#0` and `TwoAxisReview/Aggregate#0-2`.
- **With that loop patched in a scratch copy** (`if (!must.has(k)) continue`), the check reports `static: 5 error(s), 34 warning(s) (4 processes, 15/33 states reached …)`:
  - `ERROR VALID D1 (strict)` and `ERROR VALID D5 (strict)`: these match my rerun and the run's own failure.
  - `ERROR RULE NO CASE CodeReview/PinDiff/CheckTracker: trackerFound` and two `REACH END UNREACHED` (`reviewed`, `notReviewed`): "reached only through an event no input produces (CheckTracker:trackerFound)".
- The rule is `outputs.event == "trackerFound" && trim(params.trackerDoc) != ""`, and `trackerDoc` defaults to `""`. The static check holds start parameters at their defaults, so it calls 18 states unreachable that any start with `--param trackerDoc=…` reaches.
- I count those 3 errors and 18 `REACH UNREACHABLE` warnings as false positives of the static check. It is a design point worth knowing, though: with default parameters the review always stops at `TellSetup`.

## Expectations

| Expectation | In the library? |
| --- | --- |
| Sequence: pin, find spec, find standards, two reviews in parallel, aggregate | Yes. `PinDiff` → `SpecSource` → `TwoAxisReview` (`FindStandards`, `Review` spawn, `Aggregate`). |
| Two children at once, each an agent with its own prompt; the smell baseline reaches Standards | Yes. `Review` spawns `AxisReview` for `["standards","spec"]`, and `ReviewStandards.md` carries the baseline (574 words, all 12 smells). There is an extra layer, though: `AxisReview` only re-spawns `StandardsReview` or `SpecReview` and copies their file. |
| Skipping Spec when there is no spec is a branch | Yes. `skipIf: item == "spec" && trim(vars.spec) == ""`, plus `SkipSpec` setting "no spec available". |
| Aggregation keeps two sections | Yes. The `Aggregate` rule checks `hasHeading(…,"Standards")`, `hasHeading(…,"Spec")` and "no spec available". |
| Git read by an agent with Bash or Read | Yes. `CaptureDiff`, `FindSpec` and `CheckTracker` have `Bash`. |
| Ends: report written; failed early on a bad fixed point; empty diff; spec skipped; ask loop | All present in the chart (`DiffReviewable notReviewed`, `AskSpec`↔`ReadSpec`). No path runs any of them. |
| Repository as a start input | Yes. `params.repository`, passed to the children. |

**Expert answers (7): all honoured in the library.**

- `cast:who-reports-no-spec`: `SkipSpec` / `skipIf`.
- `outside:tracker-access`: the `trackerDoc` parameter.
- `states:next:TellSetup`: `setupNeeded → ""`.
- `states:next:AskSpec`: the expert's re-ask, `SpecReadable specUnreadable → AskSpec` with `specNote`.
- `states:bound:Review = 1`: no rewrite loop, only the engine's malformed-output `revise`.
- `gap:conflict:I36+I78+I79`: Spec is not started.
- `gap:conflict:I6+I21`: `DiffReviewable`'s message says only committed changes count.

**Agent tiers (own or inherited):**

| Agent state | Tier and effort | Fit |
| --- | --- | --- |
| CheckTracker, PinFixedPoint, CaptureDiff | small/low (from `PinDiff`) | Fit. |
| FindSpec | normal/medium (root) | Acceptable. |
| ReadSpec, FindStandards | small/low | Fit. |
| Aggregate | normal/medium (`TwoAxisReview`) | Fit. |
| ReviewStandards, ReviewSpec | normal/medium (child roots) | Fit for judging against rules. |

No `agent.model` is set. No run of the library exists, so there is no "Where this state sits" from it to quote.

The Formalize Validate prompt that failed shows its own placement: "- Inside Formalize › Draw — Design the library top-down: plan its workflows, lifecycles and phases with their contracts and seams, detail every phase in parallel … a fault goes back to the phases at fault alone." It goes back to the phases at fault alone, even when the fault is the merge's or the plan's.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | Scored from the home library. It builds, and plain `validate` gives two warnings (D1, D5) plus `valid:`. `check.sh` stops at `VALIDATE FAILED`, and `--strict` fails. The export itself has no library at all. |
| C2 | 0 | No `paths/` exists: no path was written or run. |
| C3 | 2 | Every stage, decision, person and parallel group of the source is there. Lost point: the invented `AxisReview` process, a wrapper that routes on `axis` and spawns a second child, adds a process level the source does not have. The `ROUTE MODEL` lines show the chart departing from the run's own model. |
| C4 | 2 | The right primitives: asks, CEL decisions, `spawn` with `skipIf`, agents with `Bash`/`Read`, and `write` for the hand-back. Lost point: the hierarchy fails its own data-scope rules. The root does not declare the crossing cells (D1), and `PinDiff` is a phase whose children share nothing (D5). The two-level spawn adds two processes that hide nothing. |
| C5 | 3 | Imperative descriptions, an outcome on every state, one fact per event (e.g. "The decision read a non-empty diff against a resolving fixed point."), and every expert answer honoured. |
| C6 | 3 | No code. The only loops are through a person (`AskSpec`) or the engine's bounded `revise`. |
| C7 | 0 | Nothing ran. The two `check.sh` copies agree only on `VALIDATE FAILED`. |
| C8 | 0 | The run gave up: `checkFailed` after 20.9 min machine time and $9.03, 23 calls, 4 reworks (`redoStates`, two design send-backs, one repeated Detail round), 2 Validate rounds and 0 Verify rounds. Baselines: skill i16 23 and i17 22. |
| C9 | n/a | Not runnable: there is no path or fixture to run a real agent on. |

**Total: 12 / 24. C9: n/a (no paths).**

## Findings

1. **skill (high).** `Formalize/lib/merge.ts` leaves the root undeclared.
   - Problem: the plan's crossing variables never land in the merged root's `cells`, so every library of two or more phases that share a variable fails D1 under `--strict`. That fault goes to Detail children who cannot write the root.
   - Fix: in `merge.ts`, declare every `plan.contracts.variables` entry (with its schema and description) in the root's `cells`. Have `Formalize/triggers/formalize.ts` `Validate` send a D1 or D5 naming the root, or a whole phase, to Merge or Plan rather than through `faultsByPhase` to every phase.
2. **skill (high).** `stageFlat` and the validator's D5 contradict each other.
   - Problem: Merge's `stageFlat` (`merge.ts:484`) demands a composite for every source stage whose states share cells, while D5 refuses a composite whose cells mostly cross it. The two flipped `FixedPointPinning` across rounds 1–3.
   - Fix: drop `stageFlat` when the stage's composite would fail D5 (run the scope check on the candidate), or make `stageFlat` `advisory:` so Detail can contest it. In `Formalize/prompts/Plan.md`, say that a stage becomes a composite only when what it shares inside outweighs what crosses it. Plan's D5 on a phase (`PinDiff`) should send Plan back, not Detail.
3. **skill (medium).** The process-name check is false under `--strict`.
   - Problem: `chartProblems` (`Formalize/lib/checks.ts:101`, also in `Detail/lib/checks.ts`) reports "does not mention process X" whenever the strict validator warns, since it then prints no `valid:` line.
   - Fix: check the names only when `^valid:` is present, or have Validate's prompt also run a plain `validate` into the file.
4. **skill (medium).** The new static check crashes.
   - Problem: `.claude/skills/fsm-process-from-description/scripts/dataflow.mjs:330` throws a `TypeError` on any configuration in `g.edges` that `fixpoints` does not reach. That is any library where a static `NO CASE` cuts a route.
   - Fix: `if (!must.has(k)) continue;` before `const defined = …`.
   - Related false positive: start parameters with defaults are held at their defaults (`trackerDoc = ""` makes 18 states unreachable). Treat a parameter as free, over its schema, unless the path fixes it.
5. **skill (low).** Nothing is kept when Draw fails.
   - Problem: the export has nothing to evaluate. v1.1 fixes this (`DrawFailed → Measure → Report`), but the spending does not change.
   - Fix: cap Detail re-rounds when the same validator lines come back unchanged (compare the `reason` with the previous round's), going to `DrawFailed` after round 2 rather than paying a third ~$2 Detail round for an identical failure.
