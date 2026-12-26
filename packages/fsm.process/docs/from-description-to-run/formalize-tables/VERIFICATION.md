# Layered verification

**Question.** An HFSM (hierarchical finite state machine) is deterministic: the same start state and the same events give the same end state. So can verification be split into three layers, and would that simplify Formalize? The layers are:

1. **Routes**: keys only, no code run.
2. **Triggers**: each state's rules give one event for given inputs, and every event a transition needs.
3. **Handlers and prompts**: the same input gives the same output.

**Answer.** Yes, for layers 1 and 2. Both run in seconds, by code, with no agent. They catch every structural fault today's paths catch, plus rule faults `validate` and today's paths miss. They let the Paths stage shrink to a few end-to-end paths about data flow. Layer 3 can only be measured, not proven: event and schema stability across runs.

Libraries used. Each is named by its Formalize iteration (fz6 = iteration 6, fz7 = iteration 7, fz6c = fz6 in code style) and its scenario:

- s1 purchase request;
- s3 triage skill;
- s5 report generation.

The prototypes are in `/tmp/claude-0/s/095379950585/scratchpad/verify/`:

- `routes.mjs`: layer 1;
- `cases.mjs`: layer 2 for tables;
- `codecases.mjs`: layer 2 for trigger code;
- `l3eval.mjs` and `l3/`: layer 3;
- `mutate.mjs` and `datamut.sh`: mutation tests.

## 1. Audit: what is checked today

| Layer | Checked today | Where | Not checked |
| --- | --- | --- | --- |
| 1 Routes | Transition targets exist; every event has a transition; composite outputs (O1). | `validate` (`src/definitions/`, `fsm-validator`) | No standalone walk of the keys. Every route is checked only by running the engine on a path, with stand-ins, answers and fixtures. |
| 1 Routes | Seams, exits and the data-flow fixpoint (`inputUnproduced`, `outputMissing`); every model end reached. | Merge, the hierarchy lints | Pairs never taken. `coverage.json` lists them, but nothing refuses them, except answer-decided pairs in CheckPaths. |
| 1 Routes | The route as a subsequence, the end, visits and the number of children. | `check.sh` with `trace.mjs` | Loops at zero, one and the bound; failure exits (`failed`, `timedOut`, `checkFailed`, `revise`) of most agent states. |
| 2 Triggers | CEL type checks; a computed `shared` read is refused (E1). | `validate` | A `when` that no input satisfies (a typo'd literal, a literal outside the enum). |
| 2 Triggers | Only indirectly: the stand-in rows and answers of some path must hit some rule. AMBIGUOUS compares whole paths, not rules. | `check.sh` | Two rules matching one input where the first is not the intended one (shadowing); gaps (a decision or join leaf with no matching rule waits silently; "NOT ENDED" only if a path lands there); a `set` that fails when its `when` holds. |
| 2 Triggers | Nothing on purity. CEL is pure by construction, but `state.enteredAt` and `now` can be read. Trigger code may read `clock` only when it watches it; the engine refuses other reads. | engine | Impure reads in rules; trigger code that proposes nothing for an answered form, which stalls (the known fz6c s1 stall). |
| 3 Handlers | None. Stand-ins are deterministic by construction. `real-*` paths run only on request. | — | Run-to-run variance of agents: the event, schema validity, key facts. |

## 2. Layer 1: the route walker

`routes.mjs` loads each chart through `normalizeChart`. It then explores the configurations (the state stack plus the `rounds` counter) with @statewalker/fsm's own lookup order:

- `(state,event)`, then `(*,event)`, then `(state,*)`, then `(*,*)`;
- exits bubble up a level, re-dispatching the same event;
- a composite is entered on `["", event|*, X]`;
- a spawned child is a black box with its declared ends.

The walker builds a covering set of routes:

- every pair, each with a shortest prefix and suffix;
- every failure exit;
- every `rounds` bound;
- every loop taken once and at the visit cap.

It also counts all bounded routes. It replays each path's recorded event sequence and compares the states it enters. It checks each child's declared ends against the parent's rules. It compares the chart's edges with the model's `logs/model/states.json`.

| Library | Leaf pairs | Covering routes (minimum set) | Today's paths: pairs proved | Traces replayed identically | Time |
| --- | --- | --- | --- | --- | --- |
| fz6 s5 ReportWriting + SectionWriting | 25 + 13 | 38 + 32 (11 + 6, with failure exits 13 + 8) | 18 + 5 | 26 / 26 | 0.1–0.2 s |
| fz6 s3 Triage | 113 | 203 (42; 61 with failure exits) | 62 | 26 / 26 | 0.5–0.6 s |
| fz7 s1 PurchaseRequest | 18 | 15 (8) | 16 | 6 / 6 | 37 ms |
| fz6c s1 PurchaseRequest | 15 | 12 (7) | 15 | 10 / 10 | 5 ms |

- **Faults found.** None of the four libraries has an unreachable state, a dead end or a child end the parent ignores. All replays match the engine's traces.
- **Pairs no path proves.** The proven routes are a small part of the space: fz6 s5 has 200,514 bounded routes in ReportWriting, against 10 paths. Today's paths leave many pairs unproved, mostly failure exits:
  - s5: WriteFrame `revise`, `failed`, `timedOut` and `checkFailed`; WriteSections `childFailed`.
  - s3: ReadRequest `revise` and `checkFailed`; ResolveConflict `conflictResolved`.
  - fz7 s1: AnswerQuestion `rejected` and FinanceReview `reask`.

  Each walker route is proven by keys alone.
- **Mutation test.** One transition at a time was moved to another target, moved to an end, deleted, or had its event renamed (a sample of 40 of 67 mutants on s5 and 60 of 204 on s3):

| | Mutants | `validate` catches | Walker catches | Today's paths catch | Missed by both validate and walker |
| --- | --- | --- | --- | --- | --- |
| fz6 s5 | 40 | 34 | 40 | 35 | 0 |
| fz6 s3 | 60 | 46 | 60 | 49 | 0 |

The walker's extra catches are moved targets that keep the chart valid (`ApproveOutline sendBack → WriteFrame`). It catches them because they no longer match the model's edges. Today's paths catch these only when a path happens to cross the moved transition. Per mutant, the walker takes 0.6–0.9 s and `validate` 2.7–3.4 s.

## 3. Layer 2: rule cases

`cases.mjs` compiles each table leaf with the engine's `compileTable` and evaluates it with `evaluateTable` (from `src/definitions/event-tables.ts`). It does this over cases generated by code. It finds each input the rules read (form status and value, variables, outputs, parameters, files and parsed files, children) and draws values for it from:

- the rules' literals, with a value besides each;
- numbers at ±1 around parameters;
- the schema's enums;
- empty, blank and absent values;
- the stand-in rows and the trace values.

A variable or file that every route into the leaf has already set (a must-assign fixpoint over layer 1's routes) is never absent. Each case is evaluated twice, and every rule on its own. The script reports:

- events with no case;
- rules that never hold, or that are shadowed;
- overlaps;
- gaps: a form re-asked, a decline re-asked, a decision that stalls;
- a `set` that fails where its `when` holds;
- a literal outside the enum;
- impure reads.

| Library | Leaves | Cases | Time | Result |
| --- | --- | --- | --- | --- |
| fz6 s3 | 27 | 29,854 | 1.7 s | Every event produced. No nondeterminism, no impure read, no gap. Overlaps only where a guard is meant to come first (`referenceMissing` before `agentChosen`). |
| fz6 s5 | 11 | 6,929 | 0.5 s | Every event, once 9 hand cases were added. Generated cases miss cross-field rules: ApproveReport `changesAsked` needs headings from `outline.json`. |
| fz7 s1 | 6 | 987 | 0.1 s | Every event produced; overlaps only on the fallback. |

**Seeded rule faults** (fz7 s1 copy, `l2mut/`). Four faults were put in: a typo'd literal (`"aprove"`), the rules reversed, an unhandled decline, and a `state.enteredAt` read. `validate` said *valid* and the walker found nothing. `cases.mjs` reported:

- `LITERAL OUTSIDE ENUM`, with `NEVER HOLDS approved`;
- `SHADOWED aboveThreshold`;
- `DECLINE RE-ASKED`;
- `IMPURE`.

**Code style** (`codecases.mjs`, fz6c s1). It calls each exported trigger with the engine's own `evaluateTrigger` over fake inputs: the forms' status crossed with field values (enum, blank, "x"; required fields always present), and numbers around the parameters. This takes 0.5 s for 6 triggers. Every chart event is produced, and the output is deterministic. It found the known stall: FillIn proposes nothing for an answered form with a blank `reason` (9 cases), and Order does the same for a blank order number. A blank text passes the schema's `minLength: 1`, and code triggers get no engine re-ask.

**Who writes the cases.** Code wrote them all, except s5's cross-field ones. As a test, a Sonnet call wrote `cases.json` for fz6 s3: 55 s, $0.27, 10.3k output tokens, 82 cases over 27 leaves. 81 of the 82 agree with the engine. In the one disagreement the agent forgot that a parameter's default supplies `labelMapping`. So an agent can write cases, but it is the slower way; use it only for the cross-field cases code cannot derive, on a small or normal tier at low effort.

## 4. Layer 3: real agents

I ran two fz6 s5 agent states 3 times each with Sonnet and 3 times with Haiku, with identical prompts (taken from the engine's jobs) and identical inputs. Each call took 3.5–5.4 s, at about $0.02 (Sonnet) or about $0.001 (Haiku).

| State | Model | Event | Table accepts the output | Structure | Key facts |
| --- | --- | --- | --- | --- | --- |
| ProposeOutline | Sonnet | 3/3 `proposed` | 3/3 | identical title, headings and bullet counts | identical |
| ProposeOutline | Haiku | 3/3 `proposed` | 3/3 | the same title; headings in three wordings | same questions covered |
| ReviewSection (installation price missing) | Sonnet | 3/3 `fixesListed` | 3/3 | 1–2 notes | 3/3 name the missing installation price |
| ReviewSection | Haiku | 2/3 `fixesListed`, **1/3 `accepted`** | 3/3 | 0–1 notes | 2/3 |

So layer 3 cannot prove determinism. It can measure, per agent state and tier:

- the event chosen;
- whether the state's own table accepts the output (schema and rules);
- whether a key fact is present.

Report this as a rate over N runs, and judge content against the outcome. A judgement state ("is it good enough?") on a small tier flips its verdict: that is the finding to report, together with the cheapest tier that keeps the event stable.

## 5. Rebuilt verification of fz6 s5 and fz6 s3

Keep an end-to-end path only if it tests what layers 1 and 2 cannot:

- data carried across states;
- a child's parameters and shared writes;
- fixtures (the outside world);
- the content of forms.

To check this, I made six data mutations to s5 that leave the chart valid and its routes intact. Layers 1 and 2 pass all six.

| Mutation (s5) | Today's 10 paths | Reduced 3 paths |
| --- | --- | --- |
| d1 `skipIf` false (all sections rewritten) | FAIL | FAIL |
| d2 the change not passed to the child | FAIL | FAIL |
| d4 outline comments dropped | FAIL | FAIL |
| d5 wrong audience given to the child | FAIL | FAIL |
| d3 JoinSections separator changed | pass | pass |
| d6 previous text not passed | pass | pass |

The reduced set is `report-repeat`, `section-fix-once` and `outline-repeat`. My first pick, which had `sendback-propose-outline` in place of `outline-repeat`, missed d4, so the choice must follow the data each path carries. Picking them is a rule, not a judgement: one path per variable or file that crosses a state boundary and per spawn parameter, with a form check on its value.

| | Today | Layered |
| --- | --- | --- |
| fz6 s5 | 10 scripted paths, 11–13 s check; WritePaths 107 s, $0.35 | walker 0.2 s + cases 0.5 s + 3 paths, 6 s |
| fz6 s3 | 26 paths, 39 s check (load 10 on 4 CPUs); WritePaths 395 s in 3 calls, $1.34, 45k output tokens | walker 0.6 s + cases 1.7 s + 15 paths, 49 s under load 35. They are the paths with file, variable or form checks; the 11 bound, send-back and decline paths go. |

Nothing today's paths catch escapes the layered check in these tests: all structural mutants and four of six data mutants are caught. Two things escape both today's paths and the layered check (d3, d6): formatting of a written file, and a value whose loss changes no checked text. Only a check on the final file's content, or layer 3 judging the content, would catch them.

## 6. Effect on Formalize

| Stage | Today | Proposed | Tier and effort |
| --- | --- | --- | --- |
| Build | builds the chart | + `routes.mjs` and `cases.mjs` as code checks before any path exists | code |
| Paths (WritePaths) | an agent writes every path and stand-in row; generated `bound-`, `sendback-` and `decline-` paths | code generates the routes and rule cases. An agent writes only the data-flow paths (s5: 3 instead of 10; s3: about 15 instead of 26, merging to about 10) and the cross-field cases | normal, low (was normal, medium); possibly small for the cases |
| Check | `check.sh` over all paths | `check.sh --routes --cases`, then the short path set | code (was small, low) |
| Verify | judges all failures together | a layer 1 fault goes to Chart (structure); a layer 2 fault to Chart (rules); a path fault to Paths; layer 3 rates are reported, not judged | normal, low; a layer 1 or 2 fault needs no judgement |

**Savings, estimated from the fz6 runs and PERFORMANCE.md:**

- **WritePaths.** fz5 spent 435–1164 s here and fz6 s3 395 s (3 calls, 45k output tokens). With routes and rule paths generated, the agent writes about a third of the paths: about 250 s less on s3 and about 60 s less on s5.
- **Rework.** PERFORMANCE.md gives s3 713 s and s5 260 s of rework. Most send-backs are AMBIGUOUS pairs, stand-in keys and loops. Rule faults found by layer 2 go straight to Chart with the leaf and the case, without a Paths round in between; this saves an estimated one of the two rework rounds (about 350 s on s3).
- **Check.** About 40% fewer engine paths.

**Risks:**

- Generated cases miss cross-field rules (s5's ApproveReport), so hand or agent cases stay needed.
- A wrong pick of data-flow paths loses coverage (d4 above), so the picking rule must be code.
- Layer 2 covers only what the rules read: a handler's code (writes, spawns) is still covered only by the paths.

## 7. Recommendation

Adopt layers 1 and 2 in the skill and in Formalize. Treat layer 3 as a measurement.

**Changes needed:**

1. **Skill.** Add `check.sh --routes` (the walker: covering routes, trace replay, model conformance; fails on a dead end, an unreachable state, or a child end the parent ignores) and `check.sh --cases [cases.json]` (the rule cases).
2. **`cases.json` format** (per process):
   ```json
   { "_params": { "<Proc>": { … } }, "<Leaf>": [ { "name", "vars"?, "files"?, "forms"?, "children"?, "expect" } ] }
   ```
   `expect` is an event, `reask`, `revise` or `WAIT`.
3. **Validate rules** (engine):
   - a literal compared with an enum field outside its enum (an unsatisfiable `when`);
   - a rule shadowed by an earlier rule for every generated case (a warning);
   - an impure read (`state.enteredAt`) in a rule other than a timer's;
   - a code-style form trigger that proposes nothing for some answered value: give trigger form leaves the engine's re-ask, as LOG.md fz7 proposes.
4. **Formalize:**
   - Paths writes only the data-flow paths, picked by code from the chart's cross-state reads and the spawn parameters;
   - Check runs the layers first;
   - Verify routes each fault by layer;
   - Report gives layer 3 rates for the agent states, from N real runs (N = 3, the state's own tier).
