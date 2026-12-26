# Why Formalize is slower and less reliable than the skill

**The question** (from the project owner): why is the FSM-based approach slower, and why does it give worse results than simple skills? Can it be improved? What are the alternatives?

**The short answer.** On simple sources Formalize scores about the same as the skill, but it takes 1.5–2 times as long. On the complex source (s3, the triage skill) its best run beat the skill, but that run cost $11 and took 38 minutes. Its last three runs scored 20, 17 and 13, against the skill's 21–22. The losses come from three things. The stages have no shared memory, so each one relearns what earlier stages knew. The code checks act as hard gates that no agent can overrule, and some of those checks are wrong. And when one stage fails, the whole run fails. The single skill session avoids all three: it keeps everything in one context, it treats `check.sh` (the skill's check script) as evidence rather than as a judge, and it fixes its own failures.

Sources: `evals/runs/<tag>/<scenario>/evaluation.{md,json}` and `logs/metrics.json`, the skill sessions' `LOG.md`, and this folder's `PERFORMANCE.md` and `LOG.md`. All paths below are relative to `docs/from-description-to-run/`.

## 1. The facts

Terms used in this section:
- **Score**: the evaluator's total over criteria C1–C8 (rubric criteria), out of 24.
- **C9**: a run with a real agent.
- **i16/i17**: the skill's iterations 16 and 17.
- **fzN**: Formalize iteration N. **v1** is Formalize's final tables-only version.
- **Machine time**: for Formalize, `machineSec` from `metrics.json`, which is wall time minus the expert's waits. For the skill, it is the session's wall time from the "wall time" line of its `LOG.md`. That figure includes the session's own real-agent run, which Formalize leaves to the evaluator.
- **Reworks**: `reworkCalls`, the agent calls that redo a stage after a check or Verify sends it back.

**The skill's cost was never measured.** Its LOG.md files record no tokens or dollars. Every skill session is one agent session. Where the source has agent states, the session also makes one real-agent run inside `check.sh`. The skill has no rework counter, so its tables list `check.sh` runs instead (from the "Totals" in each LOG.md).

### s1, the purchase request (simple, one workflow, no agent states)

| run | score | machine time | cost | agent calls | reworks |
|---|---|---|---|---|---|
| skill i16 | 23 | ≈5 min | not measured | 1 session | – (2 check.sh runs) |
| skill i17 | 23 | ≈3.7 min | not measured | 1 session | – (2 check.sh runs) |
| fz3 | 24 | 6.0 min | $2.64 | 14 | 0 |
| fz4 | 24 | 7.8 min | $2.78 | 15 | 1 |
| fz6 | 22 | 5.4 min | $1.85 | 17 | 3 |
| fz7 | 24 | 5.2 min | $1.80 | 17 | 3 |
| fz8 | 24 | 6.8 min | $2.24 | 18 | 1 |
| v1 | 22 | 7.2 min | $2.35 | 18 | 1 |
| fz7c (code style) | 14 | 65.6 min, `timedOut` | $3.46 | 22 | 5 |

### s3, the triage skill (complex: 9 agent states, an outside tracker, person loops)

| run | score | machine time | cost | agent calls | reworks | end |
|---|---|---|---|---|---|---|
| skill i16 | 21 | 18 min | not measured | 1 session | – (3 check.sh runs) | done |
| skill i17 | 22 | 22.5 min | not measured | 1 session | – (5 check.sh runs) | done |
| fz1 | 21 | 74.8 min | $24.27 | 30 | 8 | formalized |
| fz2 | 23 | 62.5 min | $19.62 | 23 | 6 | formalized |
| fz4 | 24 | 37.6 min | $11.29 | 18 | 2 | formalized |
| fz6 | 20 | 25.5 min | $7.68 | 27 | 9 | formalized |
| fz7 | 17 | 34.8 min | $6.90 | 18 | 5 | **checkFailed** |
| fz8 | 13 | 38.2 min | $11.95 | 27 | 2 | **childFailed** |

### s5, report generation (people, agents and parallel children)

| run | score | machine time | cost | agent calls | reworks |
|---|---|---|---|---|---|
| skill i16 | 23 | 9.3 min | not measured | 1 session | – (3 check.sh runs) |
| skill i17 | 24 | 11.6 min | not measured | 1 session | – (4 check.sh runs) |
| fz5 | 21 | 19.4 min | $5.64 | 17 | 2 |
| fz6 | 23 | 8.9 min | $2.21 | 14 | 2 |
| fz7 | 23 | 9.8 min | $2.74 | 15 | 2 |
| fz8 | 24 | 15.0 min | $4.79 | 22 | 3 |
| fz8d (deep grouping) | 22 | 32.8 min | $5.58 | 24 | 4 |

### s2, the incident runbook

The skill scored 24 in i16 (≈8.4 min) and 23 in i17 (≈10.3 min). **There is no Formalize s2 run on this branch.** The v1 figure in the brief (30 min, 7 reworks, unverified) cannot be checked here.

### What the tables show

- **The score gap is a tail, not an average.** On s1, Formalize's runs average 22.9 (fz1–v1, tables style) against the skill's 22–23. On s5 they average 22.6 against 23. On s3, Formalize's best run (fz4, 24) beats every skill run. The losses are the failed runs: fz7/s3 at 17, fz8/s3 at 13 and fz7c/s1 at 14. The skill has had no failed run since i2 (`evals/iterations.md`).
- **Formalize is slower everywhere it scores well.** On s1 it takes 5.2–7.8 min against 3.7–5. On s3 its best score took 37.6 min against 18–22.5. Its fastest s3 run (fz6, 25.5 min) scored 20.
- **Sample size.** Each cell is one run. fz8 and fz8d on s5 differ by a factor of two in time (the grouping experiment aside). Treat any difference under about 2 points or 30% as noise.

## 2. Root causes

Terms used in this section:
- **Stage**: one agent call (`claude -p`) in Formalize.
- **Code check**: a trigger or handler that refuses a stage's output.
- **Paths**: the stage that writes test paths.
- **CEL**: the rule expressions in event tables.

### Confirmed: brittleness, where one stage failure ends the run (inherent in the current design; fixable)

Both low s3 scores are runs that died, not bad designs.
- **fz8/s3 (13).** WritePaths ran into its 20-minute `timeout`, and "None of the agent's files reached the engine", so the library had no paths at all. C2 (path coverage) scored 0, and with no MAPPING.md or RESULT.md, C3 and C4 lost a point each (`evals/runs/fz8/s3-triage-skill/evaluation.md`). The evaluator scored the chart itself as good: "Hierarchy is much better than fz7".
- **fz7/s3 (17).** It ended `checkFailed` in the Paths child after three rounds, before Verify and Report ran.

The cause is structural. An agent works in a temporary copy, and only declared outputs are kept, and only on success (`LOG.md`, first entries). A skill session that runs out of time still leaves every file it wrote.

### Confirmed: code checks that are wrong or too strict, with no way to overrule them (fixable)

- **fz7/s3.** CheckPaths (`processes/Paths/handlers/main/paths.ts:483-487`) demanded a re-ask path for a form whose schema makes the blank answer impossible. "The agent diagnosed it and nothing listened": WritePaths returned `chartFault` twice with the right fix, but only Publish reads `chartFault`, and CheckPaths repeated the impossible demand until `checkFailed`. The cause was Chart.md's own example rule.
- **fz6/s3.** It took 9 reworks. Two were question-format refusals (`from`/`items` written for `about`), the third run in a row with that refusal. Two Verify rounds (191 s, 12% of machine time) chased `AMBIGUOUS` pairs between hand paths and the engine's generated `sendback-*` paths, which is a fault in Formalize's own path generator (`evals/runs/fz6/s3-triage-skill/evaluation.md`).
- **v1/s1.** The Validate lint deleted a check the expert had asked for ("a rule may not require the person to change what they were shown"), which cost a C5 point (events and outcomes).
- **fz8/s1.** Code-generated gap questions duplicated a States question with the opposite default.

Compare the skill. When i17/s3's step-3 lint could not pass as written, the session wrote "FRICTION … Did instead: accepted 'only missing path files'" and went on (`evals/runs/i17/s3-triage-skill/LOG.md`). The checker is the same kind of code. The difference is that an agent with judgment reads its verdict.

### Confirmed: context lost between stages, so stages re-derive things (inherent in per-stage calls; partly fixable)

`PERFORMANCE.md` §2: "Paths also reads engine sources, `check.sh`, `trace.mjs` and `standins.ts`: in s3, 17 of its 30 Bash calls were such exploration. This is the cost of splitting: each stage learns the engine and the model again." Chart and Paths page through truncated `cat` output and write generator scripts (`chart.py` 161 s). The same loss blocks information flowing backwards: a later stage's diagnosis reaches an earlier stage only through a channel someone designed in advance (the fz7 `chartFault` above).

### Confirmed: too much generated work, written and checked more than once (fixable)

About half the critical path is output tokens (`PERFORMANCE.md` §2). Formalize writes more and checks it more often.
- **s3 paths:** "Formalize wrote 85 paths, 3.9 times as many [as the skill's 22], half of them generated by the engine, and checked each of them about four times".
- **fz6/s3 overlap:** ListStates, Events and Chart wrote 43k, 47k and 48k output tokens describing overlapping things.
- **fz8/s3 Detail:** 13 Detail calls wrote 279k output tokens for $7.87, 66% of the run's cost (`metrics.json`).

### Confirmed: the test-path stage dominates complex runs (fixable)

- fz7/s3: WritePaths took 1,258 s of 2,148 s wall (59%).
- fz8d/s5: WritePaths call 1 took 1,128 s of 1,970 s machine time (57%).
- fz8/s3: WritePaths took the full 20-minute timeout.

In each case the agent ran `check.sh` over every path at the default 300 s per-path limit, inside its own 10-minute command limit (`evals/runs/fz7/s3-triage-skill/evaluation.md`, item 3). In fz8, Detail took that role instead: 1,656 s of 2,343 s of stage time.

### Confirmed, but it is an eval artefact: check.sh contention

On s3, `check.sh` took 58 s alone against 310 s and 382 s inside the run (three scenarios at once on 4 CPUs, `PERFORMANCE.md` §2). The skill sessions ran eight at once too (all i16 sessions started at 00:26), so contention hits both approaches. Formalize suffers more because it runs about 4 times as many path executions.

### Partly confirmed: many sequential calls on the critical path

- **Rejected as process overhead:** starting a call costs about 0.8 s, under 4% of a run (`PERFORMANCE.md` §1).
- **Confirmed as serialisation:** the sum of stage times is close to wall time (fz6/s3: 1,683 s against 1,572 s; fz7/s3: 2,241 s against 2,148 s), so little runs in parallel. Every rework re-runs a chain, for example Verify → Chart → Paths → Check → Verify: 713 s on fz5/s3.

### Minor: the expert channel

On s3 the expert answered 12–20 questions in 42–61 s. The second Analyse round after the answers took 17–118 s (`PERFORMANCE.md` §2). It costs time, but no score loss traces to it. The skill asks nobody and records its ambiguities in RESULT.md.

### Confirmed: the formalizer's own complexity

Formalize has:
- 7 processes (8 while Code existed);
- 3,348 lines of handler, trigger and library code, including `formalize.ts` (924 lines), its triggers (740) and `merge.ts` (488), with `lib/checks.ts` duplicated because validator rule P6 forbids imports from outside a process;
- 15,464 words of prompts;
- 64 test paths and 1,185 lines of stand-ins.

The skill has 11,186 words of Markdown and 2,233 lines of scripts. Every Formalize iteration had to change charts, prompts, stand-ins and paths together (`LOG.md`, fz6–v1: 35 → 60 paths). Its failures were its own bugs: a prompt example in fz7, a path generator in fz6, a lint in v1. Each fix moved the failure somewhere else. fz7 fixed fz6's faults and failed on s3 in a new way, and fz8 then failed on s3 in yet another way.

### What one agent with full context does better

i17/s3 reads every reference once (about 5 min), designs "in head", writes the chart, code and 22 paths, and runs `check.sh` five times. Its first full run passed 22/22. The session never re-derives anything, it overrules a wrong lint with a written reason, and it decides for itself which paths are worth writing.

### Inherent or fixable

- **Inherent in per-stage calls:** relearning context, the cost of designed channels for every backward flow, and more total output.
- **Fixable:** checks as hard gates, losing work on a timeout, generated paths, `check.sh` misuse inside agents, and contention.

### Why a plain agent loop beats a fixed pipeline here

The owner's follow-up question: Claude Code or Codex-style tools answer a prompt by forming a hypothesis, writing a to-do list, working through it and verifying each step, and they are fast. Why is building the FSM model slower and worse?

The two differ in four ways. The skill session is exactly such a loop. Formalize replaces the loop with a plan fixed in advance.

1. **Who makes the plan, and when.** The agent writes its to-do list after reading this source, and rewrites it when something surprises it. Formalize's to-do list is its chart, written once by its designers for every source. A one-phase s1 still runs Plan and GapReview: 44 s and $0.20, then 11 s and $0.16, for a review that found nothing (`evals/runs/fz8/s1-purchase-request/evaluation.json`). An s3 source cannot add a step that the chart lacks.
2. **Where the knowledge lives.** In the loop, everything learned stays in one context, so step 7 knows what step 2 found out. Formalize's steps start blind and rebuild that knowledge from files (17 of 30 Bash calls in s3's Paths were exploration).
3. **Who judges a verification.** In the loop, the agent reads a test result and decides whether the test or the work is wrong. In Formalize, code decides, and a wrong check wins: fz7/s3's agent named the right fix twice and was overruled until `checkFailed`.
4. **What a failure costs.** In the loop, a failed step costs one more try. In Formalize it can cost the run: fz8/s3 lost every file to one timeout.

Coding agents are also trained and tuned for exactly this loop. Formalize cuts it into fragments of about 15 calls, each a short prompt with a narrow view. That throws away the thing the model does best: noticing, from the whole picture, what to do next.

An FSM suits work whose steps are known before it starts and that waits on the outside world: people, timers, parallel jobs, restarts. Formalization is open design with fast local feedback, which is the kind of work an adaptive loop is for. This is the main inherent reason. The fixable reasons above make it worse, but fixing them would not remove it.

## 3. What could be improved in Formalize, ranked

Estimates are for s3 unless noted. They come from `PERFORMANCE.md` §4–5 or from the runs cited.

1. **Code checks only advise unless they are certain.** A stage can contest a refusal with a reason, and a contested refusal goes to Verify and RESULT.md instead of looping. Keep hard refusals for facts that are certain: validate errors, files that fail to parse, missing outputs. This would have saved fz7/s3 (+5–7 points), two fz6/s3 rounds (191 s) and v1/s1's point. **Effect: the largest on score.**
2. **Never lose work.** On a timeout or a stage failure, keep the agent's partial outputs and go on to Report marked Unverified, never straight to `childFailed`. fz8/s3 would have kept its chart and some paths: from 13 to an estimated 18–21. **Large on score, small to build.**
3. **Deterministic layers instead of agent-written paths, and the check run by the engine.** v1 already proves routes and rules in layers 1–2, keeping 1 of 6 paths on s1 and 4 of 8 on s5 (`LOG.md`, "layered verification"). Run `check.sh` once per round outside the agent, with short per-path limits. **Estimate: 600 s saved under load and 60–120 s on an idle machine (`PERFORMANCE.md`, change 1), plus most of WritePaths' 1,100–1,250 s stalls.** The layers must be advisory too: on fz8/s3's chart they gave a false `IMPURE`.
4. **Fewer, larger stages, with a session resume.** Merge Plan, Detail and Paths into one resumed design session, and keep the small listing stages as single structured calls. A measured resume saved 16% on Chart. The larger gain is removing the re-exploration (17 of 30 Bash calls). **Estimate: 150–250 s, and fewer duplicated tokens.**
5. **Run evals one scenario at a time, or size `CHECK_JOBS` to the free CPUs.** **≈570 s on s3, ≈150 s on s5** (measured), at no cost to the design.
6. **Parallelism.** Detail per phase cut the s3 design critical path to 513 s in the hand trial, but it raised cost and gave nothing on one-phase sources. Use it only for sources with several phases.
7. **Model tiers.** Sonnet and low effort gave no speed-up on Chart: they took more turns (`PERFORMANCE.md` §3, variants D and E). This saves money, not time.

Together, items 1–5 might bring s3 to roughly 20–25 min and $6–8, with no failed runs. That is still no faster than the skill, at a known cost.

## 4. Alternative solutions

Terms used in this section:
- **HFSM**: the engine's hierarchical state machines.
- **Layers**: the skill's deterministic route and case checks.

**A. The skill plus a deterministic checker (today's i17).**
- *Pros:* the best results per minute, with no failed run since i2, full context, and judgment over the checker. It is cheap to change: one iteration edits prose and a script.
- *Cons:* cost unmeasured; no restart or audit trail; long sessions on big sources (s7: 46 min). Prose rules stop working at some point: events joining two facts are "in six of eight scenarios, despite v19's explicit rule" (`evals/iterations.md`, i17). The planned v20 moves such rules into lints.

**B. A hybrid: an HFSM for the outer steps and one skill session for the design.**
- *Shape:* Intake → Design → Check → Verify → Report.
  - Design is one long-lived agent session that follows the skill, with a long timeout and its partial work kept.
  - Check runs `check.sh` and the layers as code.
  - Verify is a fresh agent that reviews the library the way the evaluator does.
  - Each send-back resumes the same Design session with the failures, as warnings it may contest.
  - Expert questions go through a form only when the session asks one.
- *Pros:* the skill's context and judgment, plus the engine's restart, audit trail, timeouts and an independent Verify. It is small: a few states, no relearning.
- *Cons:* two systems to keep. The session's context grows over rework rounds.

**C. An HFSM with long-lived sessions per role (Analyst, Designer, Tester).**
- *Pros:* less relearning (resume: −16% on one stage, measured), and it keeps Formalize's structure.
- *Cons:* it does not fix gates, brittleness or volume. It ties each stage to one model. It is most of today's complexity with a modest gain.

**D. A compiler: the LLM writes an intermediate model once, and code generates charts, tables and paths.**
- *Pros:* deterministic, cheap, and repeatable. Formalize is partly there already: `model.json`, Merge, and the layers that derive routes and cases.
- *Cons:* prompts, stand-ins, outside fakes and judgment calls still need an agent. Whatever the model cannot express becomes a "departure". The upfront engineering is large, and the s3-class sources are where it would be tested hardest.
- *Best use:* inside A or B, for the mechanical parts: path skeletons from layers, and table scaffolds from a mapping.

**E. Use the HFSM where it shines.**
The engine's strengths are running the produced processes: people waiting on forms, agents, timers, parallel children, restart and audit. Formalization itself is one creative design task with a feedback loop. None of the evidence shows the engine making that task better, and it makes the task brittle.

**Recommendation: A now, B as the experiment, D for the mechanical parts, E as the framing.** Retire C.

## 5. What to do next, in order

1. **Freeze Formalize v1.** Keep it as a test of the engine (it exercises spawns, tables, tiers and data scopes), not as the product path.
2. **Measure the skill's cost.** Log tokens and dollars per session, so the comparison has both halves.
3. **Ship skill v20 as planned.** It turns the recurring prose rules into `check.sh` lints that warn ("or" in events, `--mapping` at step 3). Measure it on all 8 scenarios.
4. **Build hybrid B** in about 5 states, reusing Formalize's Check, Verify and Report. Design is a resumed skill session; every check warns rather than gates, and partial work is always kept.
5. **Decide by measurement.** Run skill v20 and hybrid B on all 8 scenarios, 2 runs each to see the variance, on an idle machine (scenarios in series, or `CHECK_JOBS` set). Adopt B if:
   - the total score is within 4 points of the skill (out of 384 over 16 runs);
   - no run scores below 20;
   - median machine time is at most 1.3 times the skill's;
   - cost is at most 1.5 times the skill's.

   Otherwise keep A and use the HFSM only to run what A produces.
