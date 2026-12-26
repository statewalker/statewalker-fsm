# Grouping states at every level: an experiment

Formalize's Chart rule has said "group states into composites only for a real phase, never a group for its own sake", so its libraries come out mostly flat. The hypothesis tested here goes the other way. Grouping states into parents at every level, wherever they belong together, would make each zoom level a simpler process, and each group a candidate for an independent sub-process. That in turn would make the library easier to understand and to refactor.

This page tests the hypothesis on three flat libraries:
- `fz6/s1-purchase-request` (6 leaves);
- `fz6/s5-report-generation` (11 leaves in 2 processes);
- `fz5/s3-triage-skill` (39 leaves, 2 processes).

Everything ran in a scratch folder; the scripts, prompts, answer keys and raw results are not kept in the repository.

## Method

1. **Restructure.** A `claude -p` Sonnet call got each flat library, its source and the grouping rule:
   - at most about 5–7 children per level, one purpose per group;
   - each composite with a description, an outcome, `inputs`, `outputs` and a few exit events;
   - tables, prompts and behaviour unchanged;
   - the groups that could stand alone marked, and at least one of them made a child process.

   The agent could only edit, validate and run `check.sh`. Its traces were then compared with the flat ones path by path: the end, the multiset of leaf steps, the root order, the variables and the files.
2. **Measure** the structure of both forms with a script.
3. **Understanding.** Fresh Sonnet agents each read one form, read-only, and answered 8–10 questions with definite answers from the source. A harder set of 6 cross-group questions was added for s3. Opus scored the answers against keys written beforehand, with the conditions given anonymous labels. Each condition ran twice.
4. **Refactoring.** Fresh Sonnet agents each got one form and one change request, two requests per library, each condition twice (24 runs). Each agent had to:
   - make the change;
   - keep every old path passing;
   - add and pass a path for the change;
   - update `MAPPING.md`.

   Scoring:
   - success means it validates, every old path passes on my rerun, and the new paths pass;
   - attempts are the `validate` and `check` calls;
   - an Opus judge read the diff against the request and listed misses, seams and side effects.

## 1. Producing the deep form

| library | wall | cost | attempts | paths | tree (composites, depth) | child made |
|---|---|---|---|---|---|---|
| s1 | 151 s | $0.64 | 1 call, 4 checks | 6/6 | 5, 3 | `FinanceSignOff` (2 states) |
| s5 | 241 s | $0.99 | 1 call, 4 checks | 10/10 | 7, 3 | `OutlineAgreement` (4 states, 4 glue states) |
| s3 | 556 s | $2.09 | 1 call, 3 checks | 83/83 | 15, 4 | `ShowItems` (3 states, 1 glue state) |

Sonnet did it in one call each, and Opus was never needed. Behaviour is unchanged:
- every path has the same end and the same leaf steps in both forms;
- s1 6/6, s5 5/10 and s3 78/83 paths are identical in everything;
- the other paths differ only in the variables of the states moved into the child, which now live in the child instance.

Measured against the source, the grouping is sensible:
- s1's `Approval` is source steps 2–4;
- s5's `AgreeOutline` is stage 2, and `ProduceReport` holds Sections, Assemble and Final approval, the loop the source draws;
- s3's groups are the skill's sections: Invocation, Show, Triage steps 1–2, 3–4 and 5, and Quick override.

The agent also judged independence soberly. It marked only one in three to one in four of the groups as able to stand alone, each time with a reason (shared variables rewritten later, a loop that re-enters the group).

## 2. Structure, flat against deep

Business transitions exclude engine events such as `failed`, `timedOut`, `checkFailed`, `revise`, `reask`, `childFailed` and `cancel`. A level's variables are what a reader of one composite must hold: its leaves' variables, parameters and files, plus each child composite's declared interface.

| measure | s1 flat | s1 deep | s5 flat | s5 deep | s3 flat | s3 deep |
|---|---|---|---|---|---|---|
| processes | 1 | 2 | 2 | 3 | 2 | 3 |
| composites | 1 | 5 | 2 | 7 | 8 | 15 |
| leaves | 6 | 8 | 11 | 15 | 39 | 41 |
| depth | 1 | 3 | 1 | 3 | 2 | 4 |
| children per composite, max / mean | 6 / 6 | 3 / 2.2 | 8 / 5.5 | 4 / 2.7 | 12 / 5.6 | 6 / 3.5 |
| business transitions per composite, max / mean | 14 / 14 | 8 / 5.8 | 14 / 10 | 7 / 5.3 | 27 / 14.6 | 27 / 9.5 |
| all transitions in the library | 14 | 29 | 37 | 72 | 219 | 265 |
| variables a level must know, max / mean | 8 / 8 | 8 / 6.2 | 10 / 10 | 10 / 5.7 | 71 / 27.5 | 44 / 19.9 |
| cross-group transitions | 0 | 4 | 0 | 6 | 12 | 17 |
| composites with a declared contract | 1 of 1 | 5 of 5 | 0 of 2 | 6 of 7 | 0 of 8 | 15 of 15 |
| inputs / outputs per inner composite, mean (max) | — | 4 (5) / 4 (6) | — | 3 (6) / 1.2 (2) | — | 11.8 (24) / 5.8 (11) |
| exit events per inner composite, mean (max) | — | 2.7 (3) | — | 1.8 (2) | 4.3 (7) | 3.4 (7) |

Paths were counted by the HIERARCHY.md method: distinct observed routes against distinct per-composite segments.

| library | full routes | top-level routes, flat → deep | segments, flat → deep (steps) |
|---|---|---|---|
| s1 | 6 | 6 → 6 | 6 → 20 (30 → 70) |
| s5 | 10 | 9 → 7 | 12 → 28 (93 → 150) |
| s3 | 81 | 73 → 71 | 158 → 210 (1315 → 1493) |

## 3. Understanding

Scores are for the two runs of each condition; the wall times and costs are their means.

| question set | flat score | deep score | flat wall | deep wall | flat cost | deep cost |
|---|---|---|---|---|---|---|
| s1 (8) | 8, 8 | 8, 8 | 11 s | 15 s | $0.086 | $0.103 |
| s5 (8) | 8, 8 | 8, 8 | 18 s | 25 s | $0.126 | $0.167 |
| s3 (10) | 9.5, 9.5 | 9.5, 9.5 | 32 s | 47 s | $0.47 | $0.40 |
| s3, harder cross-group (6) | 6, 6 | 6, 6 | 24 s | 28 s | $0.38 | $0.40 |

Both forms hit the ceiling. The four half-point misses on s3 were two misreadings, each made once in each condition, and none was caused by structure. Reading the deep form took 20–70% longer and up to a third more cost, because the reader opens more of the nesting and more declared contracts.

## 4. Refactoring

| library | change | form | success | checks | wall s | cost $ | diff lines +/− | states new / changed | judge: implemented, seams |
|---|---|---|---|---|---|---|---|---|---|
| s1 | legal review above 10000 | flat | 2/2 | 2, 1 | 55, 69 | 0.28, 0.27 | +149/−8, +163/−8 | 2 / 2 | full, full; 0, 0 |
| s1 | legal review above 10000 | deep | 2/2 | 2, 2 | 67, 132 | 0.33, 0.33 | +274/−12, +186/−11 | 3 / 3 | full, full; 0, 0 |
| s1 | withdraw at any point | flat | 2/2 | 3, 2 | 152, 197 | 0.69, 0.59 | +191/−23, +136/−15 | 0 / 5 | full, full; 1, 0 |
| s1 | withdraw at any point | deep | 2/2 | 4, 3 | 171, 200 | 0.69, 0.83 | +189/−33, +196/−30 | 0 / 8 | full, full; 3, 3 |
| s5 | split a section in two | flat | 2/2 | 2, 2 | 158, 188 | 0.63, 0.64 | +626/−12, +346/−9 | 3 / 3 | full, full; 0, 1 |
| s5 | split a section in two | deep | 2/2 | 2, 3 | 184, 193 | 0.72, 0.65 | +267/−19, +360/−8 | 3–4 / 3–5 | full, full; 1, 1 |
| s5 | assembly into its own process | flat | 2/2 | 2, 4 | 161, 251 | 0.75, 0.81 | +494/−156, +506/−164 | 3 / 4 | full, partial; 1, 2 |
| s5 | assembly into its own process | deep | 2/2 | 3, 2 | 202, 213 | 0.83, 0.84 | +652/−460, +445/−310 | 4–5 / 4–5 | full, full; 1, 1 |
| s3 | wontfix into its own process | flat | 2/2 | 5, 3 | 905, 566 | 2.18, 1.89 | +1004/−1589, +1131/−1566 | 3 / 1–8 | full, full; 1, 2 |
| s3 | wontfix into its own process | deep | 2/2 | 5, 3 | 863*, 761 | 2.34, 1.85 | +1029/−1490, +1068/−1518 | 3 / 1 | full, full; 1, 2 |
| s3 | maintainer confirms the outcome | flat | 2/2 | 3, 5 | 865, 937 | 1.52, 1.00 | +503/−8, +335/−6 | 1–2 / 1 | full, full; 0, 0 |
| s3 | maintainer confirms the outcome | deep | 2/2 | 3, 3 | 1467, 848 | 1.24, 1.11 | +276/−11, +490/−14 | 2 / 2 | full, full; 0, 1 |

\* That run was killed by a session shutdown after it had finished; its library validates and all its paths pass.

| total | runs | success | mean checks | mean wall | total cost | mean output tokens |
|---|---|---|---|---|---|---|
| flat | 12 | 12 | 2.8 | 375 s | $11.25 | 29.5k |
| deep | 12 | 12 | 3.0 | 442 s | $11.76 | 32.1k |

Every run succeeded in both forms. The differences are small and mostly against the deep form:
- **Effort:** about the same: the deep form cost 5% more and took 18% longer on average, with 3.0 checks against 2.8. One deep s3 run, at 1467 s, accounts for most of the time gap.
- **Spread of a cross-cutting change:** the deep form spreads it wider. "Withdraw at any point" touched 8 states in deep against 5 in flat, because each enclosing composite needed a new exit (`withdrawn`) routed up through two or three levels. The judge found three doubtful seams in both deep runs:
  - a spawned child left running after a withdrawal;
  - no withdraw form on the converted child's parent;
  - the order of the `withdrawn` and `ordered` rules.
- **Extraction:** the deep form gave no head start. "Move X into its own process" cost the same in both forms, and the deep diffs were no smaller (s5: +652/−460 against +494/−156). A composite is not a process boundary: extracting it still means:
  - turning outputs into parameters and shared files;
  - adding a spawning state and a taking state;
  - rewriting the child-instance checks of 18 paths (s3).
- **Most common mistake, in both forms:** a spawning parent with a `failed` transition but no event rule for a child that ended `failed`. The judge flagged it in 5 of the 8 extraction runs. A failed child does fail its parent (`reference/children.md`), so this is a doubtful seam rather than a broken one, but no path tests it.

## Verdicts

| claim | verdict | evidence |
|---|---|---|
| Each zoom level is a simpler process | **Partly true** | Children per composite fall by half (12 → 6 max on s3), business transitions per composite by a third, and the variables a level holds by a third to a half. The library as a whole grows: 1.2–2× the transitions, 4–17 cross-group transitions, more segments. A root that dispatches (s3's `Triage`, 27 business transitions) stays as busy as before. |
| Easier to understand | **Not shown** | Both forms scored at the ceiling (8/8, 8/8, 9.5/10, 6/6). The deep form took 20–70% longer to read. |
| Easier to refactor | **Refuted for these changes** | 100% success in both forms, at equal cost and attempts. Cross-cutting changes touch more states in the deep form and leave more doubtful seams. Local changes (a new step after finance, a split section) are no easier. |
| Groups are potential independent sub-processes | **True for a few groups, false as a rule** | Each library had one group that converted cleanly with identical behaviour. The agent itself rated only a quarter to a third of the groups independent. s3's inner composites have wide contracts (11.8 inputs on average, up to 24), so they are views of one shared record, not separable processes. Conversion is not cheaper from the deep form. |
| Fewer paths | **False** | Top-level routes 6 → 6, 9 → 7 and 73 → 71; segments rise. This confirms HIERARCHY.md. |

Producing the deep form is cheap and reliable: one Sonnet call, $0.64–2.09, 2.5–9 minutes, an extra 15–50% over Formalize's own run time. It also works as a mechanical post-pass, since behaviour is preserved and checked by the existing paths.

## Recommendation for Formalize's Chart rule

Do not group "at every level". Replace "never a group for its own sake" with this rule:

> **Group when the group has a contract.** Make a composite when its states:
> - (a) form a phase or loop the source names (a numbered step, a section, a "repeat until");
> - (b) share an exit that the parent routes once (a cancel or a failure for the whole group);
> - or (c) read fewer than about 6 outside variables and hand up fewer than about 4.
>
> Give each composite a description, an outcome, inputs and outputs, and at most 3 business exits. Keep a level below about 7 children; above that, split by (a) first.
>
> **Do not group:**
> - a single state;
> - states whose only link is that they come one after another;
> - states reading most of the run's record (s3's outcome and shaping groups): there the nesting adds transitions and contracts without reducing what a reader must hold;
> - into a depth beyond 3.
>
> **Make a child process** only for a group with a small contract (a few parameters, one or two result values, no back-and-forth with later states) or a source-named "for each" or hand-off. Mark the others as composites only.
>
> **Cross-cutting exits** ("withdraw at any time", "cancel") belong on the outermost composite that covers them, as one exit, not on every nested group.

Open points:
- **Engine bug.** A rule `"finance/decision.txt" in shared` passes `validate` but fails at run time with `not a data key: shared:`, which ends the run `failed`. Reproduced on the s1 deep copy.
- **Missing path.** `check.sh` has no path for a child ending `failed` under a parent that routes it; adding one to the child-process conventions would catch the most common seam seen here.
