# Evaluation: s1-purchase-request, F1 iteration 3 (F1i3)

This work folder is the export of F1, the fractal HFSM formalizer. No session following the skill made it. I reran everything on copies under `/tmp/claude-0/s/064936123472/scratchpad/f1/F1i3/s1-purchase-request/eval/s1-purchase-request/`:

- copies `a` and `b` of the work folder;
- copy `c`, which holds only paths I wrote myself;
- a frozen copy of the skill's scripts at commit 57d830c4 (`scripts/`);
- `FSM_CLI=packages/fsm.process/scripts/cli.mjs` and `CHECK_JOBS=2`.

On each of `a` and `b` I ran `check.sh --static --paths` (under `timeout 900`) and then `check.sh`, one after the other.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict a/processes` and `cli validate a/processes` both print `valid: PurchaseRequest` (exit 0). `cli build a/processes --home buildhome` prints `PurchaseRequest 37ee3879…` (exit 0). `check.sh --static --paths a` prints `static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 1955 cases; 7 reads checked)`. |
| C2 | 3 | The static rerun regenerates the session's 13 paths byte for byte (`cmp`: all `same`). `check.sh a` gives `routes: ok`, `cases: ok` and 13 `PASS`. The only other line is `unproved … FinanceApproval:reask`, which no allowed answer can take, because the `approval` kind has a fixed schema. Every expected path is covered: small approved and ordered (`gen-ordered-3/6/7/8/11`, amounts 0 and 1, each with one extra re-ask or decline); large approved by both and ordered (`gen-ordered-1`, amount 1000000000001); manager rejects (`gen-rejected-2`); finance rejects (`gen-rejected-1`); send back once, then approve (`gen-ordered-2`, and `-5`/`-9` with a re-ask or decline inside the loop). The robustness path (send back twice with the same question, resubmit unchanged) is **not** among the generated paths. I wrote it in copy `c` as `x-robust` (ends `ordered`) and `x-robust-reject` (unchanged twice, then the manager rejects, ends `rejected`). Both PASS, as do three more: `x-exact1000` (exactly 1000 skips finance), `x-1001` (1000.5 goes to finance) and `x-editamount` (an edit from 500 to 1500 sends the request to finance, which rejects it). |
| C3 | 3 | Each MAPPING.md row matches a sentence of the source: requester form, the manager's three-way decision, the send-back loop, the >1000 route, finance approve or reject (an `approval` ask, no send-back), ordering with the order number, ends `ordered` and `rejected`. The chart matches MAPPING.md (process.fsm.json:37-118). `purchasing team` comes from the expert's answer to q1 (`logs/r1-answers.json`). Nothing is invented: no agent, no child process, no timer. Declined forms are re-asked in the same state (process.fsm.json:49-52, 68-72, 78-82, 103-107, 113-117). MAPPING.md lists this as "(not in the source)", and it adds no stage, so I did not take a point off. See finding 3: this choice flipped from the last iteration. |
| C4 | 3 | People are `asks`: `questions` forms, and `approval` for finance (:442-455). The amount route is a trigger rule, `vars.request.amount > constants.financeThreshold` (:418), with the threshold a constant (:551-553). `processes/cases.json` pins 1000 → `financeSkipped` and 1000.01 → `financeRequired`. The source has no per-item or parallel work and no wait, so the chart has none. **Agent tier and effort:** the library has no agent state, so there is nothing to judge. The root still carries a stray `agent {tier: small, effort: low}` (:547-550), which is noise only. **Hierarchy:** the rough plan had one part, `HandleRequest` (`logs/f1/rough.json`), refined at depth 1 with no sub-parts. It was merged flat (`logs/merge.json` `stateToPart`; `flattened: []`). That fits the source: one linear phase over one shared record (`request`). A composite would have no purpose of its own here. The root's declared `outputs` (`request`, `orderNumber`, :23-36) are written by its leaves: `set request` in FillRequest and AnswerQuestion, and `set orderNumber` in PlaceOrder. |
| C5 | 3 | Descriptions are imperatives ("Ask the requester's manager to approve the request, reject it, or send it back with a question.", "Route the manager-approved request by its amount."). Outcomes are checkable facts ("orderNumber holds the order number the purchasing team recorded."). Each event names one fact and its sender ("The manager sent the request back with a question."). The root's outcome (:4) is produced by PlaceOrder `ordered` and the two `rejected` events. MAPPING.md Goals names both ends: `check.sh --mapping a` prints `MAPPING.md: ok`. A small nit: RouteByAmount's outcome states a rule rather than a fact. |
| C6 | 3 | There is no hand-written code: every leaf is a declarative `when`/`set` table. Each rule reads only its own form, `vars.request`, `vars.question` (guarded by `has()`, :248) or a constant. `cases: ok (6 table leaves, 1955 cases …)` reports no nondeterministic or impure rule. A blank answer re-asks the form with a `message` (:202, 301, 390, 534). Every loop has a person in it (send-back, re-ask, decline). No module is imported. |
| C7 | 3 | `check.sh a` and `check.sh b` print the same 13 PASS lines, and `diff -r a/paths b/paths` is empty. For all 13 paths, the run history from `cli inspect <run> --home <copy>/.home/<path> --history`, with ids and timestamps stripped, is identical between `a` and `b` (`same gen-… 17…30 lines`). No path has children or files. |
| C8 | 3 | From `logs/metrics.json`: 5 agent calls (Questions, Rough, Part1/Draft, Check, Report), one each, so no stage repeated; `reworkCalls: 0`, `restarts: []` (`logs/restarts.json`), `verifyRounds: 0` (`logs/f1.json`). There was 1 Check run and 1 question round (15 s of the expert's time). Machine time was 281 s (wall time 296 s) and the cost $0.96. There was no dead end. |
| C9 | n/a | The library has no agent state, so there is no path to run with `--agent claude`. |

Total: 24/24.

## Expectations

- **Requester form (item, reason, amount):** yes, FillRequest. Each text field has `minLength: 1`, a text of only spaces is re-asked (`gen-ordered-3`), and the amount has `minimum: 0`.
- **Manager decision with three outcomes:** yes, a `decision` enum of approve, reject and sendBack. A send-back without a question is re-asked with "Write the question for the requester…" (`gen-ordered-4`).
- **Finance approve or reject, no send-back:** yes, an `approval` ask with only those two events.
- **Order number entry:** yes. It is trimmed into `orderNumber`, and a blank one is re-asked (`gen-ordered-6`).
- **Amount above 1000 goes to finance, 1000 or less to ordering:** yes. Strictly greater (cases.json), confirmed by my `x-exact1000` and `x-1001`. An edited amount is re-routed (`x-editamount`).
- **Loop where the requester sees the question:** yes. In `a/logs/check/gen-ordered-2.txt` the requester's form reads "Your manager sent the request back with a question:\n\nx\n\nAnswer it by editing the request." with the earlier values as defaults. The manager's next form adds "The requester edited the request to answer: x".
- **Ends:** `ordered` by the small route and the large route; `rejected` by the manager and by finance. It is one `rejected` event, told apart by route.
- **No agent states and no sub-process:** there are none.
- **Robustness path:** the session has none (see C2). When I added it, the request reached the manager a third time and ended as decided, both `ordered` and `rejected`.

## Expert answers and hierarchy

- **q1 (who orders):** the answer was "a designated purchasing person or team". It is honoured: PlaceOrder's addressee is `roles: ["purchasing team"]` (:479-512), and the role is in the root's `roles`.
- **q2 (waits):** the answer was "waits indefinitely, no other end". It is honoured: there is no timer and no expiry event anywhere.
- **q3 (who reviews):** the answer was "their own manager or a designated approver, never the requester". It is honoured as far as a chart can go. The form is addressed to `manager` and its message says "You must not be the requester…" (:248). The rule a table cannot enforce is recorded as a departure in `logs/residue.json` and in RESULT.md's Departures.
- **Hierarchy:** one part (`HandleRequest`) at depth 1, merged flat. This matches the source, which has a single phase over one shared record. There were no restarts.

## Agent prompt ("Where this state sits")

The produced library has no agent state, so none of its runs gave an agent prompt. For reference, here is the formalizer's own Draft call (`home/runs/8f79eb29…/instances/root.1/jobs/agent.Draft.1.json`, tier normal, effort high). Its "Where this state sits" section opens:

> - Part of the process Fractal — Turn a written process into a process library by the fractal loop: draft the whole process coarsely as parts with contracts, check the contracts with code, refine every part in parallel … Expected outcome: out/processes holds the library, …
> - Started by its state Fractal › Refine — Refine the parts marked redo in parallel, one Part1 child per part, keyed by part and round; … variable `items` = [{"id":"HandleRequest","redo":true, … "contract":{…}}]

The context comes from the ancestors' descriptions and inputs, as intended.

## Path checks

- Each generated path pins its `route` and `visits`, and 12 of the 13 also pin `vars.request.amount`. `check.sh a` prints no `AMBIGUOUS` line, so every path is told apart from the others with the same end. `gen-rejected-1` and `gen-rejected-2` are told apart by route.
- No path checks the end outputs: `orderNumber` set at `ordered`, absent at `rejected`.
- No path has a `forms` check that the manager's question reaches the AnswerQuestion message. `paths-needed` reports `2 crossings, 2 covered`, but they are covered by routes, not by values. Copy `c` shows what happens without route coverage: `NEEDED … var question (ReviewRequest → AnswerQuestion): no path checks it where it is used`.
- The amounts are extremes (0, 1, 1000000000001). The 1000 boundary is pinned only by `cases.json`, not by a path.
- No path takes a person loop twice, so the expectations' robustness path is missing.

## Findings

1. **skill, medium (still open from F1i2).** `check.sh --static --paths` (`.claude/skills/fsm-process-from-description/scripts/static.mjs`, path generation) writes route, visits and amount checks only. It never checks an end's outputs or a cell that crosses into a form's message, and it never takes a person loop twice. So the robustness expectation is always missing from generated libraries, and the evaluator had to add it by hand (`x-robust`, PASS). **Fix:** in static.mjs's path generation:
   - add a `vars` check for each root output at each end (present where the end requires it, absent elsewhere);
   - add a `forms` check where a variable appears in a form `message` (here `question` → `answerQuestion`);
   - for each loop through a person, emit a variant that takes the loop twice with an unchanged answer.
2. **engine (F1), medium.** `src/tools/final-check.sh` runs the default `check.sh out` before Report writes MAPPING.md. The exported `logs/check/summary.txt` therefore says `MAPPING.md: missing or empty` and `MAPPING.md Goals: … can end on rejected, ordered, which Goals does not name`, and RESULT.md has to explain this away ("It ran before this report existed"). This is still open from F1i2. **Fix:** in `alternatives/F1-fractal-hfsm/src/fractal/` (Report's handler) or `src/build.mjs`, rerun `check.sh --mapping out` after Report and rewrite the `## default check` section. Alternatively, drop the mapping lint from the Check stage.
3. **engine (F1), medium.** F1 handles declines inconsistently between iterations. In F1i2 a decline ended `rejected`, after a restart. In F1i3 every decline re-asks the same form forever (process.fsm.json:49-117), so a requester cannot withdraw and a manager who declines is asked again without end. Draft.md says "a decline … it does not cover is an exit to propose, not to fold in", but re-asking let the Draft avoid both a proposal and an end. Rough again wrote `rejected` as "an approver … rejected", narrowing "anyone rejects it". **Fix:**
   - `alternatives/F1-fractal-hfsm/src/prompts/fractal/Rough.md`: for each role that answers a form, name the exit its decline takes, keeping the source's quantifier ("anyone").
   - `src/prompts/part/Draft.md`: forbid routing a decline back to its own state unless the contract says so.
   - `src/tools/harness.mjs` (`partProblems`): flag a `declined` self-loop as an advisory.
4. **engine (F1), low.** The root carries an `agent {tier: small, effort: low}` block, but the library has no agent state (process.fsm.json:547-550; `logs/f1/rough.json`). Rough.md:20-23 asks for `agent` in every rough plan. **Fix:** in `src/prompts/fractal/Rough.md`, give `agent` only when the source has agent work; or drop it in `src/lib/f1.ts`/the merge when no leaf is an agent.
5. **engine (CLI), low.** `cli sequence` prints `Note over PurchaseRequest: again: FinanceApproval —approved→ PlaceOrder` (logs/sequence.md:20). That edge is a join (PlaceOrder is also reached by `financeSkipped`), not a loop, so "again" misleads. **Fix:** in the sequence command, label only back edges (a target that is an ancestor on the DFS stack) as "again".
6. **scenario, low.** `expectations.md` lists "rejected by manager" and "rejected by finance" as ends, but the source names one end ("when anyone rejects it"). **Fix:** say there that one `rejected` end, told apart by route, is acceptable.

There are no `FRICTION:` lines to quote: F1 writes no LOG.md, and its engine record shows no rework.

## Top three changes to F1

1. **`src/tools/final-check.sh`:** after `--static --paths`, write a path that takes each person loop twice with an unchanged answer, plus `vars` checks on the root outputs at each end. Or adopt finding 1 in the skill's `static.mjs`. This covers the robustness expectation without the evaluator.
2. **`src/prompts/fractal/Rough.md`, `src/prompts/part/Draft.md` and `src/tools/harness.mjs`:** make the decline route part of the contract, and check by code that no decline loops back to its own state silently. This makes the treatment of declines stable across runs, and true to "anyone rejects it".
3. **`src/build.mjs` or the Report handler in `src/fractal/`:** rerun the mapping lint after MAPPING.md exists, so the exported `summary.txt` is current. Also emit the root `agent` block only when an agent leaf exists.
