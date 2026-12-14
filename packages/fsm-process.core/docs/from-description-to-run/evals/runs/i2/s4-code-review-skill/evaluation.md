# Evaluation — i2 / s4-code-review-skill

The evaluator reran everything on copies in a scratch folder (`a`, `b` with scripted agents; `c` with one path on the real `claude` agent). The work folder itself was not changed, except for this file and `evaluation.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: CodeReview, SpecReview, StandardsReview`, with no warning lines. |
| C2 | 2 | All 12 paths PASS on both copies (`bad-ref (badRef)`, `empty-diff (emptyDiff)`, `reported-no-spec (reported)`, five `reported` variants, `cancelled` ×2, `failed`, `childFailed`, `setupNeeded`). The expected ends are covered: report written, bad fixed point, empty diff, and no spec (Spec skipped). The expected loop is not covered: "asking for a missing spec is a loop until given or declined" has no path, because the chart has no such loop (MAPPING.md:41 "Loops: None"). That makes 4 of 5 expectations. |
| C3 | 2 | Every stage of the source has a row and a state (MAPPING.md rows 1–14): pin, ask for the fixed point, fail early via `badRef`/`emptyDiff`, the spec search order, asking for the spec, standards, the smell baseline (all 12 smells and both rules are in `StandardsReview/prompts/StandardsCheck.md`, checked line by line), the parallel group, the skip branch, and aggregation without reranking (`report.md` of `reported-no-spec` has `## Standards` and `## Spec`, with "No spec available"). Omission: the ask for the spec is not repeated when an answer names nothing usable. A blank path becomes `noSpec` (triggers/code-review.ts:66-71), and an unreadable spec ends the whole review `childFailed`. The interpretations are documented (RESULT.md:33-42): `setupNeeded` as a hard stop before pinning is a choice the source does not make. |
| C4 | 3 | People are `asks` (`AskFixedPoint`, `AskSpec`). Decisions are triggers (`CheckTracker`, `RouteFixedPoint`). The two axes are child processes spawned in one handler (`Review`, code-review.ts:23-38), and Spec is not spawned when there is no spec. Agent states have prompts, stand-ins and tools: `Bash`/`Read` for git, and `Write` in the children that write `review.md`. The repository is the start parameter `repo`. Results come back through shared data (`reviews/<axis>.md/.json`). Minor: the `Review` handler reads `tracker`, which is not listed in `Review`'s inputs. |
| C5 | 3 | Descriptions are imperatives and outcomes are checkable. Each event names one fact. MAPPING.md:54-80 matches each composite's outcome facts to its children. The one blemish is that `reviewFailed` is declared but can never fire (see the findings). |
| C6 | 3 | Each trigger reads only its watch keys (`job:${k}` under `job:*`) and returns one event. Spawn keys are fixed (`standards`, `spec`). The publish handlers write only on change, with the version. There are no counters and no loops. The only import is `@statewalker/fsm-process.core/triggers`. |
| C7 | 3 | Both copies give the same end for all 12 paths. Instance counts match (1, 2 or 3 per path: `inspect` output is identical once ids and times are removed). The data files match by md5: `report.md`, `review.md`, `shared/reviews/*`. |
| C8 | 2 | LOG.md:30-32 records 4 validate runs (2 standalone and 2 inside check.sh) and 2 check runs. The first check run had 2 failures: one was a rule-1 error (`cancelled-spec`) and the other a wrong expectation for the dead `reviewFailed` branch. The session took about 6 minutes. LOG.md:3 says the early entries were reconstructed after the fact. |
| **Total** | **21 / 24** | |
| C9 | pass | Copy `c` had a single path, `real-spec-arg`: `fixedPoint=main`, `specPath=specs/retry.md`, and a real git repository in the scratch folder (main plus 2 commits on `feature/retry`, `CONTRIBUTING.md`, the spec). `check.sh <c> claude` printed `PASS real-spec-arg (reported)`, and `inspect` showed root, root.1 and root.2 all completed. SearchSpec found the spec from `specPath` without asking. In `report.md`, Standards reports 4 findings (the empty `catch` breaking CONTRIBUTING.md, the `Do_Thing` name) and Spec reports 4 findings (no rethrow, fixed back-off, retry count), each quoting its spec line. |

## Expectations

- Sequence (pin, then spec, then standards, then parallel reviews, then aggregate): met (`CodeReview/process.fsm.json` transitions).
- Asks when the fixed point is absent, and fails early on a bad ref or an empty diff: met (`Pin`; paths `reported-asked-fixed-point-spec-arg`, `bad-ref`, `empty-diff`).
- Two children at once, each an agent state with its own prompt; the baseline reaches Standards: met.
- No spec → Spec child not spawned: met (`reported-no-spec`; its report says "No spec available").
- No merge or rerank, two sections: met (`Aggregate`).
- Git read by agents with declared Bash/Read: met.
- Repo as a start input: met (`repo`). C9 confirms the real agent used it.
- Asking for a missing spec loops until given or declined: **not met.**

## Findings

See `evaluation.json` for the full text of each finding.

1. **skill (high).** No rule makes an "ask for X" step repeat until X is given or the person declines, so the session saw no loop (MAPPING.md:41). Fix: add an "ask until given or declined" pattern to `reference/patterns.md`, and have SKILL.md step 1 count such asks as loops.
2. **skill (medium).** The join example in `reference/code.md` returns `sectionFailed`, but the engine's `childFailed` always wins, so that branch is dead. `job:*` and `child:*` are both shown as joins, with no word on which to use. The session logged this as FRICTION, and it cost one failing check run. Fix: drop the failure branch from the join example, say that `childFailed` arrives first, and name one join idiom.
3. **skill (medium).** No document says how a scripted stand-in makes an agent state fail (it throws). The session learned it by reading the engine source. Fix: one line in `reference/testing.md`.
4. **skill (low).** `reference/patterns.md` uses this scenario's own names (`StandardsReview`, `SpecReview`). The scope of P2's string-literal rule is unclear.
5. **scenario (low).** The loop expectation, and the expected behaviour when no tracker is given, are not grounded in the source's words.
