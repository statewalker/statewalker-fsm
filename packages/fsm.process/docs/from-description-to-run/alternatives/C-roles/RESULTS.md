# Results: alternative C (an HFSM formalizer with long-lived role sessions)

Terms, each with a short gloss:
- **Skill** (one agent session): one session following `SKILL.md`. Its iterations are i16 and i17.
- **Formalize** (the HFSM formalizer): fz1–fz8, then v1.
- **v1m** (v1 re-measured): Formalize v1 run again in this session through `tools/role-agent.mjs` in fresh-session mode. That gives the same per-call logs, including the Bash and Read counts the exported v1 histories lack.
- **Role** (resumed session): the Analyst, Designer or Reviewer, each one Claude session continued across its states.
- **Score**: C1–C8, out of 24, from a fresh evaluator per run (`evals/evaluator-prompt.md` plus `tools/eval-prompt-c.sh`).
- **C9** (real agent): pass or fail; it is not in the total.
- **Machine** (machine time): wall time minus the expert's waits.
- **Reworks**: agent calls beyond a state's first, that is send-backs and fix rounds.

All runs ran on 4 CPUs, with at most 2 runs and 2 evaluators at a time.

## Summary

| Iteration | Score (out of 192) | Machine, all 8 | Cost, all 8 | C9 pass / fail / n.a. |
|---|---|---|---|---|
| C1 | 156 (8 runs) | 113 min | $30.95 | 5 / 1 / 2 |
| C2 | 162 (8 runs) | 141 min | $34.68 | 4 / 2 / 2 |
| C3 | 166 (8 runs) | 152 min | $38.4 | 2 / 4 / 2 |
| Skill i16 / i17 | 180 / 180 | not measured the same way | not measured | |

The skill's machine time comes from its LOG.md wall time. Formalize v1 has only s1 and s2 in the brief: 22 and 15. The v1m re-measure in this session gave s1 `formalized` in 5.5 min for $1.73, and s3 `checkFailed` after 27.9 min for $14.49, with 17 reworks.

## Per scenario

### C1

| Scenario | Score | C9 | Machine | Cost | Calls | Reworks | End | Skill i16 / i17 | Formalize v1 |
|---|---|---|---|---|---|---|---|---|---|
| s1-purchase-request | 21 | n/a | 5.5 min | $1.52 | 8 | 1 | formalized | 23 / 23 | 22 (7.2 min, $2.35) |
| s2-incident-runbook | 20 | pass | 8.7 min | $2.6 | 7 | 0 | formalized | 24 / 23 | 15 (30 min, $7.49) |
| s3-triage-skill | 20 | pass | 19.8 min | $4.97 | 7 | 0 | formalized | 21 / 22 | – |
| s4-code-review-skill | 21 | pass | 10.8 min | $3.37 | 7 | 0 | formalized | 23 / 22 | – |
| s5-report-generation | 20 | pass | 8.2 min | $2.45 | 7 | 0 | formalized | 23 / 24 | – |
| s6-to-tickets-skill | 20 | pass | 15.7 min | $3.93 | 10 | 3 | formalized | 22 / 23 | – |
| s7-followup-skill | 18 | fail | 26.9 min | $7.28 | 10 | 3 | formalized | 24 / 21 | – |
| s8-onboarding | 16 | n/a | 17.6 min | $4.83 | 7 | 0 | formalized | 20 / 22 | – |

Total: 156/192 over 8 scored runs; machine time 113.4 min; cost $30.95.

### C2

| Scenario | Score | C9 | Machine | Cost | Calls | Reworks | End | Skill i16 / i17 | Formalize v1 |
|---|---|---|---|---|---|---|---|---|---|
| s1-purchase-request | 23 | n/a | 4.2 min | $1.27 | 7 | 0 | formalized | 23 / 23 | 22 (7.2 min, $2.35) |
| s2-incident-runbook | 20 | pass | 9.3 min | $2.41 | 7 | 0 | formalized | 24 / 23 | 15 (30 min, $7.49) |
| s3-triage-skill | 19 | pass | 20.8 min | $5.1 | 9 | 3 | formalized | 21 / 22 | – |
| s4-code-review-skill | 20 | pass | 16.8 min | $4.41 | 10 | 3 | formalized | 23 / 22 | – |
| s5-report-generation | 23 | pass | 9.2 min | $2.84 | 7 | 0 | formalized | 23 / 24 | – |
| s6-to-tickets-skill | 20 | fail | 15.9 min | $4.2 | 10 | 3 | formalized | 22 / 23 | – |
| s7-followup-skill | 18 | fail | 27.4 min | $7.77 | 10 | 3 | formalized | 24 / 21 | – |
| s8-onboarding | 19 | n/a | 37.6 min | $6.68 | 7 | 0 | formalized | 20 / 22 | – |

Total: 162/192 over 8 scored runs; machine time 141.1 min; cost $34.68.

### C3

| Scenario | Score | C9 | Machine | Cost | Calls | Reworks | End | Skill i16 / i17 | Formalize v1 |
|---|---|---|---|---|---|---|---|---|---|
| s1-purchase-request | 22 | n/a | 7.8 min | $1.93 | 7 | 0 | formalized | 23 / 23 | 22 (7.2 min, $2.35) |
| s2-incident-runbook | 19 | pass | 15.6 min | $3.84 | 10 | 3 | formalized | 24 / 23 | 15 (30 min, $7.49) |
| s3-triage-skill | 22 | fail | 21.4 min | $6.38 | 7 | 0 | formalized | 21 / 22 | – |
| s4-code-review-skill | 22 | pass | 16.8 min | $4.68 | 10 | 3 | formalized | 23 / 22 | – |
| s5-report-generation | 23 | fail | 9.3 min | $2.74 | 7 | 0 | formalized | 23 / 24 | – |
| s6-to-tickets-skill | 22 | fail | 13.9 min | $3.95 | 7 | 0 | formalized | 22 / 23 | – |
| s7-followup-skill | 18 | fail | 27.6 min | $8.62 | 10 | 3 | formalized | 24 / 21 | – |
| s8-onboarding | 18 | n/a | 39.4 min | $6.26 | 7 | 0 | formalized | 20 / 22 | – |

Total: 166/192 over 8 scored runs; machine time 151.8 min; cost $38.4.

### C3b

| Scenario | Score | C9 | Machine | Cost | Calls | Reworks | End | Skill i16 / i17 | Formalize v1 |
|---|---|---|---|---|---|---|---|---|---|
| s1-purchase-request | 21 | n/a | 10.3 min | $2.05 | 10 | 3 | formalized | 23 / 23 | 22 (7.2 min, $2.35) |
| s3-triage-skill | 22 | fail | 20.7 min | $6.13 | 7 | 0 | formalized | 21 / 22 | – |
| s5-report-generation | 23 | fail | 9.6 min | $3.05 | 7 | 0 | formalized | 23 / 24 | – |

Total: 66/72 over 3 scored runs; machine time 40.6 min; cost $11.23.

## How much re-exploration resume saves

This was the question asked of C: whether a role session that keeps its context stops rebuilding knowledge in every stage. Every call is logged in `logs/calls.jsonl`, with its state, its role, whether it resumed, its seconds, its cost and its tool counts.

**Per call, over all 27 C runs (C1, C2, C3 and C3b):**

| State | Session | Calls | Bash+Read per call | Seconds per call | $ per call |
|---|---|---|---|---|---|
| Analyse | first | 27 | 3.4 | 77 | 0.34 |
| Check | first | 37 | 0.0 | 34 | 0.00 |
| Design | first | 27 | 24.6 | 614 | 2.75 |
| Design | resumed | 10 | 3.7 | 125 | 0.53 |
| Publish | first | 28 | 0.1 | 34 | 0.00 |
| Report | resumed | 27 | 2.0 | 37 | 0.27 |
| Review | first | 27 | 15.3 | 99 | 0.52 |
| Review | resumed | 10 | 4.1 | 30 | 0.17 |
| Settle | resumed | 26 | 1.2 | 23 | 0.13 |

- **The Designer's fix rounds** (Design resumed after a check or review send-back): 3.7 Bash+Read and 125 s per call, against 24.5 and 614 s for its first call. That is 85% fewer exploring calls.
- **The Reviewer's second review:** 4.1 Bash+Read and 30 s, against 15.3 and 101 s.
- **Report** (the Designer resumed after the review): 1.9 Bash+Read, 37 s, $0.27.
- **Settle** (the Analyst resumed with the owner's answers): 1.2 Bash+Read, 24 s, $0.14.
- **Formalize v1's own repeat calls re-read everything.** In v1m/s1, ListStates read 5 files on its first call and 4 on its second, and ListRoles 3 and 3. In v1m/s3, 14 WritePhase calls averaged 17.7 Bash+Read each.

**Per stage against Formalize v1** (v1m, the same source, same logging):

| Run | End | Machine | Cost | Calls (reworks) | Bash+Read, total |
|---|---|---|---|---|---|
| v1m s1 | formalized | 5.5 min | $1.73 | 15 (2) | 53: Inventory–ListStates 22, Plan 9, WritePhase 6, Paths 4, Check 4, Verify 3, Report 5 |
| C1 s1 | formalized | 5.5 min | $1.52 | 8 (1) | 31: Analyse 3, Settle 1, Design 17, Review 5, Report 2 |
| C2 s1 | formalized | 4.2 min | $1.27 | 7 (0) | 22: Analyse 3, Settle 1, Design 10, Review 6, Report 2 |
| v1m s3 | **checkFailed** | 27.9 min | $14.49 | 26 (17) | 294: WritePhase 248 over 14 calls, Plan 17, ListStates 11 |
| C1 s3 | formalized | 19.8 min | $4.97 | 7 (0) | 61: Design 33, Review 19 |
| C2 s3 | formalized | 20.8 min | $5.10 | 9 (3) | 46: Design 25 over 2 calls (12 then 13), Review 15 over 2 |

So resume saves what it promised. A role's second and later calls explore 75–85% less, and a run makes 7–10 agent calls where Formalize makes 15–27. On s3 that is 46–61 Bash+Read where v1 made 294.

The measured cost of a resume is small, once the role's tool list is the same in every state (see the failures below). The first call of each role still pays for reading the skill: the Designer's first call is 60–75% of a run's cost.

**What resume did not fix.** Most of the score losses come from things no context fixes:
- the paths (generated by code here, by the brief's rule), which cost C2 points in every iteration;
- flat charts;
- the skill's layer checks stopping `check.sh` on false RULE findings (s7, s8);
- a C9 harness bug.

ANALYSIS.md §4 said C "does not fix gates, brittleness or volume". C fixes gates by design: checks advise, and only certain faults are hard. It fixes brittleness: no run failed, and every one of the 27 runs ended `formalized`. It reduces volume: 7–10 calls per run. It does not fix judgement inside the Design stage, which is the same one big agent call the skill is.

## What C is

`README.md` describes the chart, the roles and the tools.

| | C | Formalize v1 |
|---|---|---|
| Processes, states | 1 process; 8 leaves, 1 composite | 7 processes, about 25 stages |
| Prompts | 2,384 words (7 prompts) | 15,464 words |
| Code | 844 lines of tools (wrapper 229, static check and generator 340, check 85, the rest drivers); the chart is tables only, with no trigger or handler code | 3,348 lines of handlers, triggers and libraries |
| Own scripted paths | 14 (`paths/`): all PASS, no AMBIGUOUS, `validate --strict` clean | 62 |

## Iterations

- **C0** (pilot, `evals/runs/C0/`): one s1 run. It showed that resumed calls re-cached the whole history, because a per-state `--json-schema` and MCP `submit_outputs` schema change the tool list. The fix: a role session's tools are the same in every state, the agent writes `.c-outputs.json`, and the wrapper submits it.
- **C1:** the design as in `README.md`, with one generated smoke path per end of each top process. Check and Publish became script steps run by the wrapper, with no model, from s2 on; s1 ran them on haiku.
- **C2** (after the C1 evaluations):
  - one generated path per covering route, plus each loop taken once and then on to each end;
  - start parameters from the decisions' rule cases;
  - stand-in rows' `when` inputs fed back into the form answers;
  - required form fields filled;
  - routes printed in `static.txt`;
  - stand-ins keyed on inputs, not path names;
  - Report leaves the library as reviewed;
  - layer findings must be fixed or contested.

  Two tweaks came during the iteration: the wrapper names the absolute working directory (after the C2 s3 failure below), and loops are composed to every end. The first applied from s4, the second from s5.
- **C3** (after the C2 evaluations):
  - a route for every pair no picked route takes;
  - `files` checks for the outputs of the leaves on a route;
  - short timer values for routes through a timer (`processes/smoke-params.json`);
  - the Designer's hand cases first;
  - only generated paths that reproduce are kept, the rest moved to `logs/check/unreproduced/` as advisory findings;
  - phases as composites and waits as parameters in `Design.md`;
  - an advisory for a flat root;
  - a crashed static check is a hard finding.
- **C3b:** C3 again on s1, s3 and s5, to see the variance.

## Variance (C3 against C3b)

| Scenario | C3 | C3b | C2 | C1 |
|---|---|---|---|---|
| s1 | 22 | 21 | 23 | 21 |
| s3 | 22 | 22 | 19 | 20 |
| s5 | 23 | 23 | 23 | 20 |

Two runs of one iteration differ by up to 1 point, and successive iterations of one scenario by up to 3. Iteration totals rose from 156 to 162 to 166: +6, then +4, which is about the size of the noise. Read the gain as about +1 per scenario from the path changes (C2 per criterion: 0–1 in C1, 1–3 in C2 and C3), offset elsewhere.

## Fairness: what the agents could see

The parent's fairness note arrived only after the runs were done; its messages were queued for hours. For every run C0–C3b:
- the driver passed the scenario's own `source.md` path;
- the agents had the repository as an `--add-dir`;
- the agents' Bash can reach the whole checkout.

I searched every agent transcript (`roles/calls/*.jsonl` of all 28 runs) for tool calls and outputs touching `expectations.md`, `evals/scenarios/` and `evals/runs/`:

- **`expectations.md`:** no agent opened or printed any. Analysts on s3 and s7 (C1, C2, C3, C3b) ran `ls` on the scenario folder while looking for the files the source names, so the file's name was listed.
- **Other runs' evaluations, RESULT.md and LOG.md:** no agent opened one. Repository-wide `grep -l` output named some:
  - C3 s1 saw the names of `C2/s1` RESULT.md and evaluation.md;
  - C3 s5 saw i9/i10 `s5` evaluation.md and LOG.md;
  - C2 s8 saw a few lines of `C1/s8` RESULT.md in a search, and disclosed it in its own RESULT.md.
- **Other runs' libraries of the same scenario,** content printed by searches for an engine idiom:
  - **C3 s4:** the `cases.json` of C1/s4 and C2/s4, printed whole.
  - **C3 s2:** timer lines of C1/s2, C2/s2 and v1/s2.
  - **C3 s8:** timer and spawn lines of C1/s8 and C2/s8.
  - **C1 s4, C2 s7:** lines of the skill sessions' i9/i12 `cases.json`.
  - **C1 s3, C2 s3, C3 s3, C3b s3, C1 s7, C2 s7:** the file names of earlier runs' fixtures (`AGENT-BRIEF.md` and the like), found while looking for the documents the source names.

So the evaluators' key was not read. But C3 s2, s4 and s8 saw parts of earlier designs of the same scenario, which may flatter those three C3 scores, by at most what the earlier designs got right. C1 is the cleanest iteration. Since C3b, `tools/run-c.sh` copies the source into the run's folder, adds only the work folder, the run folder, the skill and the engine's `examples/` as folders, and the prompts forbid reading `evals/`. Bash still reaches the checkout. Full isolation needs a run outside it, with copies of the skill and the CLI.

## Where the points go (C3, out of 24 per run)

- **C2 (paths), 1–3.** The brief forbids agent-written paths, so the paths are code-generated. Covering-route paths reach most ends and loops on small and medium libraries (s1, s3–s6: C2 = 2–3). On the large ones (s7 and s8: 1) they miss child-process routes and data-infeasible joins.
- **C4 and C5, often 2.** Flat charts, even after C3's "Phases" rule (s7, s8), a wait polled with no bound, descriptions that are not imperatives, and a vague `failed` description.
- **C8, mostly 2.** The Designer runs 3–7 checks (each runs validate), and the C8 rubric counts each as a validate attempt.
- **C9 fails** come from two causes outside C's design:
  1. The skill's `scripts/trace.mjs` `waits()` treats a real agent job in status `started` as idle and stops the run after 6 quiet seconds (s6, s7, and s3 in C3).
  2. A real agent that claims `drafted` without writing its required file fails the child at once (`src/agents/agents.ts:494`), before the state's `rounds` can send it back (s5 in C3 and C3b).

  The first is a bug in the skill's harness. The second is a design rule for the Designer prompt ("a file the rule checks is `required: false`"), not yet in C.

## Lessons

1. **Resume works, and is cheap once the tool list is stable.** A role's later calls explore 75–85% less and cost $0.13–0.53. There was one engine-side trap: Claude caches the tool list first. A per-state `--json-schema` or MCP `submit_outputs` schema re-cached the whole history on every resume (28.7k cache tokens written, against 0.4k). C's wrapper keeps a role's tools constant and submits the outputs itself. Also, `claude -p` reports `total_cost_usd` cumulative over a resumed session, so a call's own cost is the difference from the previous call.
2. **Fewer, larger states remove most of Formalize's brittleness.** There were 7–10 calls per run against 15–27. No run failed, all 27 ended `formalized`, and only certain faults are hard. Work is never lost, because the library is written straight into the host work folder and a Design call that stops is resumed. On s3, v1m ended `checkFailed` after 28 min and $14.49; C ended `formalized` in 20–21 min for $5–6.
3. **The quality ceiling is the Design call, which is one agent following the skill.** Resume cannot add what that call misses. C scores 18–23 on the scenarios where the skill scores 20–24. The rest of C (Analyst, Reviewer, check) adds an independent review and owner questions, but the Reviewer rarely sends back. It sent back in 10 of 27 runs (no Check hard fault ever did), and it accepts "minor" gaps an evaluator then counts.
4. **Code-generated paths are the weak part, and the brief's rule costs C2 points.**
   - Covering routes are walks over state keys. The generator must guess data that makes each walk happen: decision values fed back into form fields, stand-in `when` inputs, start parameters from cases, hand cases first.
   - Its paths reproduce on simple charts and not on charts whose routes depend on counters, several forms per state, or children.
   - Keeping only the reproducing paths (C3) makes the check honest but leaves gaps.
   - The evaluators asked again and again for checks of children, files and values that no route walk derives.
5. **The skill's layers block the evaluator's check on large libraries.** On s7 and s8, `cases.mjs` reports RULE findings that the evaluators judged false: timer-only leaves, absent values that every route sets, out-of-schema parameters, and `_` keys. The skill's `check.sh` then runs no path, so C2 drops even where C's own check ran the paths with `CHECK_LAYERS=0`.
6. **Never let a check pass because a tool crashed.** C3 s1's first run passed with "advisory 0" because `static.mjs` threw. The run was voided and re-run, and a crash is now a hard finding.

## Failures and their causes

| Run | What happened | Cause | Fixed in |
|---|---|---|---|
| C0 s1 (pilot) | resumed calls cost as much as fresh ones | the tool list changed per state | wrapper: constant tools, `.c-outputs.json` |
| C1 s1 | Publish ran twice | a haiku agent ran the command wrong | Check and Publish became script steps (`Script:` lines, no model) |
| C2 s3 | the analysis and owner questions were lost; the Designer worked from the source alone | the Analyst took the repository (an `--add-dir`) for its working directory and wrote `model/` and `.c-outputs.json` there; the engine failed the state, and `Model:failed → Design` went on | the wrapper names the absolute working directory and takes a fresh `.c-outputs.json` from an added folder |
| C3 s1, first run (voided, not in the tables) | the check reported nothing and the run passed | `static.mjs` threw (`lib` used before it was defined); `check-c.sh` read the crash as no findings | fixed; a crashed static check is now a hard finding; s1 re-run |
| C3 s2 | the skill's `check.sh` stopped on `CASE FAILS` | C3 asked for `_shortParams` in `cases.json`, which `cases.mjs` refuses | the short values moved to `processes/smoke-params.json` (from C3 s3 on) |
| C9 on C2 s6, C2 s7, C3 s3, C3 s6, C3 s7 | real-agent runs stopped as "waits on nothing" | skill `scripts/trace.mjs` `waits()` ignores the `started` job status | not fixable in C (outside this folder); reported |
| C9 on C3 s5, C3b s5 | a section child failed | the real agent claimed `drafted` without writing `section.md`; a missing required file is a hard failure before the state's rounds | not fixed; next change: Design.md declares rule-checked agent files `required: false` |

## What to change next (not done: the gains had reached the noise)

1. In `prompts/Design.md`, rule-checked agent file outputs become `required: false`, so a lazy first turn costs a round, not the run.
2. A real-agent smoke stage after Check, through one agent loop, that sends failures to Design, once the skill's `trace.mjs` treats `started` jobs as live.
3. In `static.mjs`:
   - routes for child processes, pinned with `children` counts;
   - `files` content checks taken from the outcome (headings);
   - one loop taken twice with an unchanged answer.
4. Let the Designer add a few hand paths for ends no generated path reproduces. This needs the owner's leave, since it relaxes the brief's "no agent-written paths".

## Answer to ANALYSIS.md §4 C

The analysis said C would cut relearning a little, keep Formalize's structure, and fix neither gates, brittleness nor volume, and it suggested retiring C. Measured:
- **Relearning:** cut by 75–85% per later call.
- **Gates:** fixed, because only certain faults are hard.
- **Brittleness:** fixed, with 0 failed runs in 27; v1m failed s3.
- **Volume:** reduced, with 7–10 calls a run.
- **Speed and cost:** C's machine time is close to the skill's on small sources (4–10 min) and longer on large ones (17–38 min). It costs $1.3–8.6 a run.
- **Score:** 166/192 at best, against the skill's 180/192.

C is a sound shell around one Design session. In effect it is alternative B (hybrid) with an Analyst and a Reviewer added, and its score is bounded by that session plus code-generated paths. Keep it only if the Reviewer and owner-question stages earn their cost. On these 8 scenarios they did not raise the score above the skill's.

