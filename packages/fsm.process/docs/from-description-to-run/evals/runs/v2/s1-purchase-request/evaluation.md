# Evaluation: s1-purchase-request, Formalize v2

**Total 22 / 24. C9: not applicable** (the library has no agent states).

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 2 | 3 | 3 | 2 | 3 | 3 | 3 |

**Read this first: the result is probably contaminated.** The skill folder the formalizer was told to read holds a solved version of this same scenario (finding 1). The scores describe the library as delivered. They are weak evidence of what v2 does on a source it has not seen.

## What was judged, and how

- I had no shell. The reruns in `s1-purchase-request/a` and `/b` (`check-a.txt`, `check-b.txt`) were made for me. I read their outputs and traces.
- The work folder, and the two copies, already held an `evaluation.md` and an `evaluation.json`. I did not open them.
- File equivalents: `mapping.md` for `MAPPING.md`, `report.md` for `RESULT.md`, `library/` for `processes/`. `logs/shared/`, which the brief mentions, is not in the folder; the design and model files at its top level were used instead.
- There are no `FRICTION:` lines to quote, since there is no `LOG.md`.

## Scores and evidence

### C1 Valid and built: 3
- `check-a.txt:1` and `check-b.txt:1`: `validate: ok; build: ok`. `logs/check/validate.txt`: `valid: PurchaseRequest`, with no warning.
- `routes: ok (14 pairs, 6 covering routes)`; `cases: ok (5 table leaves, 423 cases)`.
- The `MAPPING.md` complaints in the same output concern the mapping file, not the library. They are counted under C5.

### C2 Every path runs: 2 (5 of 6 expected paths)

| Expected path | Shown by | Result |
| --- | --- | --- |
| Small, approved, ordered | `ordered` (amount exactly 1000) | PASS |
| Large, both approve, ordered | `questions-repeated` (1000.5) | PASS |
| **Manager rejects** | **none** | **missing** |
| Finance rejects | `finance-rejects` | PASS |
| Send back, then approve | `questions-repeated` (inside a longer loop, no path of its own) | PASS |
| Same question twice, request resubmitted unchanged | `questions-repeated` (rounds 2 to 4) | PASS |

- `check-a.txt:11`: `unproved PurchaseRequest: 3 of 14 pair(s) no path's trace takes … ManagerReview/Review:rejected, ManagerReview/Review:reask, FinanceReview:reask`.
- `mapping.md:4` says `manager rejects: none`, and `report.md` lists it under Untested. The gap is disclosed, yet the verdict is `verified`.
- The rule itself is sound: the generated cases produce `rejected` 113 times for `Review`. No run shows it.

**Quality of the path checks.** There are no `AMBIGUOUS` lines.
- `ordered` is told apart by `AnswerQuestion: 0` and `FinanceReview: 0`, and tests the 1000 boundary.
- `finance-rejects` is pinned by `FinanceReview:rejected`, `!PlaceOrder` and `financeDecision: reject`.
- `questions-repeated` pins the edited request in `review#2`, the amount 1000.5 and finance's decision in the order form.
- Weak check: `managerDecision: approve` in `ordered` and `finance-rejects` repeats what their routes already prove.
- `questions-repeated` is overloaded: 18 answers, six of them declines, and four send-backs. One failure there would hide which behaviour broke.

### C3 Fidelity: 3
Every stage of the source is in the chart, and no stage or end is invented.

| Source | Chart (`process.fsm.json`) |
| --- | --- |
| Requester gives what, why, euros | `FillIn` (31-85) |
| Manager approves, rejects, sends back with a question | `Review` (115-180) |
| Requester answers by editing, back to the manager | `AnswerQuestion` (181-231), form pre-filled |
| Above 1000, finance approves or rejects, no send-back | rules at 157 and 164; `FinanceReview` (234-284) |
| Whoever orders records the number | `PlaceOrder` (285-331), role `orderer` |
| Ends when ordered or rejected | two root ends, `ordered` and `rejected` |

A decline by the manager or finance goes to `rejected`, an end the source names. A decline by the requester or orderer asks again, which follows answers q3 and q5.

Small gap in `mapping.md`: the opening sentence and the sentence on how a request ends have no row.

### C4 Right primitives: 3
- All five leaves are forms addressed to a role. The amount decision is a rule. There is no invented agent, child or timer.
- **Hierarchy.** `ManagerReview` is the only composite, and it is a real region: `Review` and `AnswerQuestion` share its private cell `managerQuestion`. It has a description, an outcome, and outputs its leaves write (`managerDecision` by `Review`, `request` by `AnswerQuestion`). The single-state phases of the design were rightly flattened.
- **Agent states, tiers and efforts:** none exist, so there is nothing to list and no "Where this state sits" section to quote. No `jobs/agent.*.json` was produced.
- Minor: the `Review` form shows the manager neither their earlier question nor that the request has been resubmitted (line 142). In the trace, `review#3`, `#4` and `#5` are identical.
- Minor: 1000 is written into two rules, two event names and several texts. It is not a parameter with a default, as `reference/chart.md` advises.

### C5 Goals and events: 2
- Good: descriptions are imperative, outcomes are checkable facts, and each fact has a state that produces it.
- **No `Goals` section.** `check-a.txt:4`: `` `PurchaseRequest` can end on `rejected`, `ordered`, which Goals does not name ``. Step 3 of the skill was not recorded, and `check-a.txt:3` lists 16 state and event keys missing for want of a `MAPPING.md`.
- `approvedUpTo1000` and `approvedAbove1000` each describe two facts: the manager's decision and the amount's side of the limit (lines 156, 163).
- The `ManagerReview` output `managerDecision` is described as "approve, reject or sendBack" (line 101), but it can never be `sendBack` when the composite ends.

### C6 Code: 3
- No code files: every leaf is a rule table. Rules read only the leaf's own form and declared inputs.
- Rules within a leaf exclude each other. `set` writes plain values, with no counters.
- Every loop has a person in it. The case layer reports no `NONDET`, `IMPURE`, `GAP` or `DECLINE`.

### C7 Reproducible: 3
Copies `a` and `b` give the same results on all three paths: the same ends, steps, visits, variables and form texts, with `children: {}` and `files: {}`. The bundle hash is the same too (`c0b3d82b…`).

### C8 Effort: 3
- `logs/metrics.json`: 21 agent calls, **0 reworks**, one question round, one join, no send-backs. `ValidateLibrary` and each proof state were visited once.
- Machine time was 662 s (687 s wall, 25 s waiting on the expert), at a cost of $3.88.
- `WriteLibrary` took 158 s and $1.41, 36% of the cost.
- The one refused answer (`driver.log:5`, `value.answers must be a string`) came from the expert's side of the harness.
- Limit of the evidence: checks run inside the `WriteLibrary` and `WritePaths` calls are not recorded.

### C9 Real agent: not applicable
There are no agent states. It was also not run.

## Does the library honour each expert answer?

Yes, all six.

| Question | Answer | In the library | Shown by |
| --- | --- | --- | --- |
| q1 | No limit on send-backs | No counter or bound; the same three choices each time | 4 send-backs in `questions-repeated` |
| q2 | A separate orderer | `PlaceOrder` is addressed to `orderer` | every `ordered` path |
| q3 | Stays approved and waiting | A decline of `PlaceOrder` asks again; it has no reject | 2 declines in `questions-repeated` |
| q4 | No deadlines | No ask declares one | by reading |
| q5 | No withdrawal | Requester declines ask again | 2 declines each at `FillIn` and `AnswerQuestion` |
| q6 | Wait for the manager | `Review` goes to the manager only | by reading |

The suggested default for q1 was a limit of 3. The expert overrode it, and the library followed the expert.

## Findings

1. **skill, high: the skill folder contains the answer to this scenario.** `scripts/test/purchase/` holds a full `PurchaseRequest` process with six paths and a mapping. `WriteLibrary` and `WritePaths` are told to read `skillDir`, and `params.json` points it at the frozen copy, which has the same fixture. The output matches it word for word:
   - "Say what you want to buy and why: neither may be blank."
   - "Your question to the requester, when you send the request back."
   - the sample request "Standing desk" / "Back pain at a fixed desk", and the number `PO-1001`

   The history is cut too short to show the file being read, so this is a strong inference, not proof. *Fix:* move the fixture out of the skill folder (for example to `packages/fsm.process/tests/`) or base it on a process that is not an evaluation scenario, then rerun s1.
2. **skill, high: the path guidance lets a named outcome go unrun.** `reference/testing.md`, "Paths to write", asks for one happy path per root and says "Declines, bounds, send-backs and re-asks need no path". Nothing asks for a path per decision that ends the run, so the manager's rejection was dropped. *Fix:* add "each way into an end that the source names, one path per person or decision that can cause it".
3. **skill (Formalize v2), high: `WritePaths` contradicts itself.** Its outcome in `process.fsm.json` promises "one for each end". Its prompt says "Write only these paths" and lists happy paths, loops, crossings and answers. `CheckCoverage` then says to list no entry for other ends, so `verified` is reached with a gap the report itself admits. *Fix:* see change 1 below.
4. **skill (Formalize v2), medium: the mapping does not have the skill's shape.** `WriteReport.md` asks for a three-column table only: no Goals, no Cast, no event names, and the file name is one `check.sh` does not find. No state reacts to the resulting messages. *Fix:* see change 2 below.
5. **skill, medium: `--paths-needed` is too generous before the first run.** In `scripts/paths-needed.mjs`, `entered` returns true when a path has no trace. On the fresh copies, `ordered` is credited with covering `financeDecision` although it never enters `FinanceReview`. `WritePaths` consults this list before any trace exists. *Fix:* with no trace, use the path's `route` and `visits`, or report the crossing as "not yet known".
6. **skill, low: the case count depends on leftover logs.** The session reports 1269 cases and a fresh copy 423, exactly a third. `cases.mjs:414` repeats the cases for up to three earlier traces. *Fix:* print the count without trace variants, or say how many traces were used.
7. **scenario, low: "send back once then approve" is ambiguous** when a longer loop path contains it. *Fix:* say in `expectations.md` whether a path that sends back more than once counts.

## Top three changes to Formalize v2

1. **Require a path for every way into an end.** In `Formalize/prompts/WritePaths.md`, add "one path for each state and event that leads to an end the source names". In `Formalize/prompts/CheckCoverage.md`, list each of these as a coverage entry, using the `unproved` line of the check. The `coverage` output in `Formalize/process.fsm.json` needs a new `end` kind. This would have raised C2 to 3.
2. **Write the skill's mapping, and check it.** In `Formalize/prompts/WriteReport.md`, write `MAPPING.md` in the shape of `example/MAPPING.md`, with Goals, Cast and a row for every sentence, and run `check.sh --mapping`. In `Formalize/process.fsm.json`, make the `reported` rule require a clean result. This addresses the main C5 fault.
3. **Hold the writer to one fact per event and to showing earlier work.** In `Formalize/prompts/WriteLibrary.md`, add three checks to its list before reporting: each event states one fact; a repeated review form shows what was asked before; a limit from the source is a parameter with a default. This addresses the rest of C5 and the two minor points under C4.
