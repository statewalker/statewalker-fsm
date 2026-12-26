# Evaluation: s1-purchase-request, F1 iteration 2 (F1i2)

The work folder is the export of F1, the fractal HFSM formalizer, and not of a session that followed the skill. I reran everything on copies under `/tmp/claude-0/s/064936123472/scratchpad/f1/F1i2/s1-purchase-request/eval/s1-purchase-request/`, using a frozen copy of the skill's scripts (`scripts/`) and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, with `CHECK_JOBS=2`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` prints `valid: PurchaseRequest`, and so does `--strict`. `cli build a/processes --home bh` prints `PurchaseRequest ce2a1553…`. `check.sh --static --paths s` prints `static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 300 cases; 7 reads checked)`. |
| C2 | 3 | The static rerun regenerates the same 13 paths (`diff -r s/paths a/paths` reports no difference). `check.sh a` gives 13 PASS: `routes: ok`, `cases: ok`, and nothing on the default run but `unproved … FinanceReview:reask`, which no allowed answer can take. Each expected path is covered: small approved and ordered (`gen-ordered-3/4/6`, amounts 0 and 1); large approved by both and ordered (`gen-ordered-1`, amount 1000000000001); manager rejects (`gen-rejected-4`, and `-3` for a decline); finance rejects (`gen-rejected-6`, and `-1` for a decline); send back once, then approve (`gen-ordered-2`). The robustness path (send back twice with the same question, resubmit unchanged) is **not** generated. I added it as `eval-sendback-twice.json` (amount 1500, finance approves) and it passes, with ManagerReview visited 3 times and EditRequest 2 times. So does `eval-at-1000.json` (exactly 1000 skips finance), in copy `s`. |
| C3 | 3 | Each row of MAPPING.md matches the source: requester form, manager's three-way decision, edit loop, data route at >1000, finance approve or reject (an `approval` ask, no send-back), order number entry, ends `ordered` and `rejected`. `purchaser` comes from the expert's answer to q1 (`logs/r1-answers.json`). Each decline goes to `rejected`, the end the source names ("anyone rejects it"), which the rubric allows. Nothing is invented: there is no agent and no child process. |
| C4 | 3 | People are `asks` (`questions` forms, and `approval` for finance, process.fsm.json:387-399). The amount route is a trigger rule `vars.request.amount > constants.financeThreshold` (:366), and `processes/cases.json` pins 1000.01 and 1000. The source has no per-item or parallel work and no wait, so the chart has none. There are no agent states, so there is no tier or effort to judge. The root has a stray `agent {tier: normal, effort: medium}` (:489-492), which is noise only. Hierarchy: the rough plan had one part, `HandleRequest`, and it was merged into the root's flat chart (`logs/merge.json` `stateToPart`). That fits a single linear phase whose states all share `request`. The root's `outputs` (`request`, `orderNumber`) are written by its leaves (FillRequest/EditRequest `set request`, RecordOrder `set orderNumber`). |
| C5 | 3 | Descriptions are imperatives ("Approve the request, reject it, or send it back…", "Route the manager-approved request by its amount."). Outcomes are checkable ("Either orderNumber holds…, or …"). Each event names one fact ("The manager sent the request back with a question."). The root's outcome is produced by RecordOrder `ordered` and the `rejected` events. MAPPING.md Goals names them. |
| C6 | 3 | There is no hand-written code: every trigger is a declarative `when`/`set` rule. Each rule reads only its form or `vars.request`, and one event fires at a time (cases: `6 table leaves, 300 cases`, no nondeterminism finding). The only unbounded loop is the send-back, and a person is in it. Blank answers are re-asked with a `message`. |
| C7 | 3 | `check.sh a` and `check.sh b` give the same 13 PASS lines. A hash of each trace's `end`, `steps`, `vars` and `children` is identical across the two copies for all 13 paths (`diff a.sum b.sum` reports no difference). No path has children or files. |
| C8 | 3 | From `logs/metrics.json`: 7 agent calls; `reworkCalls: 0`, though the second `Part1/Draft` counts as one rework; 1 Check run; 1 question round (11 s of the expert's time); machine time 303 s; $1.33. There was one contract restart (`logs/restarts.json`): HandleRequest proposed `addExit cancelled`, and Revise refused it but widened the meaning of `rejected`. The restart was productive (declines now end the request instead of being re-asked), so it is a revision, not a dead end. |
| C9 | n/a | The library has no agent state, so there is nothing to run with `--agent claude`, and no agent prompt has a "Where this state sits" section to quote. |

Total: 24/24.

## Expectations

- Requester form with item, reason and amount: yes, FillRequest, with a `minLength` on each text field and `minimum: 0` on the amount.
- Manager decision with three outcomes: yes (`decision` enum approve/reject/sendBack). A send-back without a question is re-asked (`gen-ordered-4`).
- Finance approve or reject: yes. The `approval` kind has no send-back.
- Order number entry: yes. It is trimmed and stored in `orderNumber`.
- Amount above 1000 goes to finance and 1000 or less to ordering: yes. The cases pin 1000.01 and 1000, and `eval-at-1000` passes.
- Loop where the requester sees the question: yes. The trace of `gen-ordered-2` shows the form message "Your manager sent the request back with a question:\n\nx\n\nAnswer it by editing the request.", with the earlier values as defaults. The manager's next form shows "Your last question: x".
- Ends: `ordered` by the small and the large route, and `rejected` by the manager and by finance (one `rejected` event, told apart by route).
- No agent and no sub-process: none in the chart.
- Robustness path: the session has no such path. When I added it, the request reached the manager a third time and ended `ordered` with `question` "Why so expensive?" and `orderNumber` "PO-77".

## Expert answers and hierarchy

- q1, who orders: the expert answered "A separate purchasing role". It is honoured: RecordOrder's addressee is `roles: ["purchaser"]`, and `purchaser` is in the root's `roles`.
- The revision decided that a decline counts as "anyone rejects it". It is honoured: every form's `declined` status leads to `rejected` (`gen-rejected-2/3/5/7`, and `-1` for finance).
- Hierarchy: one part (`HandleRequest`, depth 1) was merged into the root. It matches the source, which is one phase over one shared record (`request`). No composite would have its own purpose here.

## Path checks

- Each generated path pins its route and `visits`, and most pin `request.amount`. No `AMBIGUOUS` lines appear.
- No path pins an end's outputs (`orderNumber` at `ordered`, or its absence at `rejected`). No path pins the question reaching the EditRequest form.
- The twin paths `gen-rejected-3`/`-4` and `-1`/`-6` (a decline against an answered reject) have identical checks. `trace.mjs` deliberately leaves out same-route twins, so nothing pins the form status.
- `paths-needed` reports `2 crossings, 2 covered`, but only through the routes. The checks themselves do not test the values.

## Findings

1. **skill, medium.** The generated paths (`check.sh --static --paths`) pin route, visits and `request.amount` only. They never check the end outputs or the question crossing into the requester's form, and they never take a person loop twice, so the expectations' robustness path is missing. **Fix:** in `.claude/skills/fsm-process-from-description/scripts/static.mjs` (path generation), make each generated path:
   - check each root output with `vars`: present at the ends that require it, absent at the others;
   - check `forms` where a cell crosses into a form message;
   - for each loop through a person, add a variant that takes the loop twice with an unchanged answer;
   - on twin paths, pin the form status (declined or answered).
2. **engine (F1), medium.** The rough plan narrowed "when anyone rejects it" to approvers. That forced a contract restart (`addExit cancelled`), which Revise refused and fixed by widening `rejected`. Cost: one Revise call and a second Draft call, about $0.57 of $1.33 and about 110 s of 303 s (`logs/restarts.json`, `logs/metrics.json` perStage). **Fix:**
   - `alternatives/F1-fractal-hfsm/src/prompts/fractal/Rough.md`: keep the source's quantifiers in each exit's meaning, and for each role that answers a form, name the exit a decline leaves by.
   - `src/tools/skeleton.mjs`: check that each part with person roles has an exit whose meaning covers a decline by each of those roles.
3. **engine (F1), low.** The shipped `logs/check/summary.txt` is stale. Its `## default check` section says `MAPPING.md: missing or empty`, because Check ran before Report wrote MAPPING.md, and RESULT.md has to explain this away. **Fix:** in `alternatives/F1-fractal-hfsm/src/build.mjs` (the Report stage) or `src/tools/final-check.sh`, rerun the default check, or only its mapping section, after MAPPING.md is written. Alternatively, leave the mapping lint out of the Check stage.
4. **engine (F1), low.** The root has an `agent` block but the library has no agent state (process.fsm.json:489-492). **Fix:** in `src/prompts/fractal/Rough.md` or `src/lib/merge.ts`, emit the block only when some leaf has an agent.
5. **scenario, low.** `expectations.md` lists the manager's and finance's rejections as separate ends, but the source names one `rejected` end. **Fix:** say that a single `rejected` end, told apart by route, is acceptable.

No `FRICTION:` lines exist (F1 writes no LOG.md).

## Top three changes to F1

1. `src/prompts/fractal/Rough.md` together with `src/tools/skeleton.mjs`: keep the source's quantifiers, route each role's declines to an exit, and check both by code. This would have avoided the only restart, about 40% of the cost.
2. `src/tools/final-check.sh`: after `--static --paths`, add a path that takes each person loop twice with an unchanged answer, plus `vars` checks for the end outputs. This would have covered the robustness expectation without the evaluator.
3. `src/build.mjs` (the Check/Report order): regenerate `logs/check/summary.txt` after MAPPING.md exists, so that the exported verification is not stale.
