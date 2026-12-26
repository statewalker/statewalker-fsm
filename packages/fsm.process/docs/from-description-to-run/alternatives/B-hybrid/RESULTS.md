# Alternative B, the hybrid: results

Terms:
- **skill**: one agent session following written instructions; its iterations are i16 and i17.
- **Formalize**: the formalizer as an HFSM; its final version is v1.
- **design session**: B's one Claude session that follows the skill and is resumed on each send-back.
- **send-back**: findings returned to that session.
- **trial**: one path run with the real agent.
- **C1–C9**: the rubric's criteria; C9 is the real-agent run.

Everything here is measured on this branch (`claude/fsm-eval-alt-b`). Runs are in `evals/runs/B1`, `B2`, `B3` and `B3v`; the evaluations are in each run's `evaluation.{md,json}`. The machine has 4 CPUs, and at most 2 runs ran at once (plus up to 2 evaluators).

## The three iterations

| tag | what changed |
|---|---|
| **B1** | The shell as built: Intake → Design ⇄ Ask → Check → Verify → Report. Check is code: hard refusals plus advice from the layers, the mapping lint, `flow.mjs` and one smoke path from `smoke.mjs`. Design writes no paths (the brief). |
| **B2** | Check uses the shared `check.sh --static` (its ERROR lines are hard refusals) and the shared path generator `--static --paths`. Trial paths the session writes in `.scratch/paths/` are run, and those that pass are kept in `paths/`. Design must write a trial path for each end or loop the generator misses. After the last review, the session gets one more fix turn with no review after it. `validate` is run through the check. |
| **B3** | A **Trial** state after Verify passes: one path (the session's `real-*` path, else the generated path to the main end) run with the real agent, by code. A failure is sent back to the design session, which may contest it. Check also runs every path once, scripted, as advice. Generated paths that fail are dropped. Verify asks for a composite per phase whose states share data, `has()` guards on optional outputs, and a fake for each outside system. The design session gets a private copy of the source (see Failures). |

## Per scenario

Score is C1–C8, out of 24. Machine time is wall time less the expert's waits (no run asked the owner a question). Cost is corrected for resumed calls (see Failures). Calls are agent calls; Intake, Check, Trial and Report are code, not counted. Reworks are design turns after a send-back, plus reviews after the first.

| scenario | skill i16 | skill i17 | Formalize v1 | B1 | B2 | **B3** | B3 C9 | B3 machine | B3 cost | B3 calls | B3 reworks |
|---|---|---|---|---|---|---|---|---|---|---|---|
| s1 purchase request | 23 | 23 | 22 | 21 | 24 | **24** | n/a | 4.5 min | $1.66 | 2 | 0 |
| s2 incident runbook | 24 | 23 | 15 | 20 | 22 | **21** | pass | 13.3 min | $3.67 | 4 | 2 |
| s3 triage skill | 21 | 22 | – | 18 | 21 | **22** | pass | 52.8 min | $7.17 | 4 | 2 |
| s4 code-review skill | 23 | 22 | – | 20 | 24 | **21** | pass | 10.8 min | $3.41 | 2 | 0 |
| s5 report generation | 23 | 24 | – | 20 | 23 | **23** | pass | 15.1 min | $3.94 | 4 | 2 |
| s6 plan-to-tickets skill | 22 | 23 | – | 18 | 22 | **21** | pass | 30.5 min | $4.90 | 4 | 2 |
| s7 follow-up skill | 24 | 21 | – | 15 | 18 | **23** | pass | 59.8 min | $11.28 | 6 | 4 |
| s8 onboarding | 20 | 22 | – | 16 | 19 | **19** | pass | 33.4 min | $6.85 | 4 | 2 |
| **total** | 180 | 180 | – | **148** | **173** | **174** | 7/7 | 220 min | $42.88 | | |

C9 by iteration, over the scenarios with agent states:
- **B1:** 6 of 6 pass. s3's pass needed a check-script fix in the evaluator's copy.
- **B2:** 4 of 6 pass. s5 failed when a real writer left its required file unwritten. s7 failed on an unguarded optional output.
- **B3:** 7 of 7 pass. s8 has an agent state in B3.

B3's trial passed on every scenario with agent states except s7, where it failed on the path's own over-strict check: the real agent did an `npm publish --dry-run`, as the source asks.

Per iteration, all eight scenarios:

| | B1 | B2 | B3 |
|---|---|---|---|
| total (of 192) | 148 | 173 | 174 |
| C2 (paths), sum of 24 | 1 | 21 | 22 |
| machine time | 104 min | 118 min | 220 min |
| cost, corrected (design and review calls; B3's trial agents not included) | $34.12 | $34.97 | $42.88 |
| cost as first reported | $57.77 | $48.05 | – |
| design turns | 13 | 11 | 15 |

Full per-criterion tables come from `bin/results.py B1 B2 B3`.

### Against the other alternatives (best iteration each, from their branches)

| | total | machine time | cost |
|---|---|---|---|
| skill i16 / i17 | 180 / 180 | not summed (LOG.md: s1 4–5, s2 8–10, s3 18–22, s5 9–12 min) | not measured |
| A4, the skill plus a checker | 177 | 141 min | $40.86 |
| **B3, the hybrid** | **174** | 220 min | $42.88 |
| B2, the hybrid without the trial | 173 | 118 min | $34.97 |
| D4, a compiler | 167 | 43 min | $17.87 |
| C3, role sessions | 166 | 152 min | $38.40 |

Each figure is one run per scenario. ANALYSIS.md's rule of thumb is that a difference under about 2 points or 30% is noise. B3 and A4 are within that on score. B3 is about 1.5 times A4's time, mostly in its code check.

### Variance (s1, s3, s5 run a second time on B3: tag B3v)

| scenario | B3 | B3v | machine time (B3 / B3v) | cost | design turns |
|---|---|---|---|---|---|
| s1 | 24 | 24 | 4.5 / 3.2 min | $1.66 / $1.06 | 1 / 1 |
| s3 | 22 | 22 | 52.8 / 55.9 min | $7.17 / $7.44 | 2 / 3 |
| s5 | 23 | 24 | 15.1 / 14.4 min | $3.94 / $4.07 | 2 / 2 |

- **s1:** the B3v score is **contaminated**. Its design session read `.claude/skills/fsm-process-from-description/scripts/test/purchase/`, a solved library of this very source, and its chart is that fixture's with three names changed (the evaluator diffed the transitions). B1, B2 and B3 s1 did not open it; B's totals use B3's clean s1. Five sessions on other scenarios opened the fixture only as an example of a tables library.
- **s3** scored 22 both times, but lost different points: B3 lost C4 (a composite with no outputs) and C8; B3v lost C5 (a description not an imperative) and C8. Time and cost were within 6%.
- **s5** differed by one point (23 → 24), on C8. Both runs had one review send-back; the evaluators judged effort differently (B3: 28 check runs, C8 2; B3v: C8 3).
- **Spread:** 0–1 point per scenario. Time and cost moved within 6% on s3 and s5, and by about 30% on the short s1. The differences between B2 and B3 per scenario (−3 to +5) are larger than this, but they sum to +1.

## Size

- **The shell:** one process, `Hybrid`, with 10 states and 41 transitions. Every leaf is an events table, so the shell has no trigger or handler code.
- **Prompts:** 2,290 words. Design 969, Verify 627, Check 255, Report 218, Trial 152, Intake 69.
- **Code in use, about 560 lines:**
  - `bin/b-agent.mjs` (197), the agent command;
  - `bin/players.mjs` (183), the code players for Intake, Check, Trial and Report;
  - `bin/run.sh` (71), the driver;
  - `bin/metrics.mjs` (40), `bin/recost.py` (25), `bin/eval-prompt.sh` (26).
- **B1-only code, kept but unused since B2:** `bin/smoke.mjs` (200) and `bin/flow.mjs` (72). The shared `check.sh --static` replaced them.
- **The shell's own tests:** 9 scripted paths (`check.sh .`: static ok, 9 PASS), and `test/agent.test.sh` (14 checks, with a fake `claude`).
- **Compared with Formalize:** 7 processes, 3,348 lines of code and 15,464 prompt words.

## Lessons

1. **The hybrid keeps the skill's quality and adds an audit trail, and only a little else.** On score B3 is the skill's equal within noise (174 against 180), and so is A4 (177). The design session does almost all the work. The shell's own contributions show in three places:
   - the paths it generates and keeps (C2 went from 1 to 22, a +21 swing from B1 to B2);
   - the real-agent trial (C9 went from 4/6 to 7/7);
   - the review send-backs. They fixed real defects on s3, s5 and s7, but on s7 in B1 the rounds ran out before the defect was fixed.
2. **Resuming one session works, and it is cheap.**
   - Every send-back reached the session that did the work, with its context. No session re-read the skill on a later turn.
   - After the cost correction, a resumed turn costs $0.37–1.83 and takes 1–7 minutes. A first turn costs $1.13–7.27 and takes 3–22 minutes.
   - The context does grow (about 220k tokens on s7), but prompt caching makes re-reading it cheap.
3. **Never losing work is easy with a host-side agent command.** The engine's own adapter keeps an agent's files only when the call succeeds, and it cannot resume a session. `b-agent.mjs` runs the design session in the work folder itself, so a timeout loses nothing. `test/agent.test.sh` checks this with a fake `claude` that sleeps past the deadline. No real run timed out.
4. **Code checks as advice, and contested findings, worked as designed, and were little used.** Two design sessions contested a finding, B2 s2 and B3 s2. In B2 s2, a clock trigger for the paging window would break "tables only". In B3 s2, a postmortem composite that `validate --strict` refuses with D5. Both disputes reached the next review and RESULT.md's `### Contested`. In both runs the next review passed. The evaluators scored B3 s2's hierarchy 3, and B2 s2's paths 3 (its timer paths run in a script). Otherwise the sessions fixed what reviewers found. Hard refusals came only from validate errors, which the session fixed.
5. **Owner questions were never asked.** In 24 runs (B1–B3) no design session opened the question form. Each decided open points itself and listed them in RESULT.md, as the skill says. The evaluators sometimes marked down a route-changing decision made without asking (B3 s4 C3). The form path is tested only by the shell's scripted `question` path.
6. **The real-agent trial is the one check that finds what nothing static can.**
   - Three examples of what only a real run showed: a real writer returning its claim without writing its file (B2 s5), an unguarded optional output (B2 s7), and a reviewer that legitimately ran `npm publish --dry-run` (B3 s7).
   - A trial takes about 2–5 minutes. Its real agent's calls run through `check.sh <copy> claude`, outside `b-agent.mjs`, so **their cost is not in B3's cost figures**. The evaluators' C9 runs of similar paths took 1–20 agent calls on Sonnet and Haiku, at an estimated $0.50–3 per trial.
   - It needs a send-back round left. On B3 s7 the two review rounds used both, so the trial's finding never reached the session.
7. **Paths are scored, so paths must exist.** The brief's "at most one smoke run" cost B1 three points per scenario (C2 summed to 1 of 24). Code-generated paths, plus trial paths kept only when they pass, brought C2 to 21–22 of 24. The shared generator still misses many routes (s6: 1 of 24 targets in B2; s8: 0 in B3), so the design session's trial paths carry much of C2.
8. **Machine time is mostly the code check, not the agents.**
   - B3's Check took 22 min on s3 and about 10 min on s7 and s8. It runs the paths up to three times: the trial paths, the generator's run, and the full scripted check.
   - Running the paths once, and the generator with more jobs, would bring B3 near B2's 118 min.
   - Agent time per run is 4–25 min.
9. **Variance is about the size of the differences between iterations.** B2 and B3 differ by −3 to +5 per scenario, in both directions, with a net +1. Most of that is the design session's own run-to-run variation, not the shell. The B3v reruns measure it directly (above).

## Failures, with their causes

- **Cost over-counted on resumed calls (fixed).** `claude -p --resume` reports `total_cost_usd` cumulative over the session, and `b-agent.mjs` first recorded it as the call's cost. The parent session found it. The fix records `sessionCostUsd` (the raw figure) and `costUsd` (the rise since the session's last call). `bin/recost.py` corrected every staged run: B1 $57.77 → $34.12, B2 $48.05 → $34.97. Each run's `metrics.json` keeps the old figure as `costUsdReported`.
- **A container restart killed two runs.** About 18:18 the container was reclaimed while no turn was active, and B2 s8 and B3 s3 died mid-run. Both were rerun from scratch at 19:47. Since then a background keep-alive runs throughout.
- **The driver was edited while two runs used it.** At about 20:50 I changed `bin/run.sh` (the private source copy) while B3 s2 and s7 were executing it. Bash reads a script as it runs, so both drivers jumped back to their build line and lost the staging step. Both engine runs had ended normally (s2 formalized, s7 unverified). I staged them by hand with `run.sh`'s own staging lines, and took the wall time from each run's call log (first call's start to last call's end).
- **The evaluator's key was visible to the design session (fixed).** Until B3 s2, the driver passed the scenario's own `source.md` path, and its folder also holds `expectations.md`. I checked every design transcript: many sessions saw the file in a listing, and each said it would leave it unread. No tool call read it. From B3 s5 on, the driver passes a private copy.
- **A mid-run change in B3 s3.** I added "drop generated paths that fail" after B3 s3's first check had run. Its second check had the change.
- **Shared-generator gaps, all reported to the parent and most fixed during these runs:**
  - approval and choice forms (901d0ccb);
  - cross-field agent checks (901d0ccb);
  - nested state names;
  - decline-or-choice rules, ambiguous generated paths, flag order (b0479f66);
  - start parameters, `_` prompts, generated rows overwritten (57d830c4).

  B2 ran on 901d0ccb and B3 on 57d830c4.
- **Findings the shell never acted on, from the evaluators** (for a B4):
  - Pass `NEEDED` and `unproved` lines to the reviewer.
  - Reserve a send-back round for the trial.
  - Have the reviewer check what each path pins (`status`, `children`), not only that it passes.
  - Ask the owner when a decision changes a route.
  - Run the paths once in Check.
