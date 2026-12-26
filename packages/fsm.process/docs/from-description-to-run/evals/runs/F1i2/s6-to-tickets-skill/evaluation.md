# Evaluation: s6-to-tickets-skill, F1i2 (F1 fractal HFSM formalizer)

Evaluator reruns are in `/tmp/claude-0/s/064936123472/scratchpad/f1/F1i2/s6-to-tickets-skill/eval/s6-to-tickets-skill/`:

- `scripts/` is the frozen copy of the skill's scripts.
- `a/` and `b/` are fresh copies of the work folder.
- `c/` is a copy with evaluator paths `ev-*` and their stand-in rows.

All runs used `FSM_CLI=…/cli.mjs CHECK_JOBS=2`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` → `valid: ToTickets`. `cli build processes --home …/b-buildhome` → `ToTickets 1d4ffac…`. check.sh prints `validate: ok; build: ok`. |
| C2 | 1 | `check.sh --static --paths a` reproduces the session: `paths: 8 generated for ToTickets (8 pass, 0 fail), 5 not generated; ends 2/3, decision branches 12/14`, with `not generated end published`. The default `check.sh a` stops with `LAYERS FAILED` (RULE GAP/SET FAILS on PickNext and WriteFile; `BRANCH PickNext:published` and `PickNext:fileDue` not taken). With `CHECK_LAYERS=0`, all 8 gen paths PASS on a and b. Expected ends and loops: published ✗, declined ✓ (gen-cancelled-1/-2/-4), revise loop ✓ (gen-cancelled-3), cycle caught ✗ (gen-checkFailed fails at CreateIssue, not at a cycle), agent failing ✗. The static check witnesses all 5 ends (`5 ends witnessed`). That is 2 of 5 covered by runs, raised to 1 by the static witnesses. The chart itself is sound: evaluator paths `ev-local`, `ev-issue`, `ev-cycle` and `ev-fail` all PASS (see below). |
| C3 | 2 | Every stage of the source is in MAPPING.md and the chart: setup check and notice, gather/explore, draft, quiz loop, publish branch (local/real), dependency order, ready-for-agent label, parent untouched (CreateIssue prompt step 5). One invention: `AskSource`, which MAPPING.md admits has "no source sentence". "Work the frontier" is left out with a reason (q3), which is fair. |
| C4 | 2 | People are `asks` (TellSetup, AskSource, QuizUser). Decisions are tables (CheckSetup, PickNext). Agent work has prompts and stand-ins. Local files are an engine `write` (WriteFile). The real tracker is an agent with `Bash`. Per-ticket publishing is a sequential frontier loop; MAPPING.md calls it "one ticket at a time" but does not say why there is no child per ticket. Tiers: root normal/medium; **GatherContext normal/medium** (exploration and extraction: fair); **DraftTickets big/high** (design: right); **CreateIssue normal/low** (mechanical tracker calls with clear rules: small/low would fit better; this is not a fault). Hierarchy: the rough parts Breakdown and Publish are real phases sharing `tickets/featureSlug/sourceIssue`, but `flattenD5` flattened both. The library is one flat chart with no composites, so no outputs flow up. The wide-refactor sequence is prose in the prompt, not a structured output. |
| C5 | 2 | Descriptions are imperatives. Outcomes are mostly checkable (DraftTickets: "each blocked only by tickets of the list whose ids sort before its own"). Faults: `CheckSetup.setupAbsent` joins two facts (mapping lint, still present); CheckSetup's outcome "known to be missing, or fit to go on with" is vague. There are no composites to judge. |
| C6 | 2 | There is no hand-written trigger code; every decision is a CEL table, and the only import is the stand-in player. Loops are bounded (agent rounds max 3; PickNext adds one ticket per lap). Rule findings remain: `PickNext issueDue … index 0 >= size` in 54 fuzzed cases, and WriteFile `set` reads an absent `current`. Both are unreachable by reasoning and not guarded. The leaf output `reference` overwrites the start parameter `reference` (`DATA UNCHANGED OUTPUT`; ev-issue's final vars hold `"reference":"#02"`). |
| C7 | 3 | The 8 paths ran on copies a and b with the same results. `route:`, `visits:` and `vars:` lines are identical per path once run ids are stripped. Each home has the same instance count, and no path writes files. |
| C8 | 2 | `logs/metrics.json`: wall 913 s (machine 896 s, expert 17 s), 10 agent calls, `reworkCalls: 3`, Check ran 2 times, $4.09. There were no direct validate runs. Dead ends: one Verify `fault` round re-refined Breakdown (step 20). The `published` gap still was not fixed and was then downgraded. Report revised twice on a mapping lint it could not fix (history steps 32–33). |
| C9 | pass | See below. |

Total: **17 / 24**.

## Evaluator paths (copy c)

`check.sh c ev-local ev-issue ev-cycle ev-fail` (scripted, `CHECK_LAYERS=0`):

```
PASS       ev-local (published)
PASS       ev-issue (published)
PASS       ev-cycle (checkFailed)
PASS       ev-fail (failed)
```

- ev-issue route: `… PickNext -issueDue-> CreateIssue -created-> PickNext -issueDue-> CreateIssue -created-> PickNext -published-> (end)`.
- ev-cycle route: `DraftTickets -revise-> DraftTickets -revise-> DraftTickets -checkFailed->`. The cycle is caught by the `drafted` rule `t.blockedBy.all(b, b < t.id …)` (process.fsm.json:544).
- ev-local wrote `.scratch/notes/issues/01-store-a-note.md` and `02-delete-a-note.md`. The second has `**Blocked by:** 01: Store a note` and `**Status:** ready-for-agent`. That is the source's template, numbered in dependency order.

## C9 (real agent)

- The generated path `gen-cancelled-3` (the revise loop through the person) was run with `claude` and the F1 shim on PATH. Result: `NOT ENDED gen-cancelled-3 (expected cancelled; waits on nothing: ToTickets/TellSetup)`. The generated params are only `{tracker:{kind:"x"}}`, with no plan and no triageLabels. GatherContext correctly answered `labelsAbsent`, and TellSetup then waited for the notice answer the path did not give for that route. This is a generator fault, not a library fault.
- An evaluator path `c/paths/ev-real.json` was then run with `claude`. It has local tracker, triageLabels and a three-capability plan, then answers revise "Merge the filtering and renaming tickets into one ticket." followed by approve. Result: **PASS ev-real (published)** in 48 s.
  - Route: `… DraftTickets -drafted-> QuizUser -revisionAsked-> DraftTickets -drafted-> QuizUser -approved-> Start -started-> PickNext -fileDue-> WriteFile -written-> PickNext -fileDue-> WriteFile -written-> PickNext -published->`.
  - Draft 1: `01 Add a tag`, `02 Filter (blocked by 01)`, `03 Rename (blocked by 01)`. Draft 2: `01 Add a tag`, `02 Filter notes by a tag and rename a tag everywhere (blocked by 01)`. The feedback reached the next draft.
  - `gathered.md` has `## Source` and `## Codebase`, and correctly says the codebase folder is empty.
  - The two ticket files follow the template and have vertical-slice acceptance criteria. CreateIssue was not run by a real agent.
- "Where this state sits", quoted from `a/.home/gen-cancelled-3/runs/*/instances/root/jobs/agent.GatherContext.1.json`:

  > ## Where this state sits
  >
  > - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets, each declaring the tickets that block it, and publish the approved ones to the configured tracker. Expected outcome: Every approved ticket is published to the configured tracker with its blocking edges, or nothing is published because the user cancelled or the tracker setup is missing.

  The prompt holds only the root, because both phases were flattened.

## Expectations

| Expectation | Holds? |
| --- | --- |
| Sequence: gather (reference fetched), optional explore, draft, quiz, publish | Yes. Exploring is folded into GatherContext ("only as far as the conversation does not already cover it"). |
| The quiz is a person-driven loop, feedback reaches the next draft, declining publishes nothing | Yes. `revisionAsked` sets `feedback`. Decline or `cancel` → `cancelled`. Verified with the real agent. |
| Drafting is agent work, outputs tickets (title, blockedBy, delivers, criteria), plus the wide-refactor sequence | Partly. Tickets yes. The wide-refactor sequence is only in the prompt; there is no structured field for it. |
| Publishing branches on the start tracker; local → `.scratch/<slug>/issues/<NN>-<slug>.md`; real tracker → agent with tools | Yes (PickNext fileDue/issueDue; WriteFile path at process.fsm.json:835; CreateIssue with Bash). |
| Dependency order, blockers first | Yes. The PickNext frontier, the blockedBy references copied from publishedTickets. |
| A blocking cycle is caught | Yes, by the drafted rule (ids lower than own) → revise → checkFailed (ev-cycle). No session path tests it. |
| Parent issue never changed | Yes. The prompt forbids it; no state writes to it. |
| Ends: published, declined, cycle, agent failure | The chart has all of them. The session's paths cover only declined (plus setupMissing and a CreateIssue checkFailed). |
| Outside resources are start inputs; agents list their tools | Yes: conversation/reference, codebase, tracker, triageLabels. Tools: GatherContext Read/Glob/Grep/Bash/WebFetch/Write, CreateIssue Read/Bash. |

## Path checks

- Every generated path pins `route` and `visits`, and each route is distinct. gen-cancelled-1 and gen-cancelled-4 share a route but differ in the answer (decline versus `decision: cancel`), which is a real distinction. check.sh printed no `AMBIGUOUS` line.
- `gen-checkFailed`'s `vars` pins `tickets` with id `"id 1"`. That is a placeholder that breaks the two-digit-id rule the prompt states but passes the lexicographic check.
- That path tests that CreateIssue rejects a placeholder answer, not a publication.
- `NEEDED var sourceProblem (GatherContext → AskSource): no path checks it where it is used`.

## Beside the JSON

- **Expert answers.** All three are honoured.
  - q1 (stop when the setup is missing): CheckSetup/GatherContext `labelsAbsent` → TellSetup → `setupMissing` end.
  - q2 (cancelled, publishing nothing; feedback is another round): QuizUser `cancelled` vs `revisionAsked` with a required comment.
  - q3 (end at publication): `PickNext published` → end.
- **Hierarchy.** The rough plan's two parts, Breakdown and Publish, match the source's real phases. They share `tickets`, `featureSlug` and `sourceIssue` (Breakdown → Publish), and Publish produces `publishedTickets`. Both were refined at depth 1 with no sub-parts, then flattened (`logs/f1.json` `"flattened": ["Breakdown","Publish"]`). The result is a correct but flat chart with no composites, and agents see only the root's context.
- **Top three changes to F1:**
  1. `src/fractal/handlers.ts` (Verify): keep a `not generated end` for a root-outcome end as a fault after round 1, and count `LAYERS FAILED`/`BRANCH` from the default check as faults. Otherwise end `unresolved`, and ask the owning part for a hand-written path with stand-in rows. This would have produced a `published` path and raised C2.
  2. `src/prompts/part/Draft.md` (and `src/tools/harness.mjs`): have each part supply realistic `cases.json` rows and stand-in rows for its own success exit. For example, Publish would supply two tickets with one blocker, a local tracker, and CreateIssue outputs that echo `{{inputs…}}`. The harness should run that exit before the part returns. The generator's `"x"` rows can never satisfy CreateIssue's cross-input rule.
  3. `src/fractal/triggers.ts` (Report): stop sending Report back for mapping-lint lines about the chart (`process.fsm.json: … joins two facts`). Route those to the owning part through Verify instead. That would save 2 rework calls and fix the event description at its source. As a smaller addition, check in `src/lib/merge.ts` that a leaf output does not reuse a parameter name, which would have caught CreateIssue's `reference`.

## Findings

See `evaluation.json`; in short:

1. **(high, F1 Verify)** `published` was never run, and Verify still reported clean after one round.
2. **(high, smoke.mjs and F1 Draft)** The generated stand-ins and params are placeholders that cannot satisfy cross-input rules. The generator's "not generated" reason blames CheckSetup, which is wrong. The generated params make a real-agent run stop at `labelsAbsent`.
3. **(medium, F1 Report trigger)** Report spent 2 rework calls on an unfixable chart lint.
4. **(medium, F1 merge)** The `reference` output/parameter name clash.
5. **(low)** flattenD5 removed real phases.
6. **(low)** The wide-refactor shape is not in the output schema.
7. **(low, scenario)** It is unclear how a generated-path formalizer covers the failure ends.

There is no LOG.md, so there are no `FRICTION:` lines to quote. The RESULT.md lines that support these findings: "**Publication has not been exercised.** No generated path ends `published`, and `WriteFile` was never run." and "No honest edit to `MAPPING.md` clears it, and this report step may not change the chart, so it stays."
