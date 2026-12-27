# P2: path coverage, measured on the eight D4 models

The D compiler (`alternatives/D-compiler/compiler/`) regenerated each final D4 model with its default options (both
route searches, strict and soft pins, as `compile.ts` runs them), and `check.sh` ran every path with the stand-ins.
`base` is the compiler as D4 had it (plus one compatibility line: the skill's stand-in player now also imports
`scripted/standins.gen.json`, so the compiler writes an empty one; without it every run with an agent failed
validation). `new` adds P2's generator. `run.sh` and `stats.sh` here reproduce both. No agent call.

## What was added

- **arms of a rule** (`routes.ts` `armsOf`, `armWitness`, `ternary`): each part of a `||` in a decision branch, a
  form answer's `when` or an agent outcome's `check`, and each side of a ternary in a `set`, with values that make
  that arm hold and the others fail. The route carries them as a patch; `artifacts.ts` applies it to the decision's
  witness, the form's answer or the stand-in's outputs (an enum takes another of its own values).
- **loops twice**: each bounded loop (bound ≥ 2) taken twice, then left before the bound; in a child too, and each
  edge back to an earlier step of a child taken twice.
- **children's own routes**: a decision of the child that reads its own cells (a position, a counter) is no longer
  held to the item's parameters (it decides per visit); when no item goes the child's way, the first item of the
  list a stand-in returned is rewritten from the child decisions' examples.
- **runtime ids**: a form field compared, anywhere in the process, with a property of a list cell's items is
  answered from the simulated list.
- **end outputs**: a write's file checks also hold the template's literal lines, and a file built from children's
  shared results keeps its headings and literal lines as checks when the replay cannot evaluate it.

## Paths

| | s1 | s2 | s3 | s4 | s5 | s6 | s7 | s8 |
|---|---|---|---|---|---|---|---|---|
| kept paths, base | 8 | 16 | 36 | 17 | 12 | 13 | 13 | 21 |
| kept paths, new | 8 | 17 | 44 | 17 | 13 | 15 | 13 | 46 |
| new kept paths | 0 | 1 loop twice | 8 arms | 0 | 1 child loop twice | 2 arms | 0 | 25 arms, 1 loop twice |
| new paths generated but failing (dropped) | 0 | 0 | 0 | 0 | 0 | 0 | **17** child routes | 0 |
| routes the replay drops as not realizable, base → new | 0 → 0 | 3 → 3 | 35 → 39 | 0 → 0 | 2 → 2 | 0 → 0 | 11 → 30 | 0 → 5 |
| `||` arms witnessed / found | – | – | 2/3 | – | – | 2/2 | 0/2 | 5/5 |
| ternaries witnessed / found | – | – | 7/7 | – | – | – | 0/6 | 12/13 |

Every kept path passes on `new` as on `base` (s8's two AMBIGUOUS pairs are D4's).

## The C2 losses the D4 evaluations name, against the new paths

| scenario | C2 losses named | covered by a new path |
|---|---|---|
| s1 | no re-ask path; no edit moving the amount across the threshold | 0 of 2 |
| s2 | no 15-minute deadline path; no SEV1 → commander → postmortem → resolved; a rediagnosis passing on stale evidence | 0 of 3 (`rediagnoses-twice` goes round twice, but the stand-in writes a new diagnosis each time, so it cannot show the stale one) |
| s3 | 35 routes dropped as not realizable (Pick:picked, ResolveConflict:resolved, …); the deliverables (comment.md, list.md) unchecked | 0 of 2 (the arms add 8 paths; the 35 stay dropped: `Transition sends unchecked, not usual`, a pin conflict, not a missing arm) |
| s4 | report.md checked for headings only; reviews-axis-unreported dropped; no empty-diff path | 0 of 3 (report.md is built from shared results: its template has no literal line beyond the headings) |
| s5 | the `incomplete` path dropped; shared data and re-spawn counts unchecked | 0 of 2 (still dropped: the child's agents play their default rows) |
| s6 | no draft with a blocking cycle; ticket files unchecked | 0 of 2 (Draft's check is one `&&`, no arm; the cycle needs a stand-in made to break the check) |
| s7 | two lanes at once, two issues in sequence, a critical finding re-verified, the three-pass limit, a brand-new package | 0 of 5 kept (17 Lane routes, among them the three-pass limit and the issue sequence, are now generated where D4 refused them; all 17 fail and are dropped) |
| s8 | withdrawal during the parallel work (the model cannot express it); no deadline expires; children count unchecked, repeated paths | 0 of 3 |
| **all** | **22** | **0** |

## The new paths that fail

- **s7, 17 Lane routes** (`lane-review-passes`, `lane-version-passes`, `lane-resolved-*`, …): expected `resolved`,
  got `waitingOnHuman`. **Generator fault.** The child's route is right (the evaluator's hand-made stand-in paths
  pass on this chart), but its stand-in rows come from the hops' first outcomes and the decisions' examples are
  applied only to cells a stand-in writes directly. Cells set by an outcome's `set` keep their sampled values, so
  `LaneEnd` reads a non-empty `waiting`. The replay (`simulate.ts`) never runs the children, so nothing catches this
  before `check.sh`.
- **During development, 2 more** (s6 `setup-setup-missing-arm-2`, s8 `…-laptop-then`): a `!=` witness invented a
  value outside an enum (`"none-other"`, `"Mac-other"`). **Generator fault**, fixed (an enum takes another of its
  own values); both now pass.
- **No new path exposed a chart fault.**

## Verdict

The hypothesis fails: 0 of 22 named C2 losses are covered (the bar was two thirds), although every new path that
was kept passes. The four extensions the redesign lists are cheap and sound, but they are not where the losses are.
The losses come from:

1. **the replay not following children** (s4, s5, s7: 3 of 8 scenarios, 8 of the 22 losses). Children's routes
   need the same replay as the root: their tables, their stand-in rows and their shared files, simulated before
   `check.sh`;
2. **timers no path waits for** (s2, s8): a deadline path needs a copy whose `after` is cut, as the evaluators
   did by hand;
3. **routes dropped on pins** (s2, s3): the decider compares a pinned value with a branch's example instead of
   evaluating the branch;
4. **checks on content, not headings** (s3, s4, s5, s6): agents' files and shared results need a check of what
   the outcome claims (a stand-in that breaks the check, a line the end must contain).

Arms and loops-twice stay, as cheap additions (37 paths, no failure); they need a cap per step, since s8's request
form alone gave 24 of them.
