# Alternative A: results

**A** (the skill plus a deterministic checker): one agent session (**skill**: one session following written instructions) follows `skill/SKILL.md` end to end; code checks (`check.sh`, the **layers**: route and rule checks) are evidence it judges. Compared with **i16/i17** (the shared skill's last iterations, sessions in the cloud, cost unmeasured) and **Formalize v1** (**Formalize**: the formalizer as an HFSM).

Terms: **score** is C1–C8 out of 24 (rubric criteria, `evals/criteria.md`); **C9** is a real-agent run (pass/fail, not in the total); **machine time** is the session's own duration (`machineSec` in `logs/metrics.json`: the sum of its turns' durations, the owner's waits taken out); **cost** is the session's last running `total_cost_usd` plus the owner calls (the expert) plus the real-agent runs inside `check.sh`; **calls** are one session plus its owner calls; **reworks** do not exist in a single session (0 by construction): `check.sh` runs stand in for them. Machine: 4 CPUs, two sessions at a time, `CHECK_JOBS=1`, evaluators running beside them.


## Iterations

| tag | skill | what changed | total (of 192) | cost | machine time (sum) |
| --- | --- | --- | --- | --- | --- |
| A1 | v20 | tables only; static proof (routes, rule cases, data flow, proof per end); one generated smoke path; advisory checks; lints; owner through the expert | **169** | $37.69 | 109 min |
| A2 | v21 | route walk with the data (proof and smoke); the shared per-end path generator plus per-end walk paths; harness and doc fixes from A1's evaluations | **174** | $37.88 | 113 min |
| A3 | v22 | join waits for every child; send-back variable shown; outputs flow up; tier examples; shared generator b0479f66; stable generated params | **175** | $41.61 | 140 min |
| A4 | v23 | the parent's shared checker 57d830c4 and, from s4 on, 18a44e88 (generated rows in `standins.gen.json`, a generated mark, cases seeded by routes, the engine's D5 accepting composites that declare outputs); own `own-*` paths cover their ends; bounded smoke splice and a 240 s limit on the shared generator (both after s3 started) | **177** | $40.86 | 141 min |

Baselines: i16 180, i17 180 (out of 192).

## Per scenario (A1, A2)

| scenario | i16 | i17 | Formalize v1 | A1 | A1 C9 | A1 time | A1 cost | A2 | A2 C9 | A2 time | A2 cost | A2 check runs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| s1 purchase request | 23 | 23 | 22 (7.2 min, $2.35) | 21 | n/a | 3.4 min | $1.71 | 23 | n/a | 4.5 min | $1.74 | 5 |
| s2 incident runbook | 24 | 23 | 15 (30 min, $7.49) | 22 | pass | 5.5 min | $2.66 | 23 | pass | 7.4 min | $2.56 | 10 |
| s3 triage skill | 21 | 22 | – | 20 | pass* | 14.1 min | $5.46 | 23 | pass | 21.8 min | $6.68 | 7 |
| s4 code review skill | 23 | 22 | – | 22 | pass | 9.3 min | $3.29 | 22 | pass | 9.8 min | $3.83 | 7 |
| s5 report generation | 23 | 24 | – | 23 | pass* | 11.0 min | $3.95 | 21 | pass | 8.6 min | $3.45 | 7 |
| s6 to-tickets skill | 22 | 23 | – | 22 | pass* | 9.4 min | $4.56 | 22 | pass | 13.2 min | $5.23 | 15 |
| s7 follow-up skill | 24 | 21 | – | 19 | pass | 43.2 min | $11.03 | 21 | pass | 32.6 min | $9.65 | 11 |
| s8 onboarding | 20 | 22 | – | 20 | pass | 13.3 min | $5.03 | 19 | n/a (no agent) | 14.8 min | $4.74 | 7 |
| **total** | 180 | 180 | | **169** | | 109 min | $37.69 | **174** | | 113 min | $37.88 | |

\* passed only after the evaluator added `"started"` to `trace.mjs`'s live job states (a harness bug the session's own real run hit too; fixed in v21).

Every run: one session, 0 reworks, at most one owner call (1–4 questions to the expert, 10–18 s each), no failed or timed-out run. Real-agent runs inside the sessions cost $0.03–$1.88 of each total. The model was Opus for every session (the driver's `--model opus`); the expert ran on Sonnet.

## Per scenario (A4, the last iteration)

| scenario | A1 | A2 | A3 | A4 | A4 C9 | A4 time | A4 cost | A4 check runs | own paths |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| s1 purchase request | 21 | 23 | 23 | 23 | n/a | 4.8 min | $1.68 | 7 | 0 |
| s2 incident runbook | 22 | 23 | 21 | 22 | pass | 18.1 min | $4.30 | 14 | 4 |
| s3 triage skill | 20 | 23 | 22 | 23 | pass | 25.6 min | $6.62 | 10 | 11 |
| s4 code review skill | 22 | 22 | 22 | 23 | pass | 25.4 min | $5.28 | 16 | 7 |
| s5 report generation | 23 | 21 | 24 | 24 | pass | 10.5 min | $3.73 | 9 | 3 |
| s6 to-tickets skill | 22 | 22 | 21 | 21 | pass | 13.5 min | $4.71 | 8 | 3 |
| s7 follow-up skill | 19 | 21 | 22 | 21 | fail† | 30.6 min | $9.67 | 12 | 4 |
| s8 onboarding | 20 | 19 | 20 | 20 | pass | 12.5 min | $4.87 | 9 | 8 |
| **total** | 169 | 174 | 175 | **177** | 6/7 | 141 min | $40.86 | | |

† the engine's claude adapter kept a small-tier agent's second, empty `submit_outputs` over its valid first one (`src/node/cli-agent/adapter.ts`), so a bookkeeping state failed; the session's own real run had passed.

The best per scenario over A1–A4: s1 23, s2 23, s3 23, s4 23, s5 24, s6 22, s7 22, s8 20, which is **180**, the same as i16 and i17. A4's C4 losses fell to 3 (A3: 6) with the engine's relaxed D5; its C8 losses stayed at 4 (generator stalls: s2, s3, s4 sessions spent 10–34 minutes in checks that hung or waited out path limits). I stopped after A4: +2 over A3 is within the noise.

## Per scenario (A3)

| scenario | A1 | A2 | A3 | A3 C9 | A3 time | A3 cost | A3 check runs | paths written by the session |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| s1 purchase request | 21 | 23 | 23 | n/a | 4.5 min | $1.57 | 5 | 0 |
| s2 incident runbook | 22 | 23 | 21 | pass | 8.9 min | $2.97 | 8 | 1 |
| s3 triage skill | 20 | 23 | 22 | pass | 18.4 min | $7.42 | 10 | 7 |
| s4 code review skill | 22 | 22 | 22 | pass | 18.4 min | $4.23 | 11 | 2 |
| s5 report generation | 23 | 21 | 24 | pass | 9.7 min | $3.62 | 10 | 3 |
| s6 to-tickets skill | 22 | 22 | 21 | pass | 14.8 min | $5.47 | 14 | 2 |
| s7 follow-up skill | 19 | 21 | 22 | pass | 46.8 min | $10.38 | 14 | 4 |
| s8 onboarding | 20 | 19 | 20 | pass | 18.8 min | $5.95 | 14 | 5 |
| **total** | 169 | 174 | **175** | 7/7 | 140 min | $41.61 | | |

The best per scenario over the three iterations: s1 23, s2 23, s3 23, s4 22, s5 24, s6 22, s7 22, s8 20, which is 179 (i17: 180). Per iteration the scores moved by up to 3 points per scenario in both directions, so A2 and A3 are the same within the noise; I stopped after A3 because the total no longer improved (+1).

### Where the points went

| criterion | A1 lost | A2 lost | A3 lost | A4 lost | why |
| --- | --- | --- | --- | --- | --- |
| C2 every path runs | 14 | 4 | 4 | 5 | A1 ran one generated smoke path per scenario: the layers proved the other ends, which the rubric does not count. A2's generated paths (shared generator plus walk paths) and the session's own paths ran most ends; the generators stall at agent checks, fan-out joins and timers. |
| C4 right primitives | 4 | 5 | 6 | 3 | flat roots of 9–22 states (the validator's D5 refuses most groupings), the root's `outputs` missing what the outcome names, a few tiers off. |
| C3 fidelity | 3 | 2 | 1 | 2 | an invented re-ask (s1), an invented `incomplete` end (s5, s8), skipped verification (s3). |
| C5 goals and events | 1 | 3 | 2 | 1 | a composite's or state's description not an imperative; an outcome naming a route. |
| C6, C7 | 0 | 3 | 0 | 0 | A2 s5: a join that cancels siblings on the first failure (the rule came from v21's `children.md`); A2 s8: answers to parallel forms race. |
| C8 effort | 1 | 1 | 4 | 4 | A3: dead ends caused by `check.sh` rewriting or deleting paths the session took over (s4, s6, s7, s8). |

## Variance (s1, s3, s5 run again with v22, tag A3b)

| scenario | A3 | A3b | A3 time / cost | A3b time / cost |
| --- | --- | --- | --- | --- |
| s1 purchase request | 23 | 23 | 4.5 min / $1.57 | 3.2 min / $1.20 |
| s3 triage skill | 22 (C9 pass) | 21 (C9 pass) | 18.4 min / $7.42 | 21.9 min / $7.45 |
| s5 report generation | 24 (C9 pass) | 23 (C9 pass) | 9.7 min / $3.62 | 11.0 min / $4.17 |

Across all runs of a scenario (A1–A3b) scores spread by up to 3 points (s3: 20–23, s5: 21–24), times by up to 1.5× and costs by up to 1.4× (s3 $5.46–$7.45). A difference under 3 points per scenario, or under about 6 points in a total of 192, is noise.

## Size

| | v20 (A1) | v22 (A3) |
| --- | --- | --- |
| prompt words (SKILL.md + reference) | 8,617 | 9,573 |
| words read for a simple source (SKILL.md, chart, tables, testing) | 4,574 | 5,214 |
| own script lines (`scripts/*.mjs`, `check.sh`, `standins.ts`, `ask-owner.sh`) | 2,560 (includes `scripts/test`) | 2,715 (of which `static.mjs` 418) |
| shared scripts (`scripts/shared/`, the parent's `check.sh --static --paths`) | – | 4,267 |
| driver (`run.sh`, `expert.sh`, `metrics.mjs`, prompts) | 581 lines | 581 lines |
| states | none: one session | none: one session |

## Lessons

1. **One session keeps its record: no run failed.** 35 of 35 sessions (four iterations of eight, three reruns) ended with a library that validates strictly and builds, at $1.20–$11.03 each; every real-agent run passed once the harness bug was fixed, except A4 s7, lost to an engine adapter bug. Cost and time follow the source's size, not rework: s7 (two lanes, a gate, releases) is the outlier at 33–47 min.
2. **Static proof is cheap and catches real faults, but the rubric scores runs.** `check.sh --static` takes seconds; walking each route with the rule cases (A2) caught impossible sequences that a walk over events alone "proved" (A1 s2, s3). But an end proved and not run costs C2 points, so A2 added code-generated paths per end, and C2's loss fell from 14 points to 4.
3. **Generated paths stall where the data is hardest.** The generators get past forms and decisions, not past an agent check that compares several fields, a fan-out join, or a timer; sessions on s3, s5, s7 and s8 wrote 3–10 paths by hand, against the skill's rule, and scored well doing it. A skill rule the tool cannot carry is ignored when it blocks the work, which is the judgment the brief wanted.
4. **A checker that is wrong is costly even when it only advises.** False `FLOW UNSET` lines (guarded reads), generated cases with impossible values (lists of `"x"`, absent required outputs), and a proof that ignored earlier `set`s each sent sessions to contest findings in RESULT.md (up to 20 lines on s7). Each fix removed one class; the remaining noise is the next target.
5. **My own reference rules caused two losses.** v21's join failure rule cancelled siblings (s5, −2), and `shapes.md`'s withdraw form on every waiting leaf keeps a form pending, which turns off the engine's re-ask (s8). Rules for the engine's semantics need an example that `check.sh` runs.
6. **Measure from the stream, carefully.** `claude -p` emits one result per turn (a background task's wake-up starts another) with a running `total_cost_usd`: summing them overstated cost by up to 4×. A leftover `tail -f` kept one session open 5 min after its answer.
7. **Owner questions are rare.** Sessions asked at most once (1–4 questions in that one call, none in about a third of the runs), mostly about ends the source leaves open; every other choice was an assumption recorded in RESULT.md.
8. **The generators now cost more effort than they save on hard sources.** In A3 the shared generator deleted or rewrote paths the sessions took over (A3b s3: 10 hand paths deleted; s4, s6, s8: dead ends), wrote path-keyed placeholder rows into `standins.json` (up to 1,454 lines), and walked stand-in rows without the variables earlier steps set, so "every end proved" was unreachable on s3 (5–6 of 12). C8 lost 4 points to it. The next version should only ever touch files marked `"generated": true`, keep generated rows apart, walk with the route's variables, and accept a passing path as proof of an end.
9. **What the scores do not reach.** Hierarchy (C4) is the steadiest loss: roots stay flat because the validator's D5 refuses most phase groupings, and the skill gives no worked example of one that passes. Timers are never run: their windows are literals and the generator makes no path through one. Both need a tool change, not more prose.
10. **A4: the parent's generator fixes helped hierarchy, not effort.** With D5 relaxed, C4 losses halved and s3, s4 reached C4 = 3; with generated rows kept apart, no session lost a file. But the generators now run long: on charts with many routes or a fan-out the shared generator ran 4–7 minutes per full check, and generated paths missing a required parameter each waited the 300 s path limit, so sessions spent 10–34 minutes waiting. A check that only advises must also be fast, or it costs more than it finds.
11. **Don't change scripts under a running session.** My mid-run fix to `check.sh` (A4 s1) broke one of the session's checks; the later swap of the shared folder was done by renaming a new copy into place, which a running bash does not notice.

## Failures and their causes

- **An empty second `submit_outputs` kept over a valid first** (A4 s7, C9): the engine's claude adapter keeps the last call; reported to the parent as an engine fix.
- **A session held open by its own leftover check** (A4 s2): a background `check.sh` on generated paths that each waited the 300 s limit; I stopped it after the session's answer, the session then ran one more check. A1 s8's `tail -f` was the same failure.
- **Generators that stall** (A4 s2, s3, s4, s7): the shared generator ran 4–7 min per full check (240 s cap from A4 s1 on), my smoke splice never finished on a 133-route chart (bounded during A4), and generated paths missing a required start parameter each waited the path limit.
- **Real-agent runs killed while working** (A1 s3, s5, s6, s7): `trace.mjs` did not count a `started` job as live. Fixed in v21 (and in the shared skill by the parent).
- **Generated paths that destroy the session's own** (A3 s4, s6, s8, A3b s3): `scripts/shared/smoke.mjs` deletes every `paths/gen-*.json`, `static.mjs` rewrites every `walk-*.json`, both ignoring a take-over. Not fixed (found after A3 started).
- **The smoke path did not reproduce** (A2 s4): a run of named paths regenerated it, with a parameter pointing into another path's run home. Fixed in v22.
- **Generated paths failing in the session's own folder** (A2 s2, s4, s8): the walk guessed an agent's value its stand-in decides from inputs; v21 told sessions to take such paths over or delete them.
- **Contamination check** (all transcripts, `logs/session.jsonl`, scanned for tool calls): no session opened `evals/scenarios/<sc>/expectations.md` or read another run's files. Two Greps over all of `docs/*.md` returned matching lines from earlier runs: A1 s1 (lines of `iterations.md` and of fz2–fz4's s1 folders, about `roles`; before the prompt restricted searches) and A2 s6 (lines of `iterations.md` and A1 runs' files, about `roles`/`creates`, despite the restriction; its log: "`expectations.md`: name seen, not opened"). A few `ls -R` calls listed other runs' file names, no contents. The sessions run inside the repository checkout, so the restriction is the prompt's only guard; a cleaner driver would copy `source.md` into a run folder outside the checkout and deny reads of `evals/`.
- **Hang after the answer** (A1 s8): a background `tail -f`. The session prompt now asks to stop background commands; metrics use the session's own duration.
