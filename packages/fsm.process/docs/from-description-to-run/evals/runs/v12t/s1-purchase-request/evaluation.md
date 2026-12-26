# Evaluation: v12t / s1-purchase-request (Formalize export)

**Total 16/24. C9: not applicable (no agent states).**

The chart is faithful, minimal and statically clean. The export is broken as a deliverable: it has no `paths/` folder, so no path can be rerun and the receiver's `check.sh` exits 1. This one packaging fault costs C2 and C7 all their points.

How it was judged:

- The evaluator had no shell. The reruns on copies `a` and `b` were made beforehand (`check-a.txt`, `check-b.txt`). Everything else was judged by reading.
- Formalize has changed in the repository since this run. Causes were traced in the version that ran (`frozen-v12t`, bundle `575dab03…`), then compared with the working tree.

| Criterion | Score | In one line |
| --- | --- | --- |
| C1 Valid and built | 3 | `validate: ok; build: ok` on both copies, no warning |
| C2 Every path runs | 0 | no answers file in the export; nothing could be rerun |
| C3 Fidelity | 3 | every step, person, decision, loop and end is present; nothing invented |
| C4 Right primitives | 3 | forms for people, a table for the amount, no agent, no child |
| C5 Goals and events | 2 | one outcome is a rule rather than a fact; the verdicts named in outcomes are not recorded |
| C6 Code | 3 | tables only; 1175 cases, no finding |
| C7 Reproducible | 0 | no path to run twice; only the build and static layers reproduce |
| C8 Effort | 2 | 440 s of machine time, two avoidable reworks (about 118 s) |

## Evidence

### C1: 3

- `check-a.txt:1-3` and `check-b.txt:1-3`: `validate: ok; build: ok`, `routes: ok (PurchaseRequest 18 pairs, 8 covering routes…)`, `cases: ok (6 table leaves, 1175 cases…)`.
- `a/logs/check/validate.txt` and `b/logs/check/validate.txt` hold only `valid: PurchaseRequest`.

The command as a whole still ends `exit 1`, because of the missing paths (C2).

### C2: 0

- The work folder has no `paths/`. The rerun says `keep 0 of 0 paths`, `2 decision branches, 0 taken by a path`, then `FAIL * (path file is not valid JSON)` and `exit 1` (`check-a.txt:4-9, 31-32`; `check-b.txt` the same).
- `RESULT.md:14-24` lists eleven `PASS paths/gen-….json` files as evidence. None of them is in the export.

**Cause.** In the version that ran:

- `Check.md:7` runs `check.sh --static --paths out`, which writes `out/paths/gen-*.json` in the agent's temporary folder.
- The `Check` state's `outputs` (`process.fsm.json:2530-2552`) declare only files under `out/logs/check/`, so the engine did not keep the paths. The run bundle never mentions `out/paths`.
- `Report` then copied `out/` without them, and no stage ran the check on the exported folder.

**What the run did have.** `logs/check/static.json` embeds the eleven path files with `PASS`. That is the run's own claim, not a rerun, so it earns no points. Against `expectations.md` those files would cover:

| Expected path | Embedded path | Remark |
| --- | --- | --- |
| Small, approved, ordered | `gen-ordered-3`, `-4`, `-6` | only with a re-ask on the way; there is no plain small path |
| Large, approved by both, ordered | `gen-ordered-1` | cost 1001 |
| Manager rejects | `gen-rejected-3` | declines the form; `decision: "reject"` is never answered |
| Finance rejects | `gen-rejected-1` | declines the form; `decision: "reject"` is never answered |
| Send back once, then approve | `gen-ordered-2` | complete |
| Send back twice, second time unchanged | none | `gen-ordered-5` sends back once, with one unchanged answer asked again |

**Quality of the checks.**

- Each file pins its full `route`, so the checks are not vacuous.
- They hold no `vars` or `forms` check. The rerun's two `NEEDED` lines say so: `request` and `managerQuestion` are never checked where they are used.
- `AMBIGUOUS` lines could not be produced, since nothing ran.

### C3: 3

| Source | Chart |
| --- | --- |
| Requester gives item, reason, cost | `FillIn` |
| Manager approves, rejects or sends back with a question | `ManagerReview`; a send-back without a question is asked again |
| Requester edits, back to the manager | `AnswerQuestion`, showing `${vars.managerQuestion}`, pre-filled, `edited` to `ManagerReview` |
| Above 1000 euros, finance too | `CheckAmount`: `vars.request.cost > params.financeThresholdEur` (default 1000), strict |
| Finance approves or rejects only | `FinanceReview`, enum `approve`, `reject` |
| Order number recorded | `Order`, `orderNumber` |
| Ends | `ordered`, `rejected` |

- Declines go to the source's own `rejected` end, which the rubric allows.
- `MAPPING.md` agrees with the chart row by row.
- An unchanged resubmission is asked again. This differs from the robustness line of `expectations.md`, but it follows the expert's answer, given as `fact`. It is recorded as a scenario finding, not a deduction.

### C4: 3

- Every person's step is a form addressed to one role. The amount is a decision table, and the threshold is a parameter.
- There is no agent and no child process, as the expectations ask.
- **Hierarchy:** six leaves directly under the root, no composite. That is right here: all six share `request`, which the root declares in `cells`. The one group tried, `FinanceApproval`, shared no cell of its own and was removed.
- **Outputs flowing up:** the root declares `orderNumber`, which `Order` writes.
- **Agent states, tier and effort:** none (`logs/coverage.json`: `"agentStates": []`). There is therefore no agent prompt and no "Where this state sits" section to quote.

### C5: 2

Descriptions are imperative, and each event description names one fact. Two small gaps:

- `CheckAmount`'s outcome is a routing rule, not a fact left behind: "A cost above financeThresholdEur goes to the finance team; any other cost goes to ordering." (`process.fsm.json:381`). The model had the fact: "The request's cost in euros is compared with 1000" (`logs/model/states.json:72`).
- The outcomes of `ManagerReview` and `FinanceReview` name a verdict (`:198`, `:405`), but no variable holds it. It can only be read from the event taken.

### C6: 3

- There is no code. Rules read only their own form, `vars.request` and one parameter.
- The case layer found no gap, no nondeterminism and no unreachable rule (`a/logs/check/cases.json`: `"findings": [], "warnings": []`).
- Every loop passes through a person, who can decline.

### C7: 0

The criterion compares two runs of every path, and there is none to run. What can be compared is identical: the same bundle hash (`07c4a17a…`), 18 route pairs and 1175 cases on both copies.

### C8: 2

From `logs/metrics.json` and `logs/formalize-history.txt`:

- wall 459 s, expert 19 s, **machine 440 s**; 16 agent calls, 2 of them reworks; 2.11 USD;
- one question round (3 questions), two `Validate` visits, one `Check`, one `Verify` round.

| Rework | Time | Reason given |
| --- | --- | --- |
| `Detail` revise, 19:08:05 to 19:09:05 | 60 s | `CheckAmount.aboveThreshold: a measure event is sent by (clock) or (check), not "(decision)"` |
| `Draw` sent back, 19:09:13 to 19:10:11 | 58 s | `composite FinanceApproval declares no outputs…`, with `D5 … groups states that share no cell` |

Neither came from the source; both came from Formalize's own instructions (changes 2 and 3 below). The second is a small dead end: a composite planned, drawn, then removed. The process still finished in one check round.

### C9: not applicable

The library has no agent state, and no real-agent run was made.

## Expert answers

All three are honoured; none was overridden.

| Question | Answer | In the library |
| --- | --- | --- |
| `cast:who-orders` | a separate orderer (`assume`) | role `orderer` on `Order`; listed as an assumption (`RESULT.md:80`) |
| `states:decline-after:Order` | `rejected`, no separate end (`fact`) | `Order` declined gives `rejected` |
| `states:condition:AnswerQuestion` | must differ; any edit is enough (`fact`) | `edited` requires a changed item, reason or cost; otherwise the form is asked again with a message |

The third went against Formalize's recommended option, and the library followed the expert. One nuance: values are compared after `trim`, so an edit of spaces alone does not count.

## Top three changes to Formalize

1. **Export the paths, and check the export.**
   - Files: `formalize/processes/Formalize/process.fsm.json` (state `Check`, `outputs`) and `prompts/Report.md`.
   - Declare `out/paths/*.json` as an output of `Check`. In `Report`, run `check.sh <target>` on the exported folder and refuse `formalized` unless it exits 0.
   - The working tree (v1.3) already has both changes. They were not exercised by this run, so confirm them on s1.
2. **Remove the sender contradiction.**
   - Files: `formalize/processes/Detail/prompts/WritePhase.md:24,35` and `lib/checks.ts:86` in both `Detail` and `Formalize`.
   - The prompt gives a route on data the sender `(decision)`, while a `measure` event must be sent by `(check)`. An amount threshold is both. Accept `(decision)` for a `measure` event, or say which wins. Still present in the working tree. Cost here: 60 s.
3. **Do not plan a composite the validator will refuse.**
   - Files: `formalize/processes/Formalize/prompts/Plan.md:23` and the `CheckPlan` stage.
   - `shares` is defined as what two or more states *use*, so the plan listed `request` for "4. Finance approval", and a stage with `shares` becomes a composite. Exclude cells written outside the stage. The working tree adds a D5 test to `WritePhase.md:77`, but the plan's definition is unchanged. Cost here: 58 s.

## Findings

| # | Target | Severity | Finding | Fix |
| --- | --- | --- | --- | --- |
| 1 | skill (Formalize) | high | The generated paths are missing from the export, and `RESULT.md` cites them as evidence. | Change 1 |
| 2 | skill (Formalize) | medium | `(decision)` and `(check)` conflict for a threshold decision. | Change 2 |
| 3 | skill (Formalize) | medium | The plan's `shares` leads to a composite that D5 refuses. | Change 3 |
| 4 | skill | medium | With no path file, `check.sh` reports `FAIL * (path file is not valid JSON)` after a Node stack trace. The real fault, no paths, is not named. | `scripts/check.sh:120` (working tree): when `paths/*.json` matches nothing, print `NO PATHS: <work>/paths holds no path file` and exit 1 |
| 5 | skill | medium | In the version that ran, `rejected` counted as covered by a decline alone, so `decision: "reject"` was never run for the manager or finance. | `scripts/smoke.mjs`: cover each way of a rule. The working tree does this (`:1155-1165`); confirm on s1 |
| 6 | skill | low | `FinanceReview:reask` is reported as a path that could not be made, and `RESULT.md` lists it for the owner to judge. No valid answer can cause it: the field is a required enum, and the case layer produced no `reask` there. | `scripts/smoke.mjs:1120-1122`: skip a re-ask the case layer never produces |
| 7 | skill | low | Loops are generated once only, so sending back twice is never run. | `scripts/smoke.mjs:1123-1153`: for an unbounded loop through a person, also generate two turns |
| 8 | skill (Formalize) | low | `CheckAmount`'s outcome is worded as a rule. | `Detail/prompts/WritePhase.md:78`: a decision's outcome is the fact found, never where each branch goes |
| 9 | engine | low | The sequence diagram notes `again: FinanceReview —approved→ Order`, which is not a loop (`RESULT.md:116,119`). Any edge to a state already visited breadth-first is called a return. | `packages/fsm.process/src/definitions/scopes.ts:1092-1093`: note `again` only when the target can reach the source |
| 10 | scenario | medium | The robustness line expects an unchanged resubmission to reach the manager. The expert, reading the same source, ruled the opposite as a fact. | `s1-purchase-request/expectations.md:9`: accept either reading, provided the process never gets stuck and follows the expert's answer |

There are no `FRICTION:` lines to quote: a Formalize run has no session log. The send-back reasons above stand in for them.
