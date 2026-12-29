# Measures, cases, keys, and the rule for the result

**Written and committed before the first scored run.** What is changed later stands under "Changes" at the end.

Words: **HFSM**, hierarchical finite state machine. **Tier**: how strong a model is: small, normal or big. **Reference**: the author's own program for a process. It is the key, and no maker sees it. **Maker, reader, marker**: an AI that writes a design, that answers questions on one, that compares answers with the key.

## What is compared

Four designs, each made by a normal-tier maker from the same `source.md`, events, operations and examples, with the same tool to try them (`try.mjs`: the simulated world, without the key).

| | form | kit |
| --- | --- | --- |
| **A** handlers | event handlers, tables, timers | `kit/handlers.md` |
| **B** scripts | durable scripts, a router, tables | `kit/scripts.md` |
| **C** stage | each storyline its own small state machine, scenes where they meet | `kit/stage.md` |
| **D** facts | an append-only list of dated facts, and rules | `kit/facts.md` |

A, B and D are one conversation: "write it, try it, mend it". C follows the procedure of the ticket: roles, storylines, scenes, contracts (`play.json`, checked by `check.mjs`); then the insides (`scenes.mjs`); then three readers in a fresh context who follow one kind of thread each; then one round of mending. Open questions to the owner are written down with a default and the default is taken: no design gets an answer from an owner.

**B+** is the control for the procedure: the maker of B also gets the roles, storylines and scenes of C as text, without states, moves, conditions and clocks. The same is done for one other design if it beats B.

**The care for calls is the same for all.** A call has a key and may be repeated; the host repeats what failed. An earlier comparison showed that this care makes a design reliable and has nothing to do with its form. Here it is taken out, so that what is left is the interweaving.

**C on the engine.** The four run on small runtimes of this folder (`harness/`). C's runtime is new: the engine has no scenes that move several machines at once. Whether the engine can carry C's storylines is tried apart, with the same cases (`harness/on-engine.mjs`), and counted under "engine".

## 1. Right behaviour

- **Cases** are generated from a seed (`processes/*/cases.mjs`): several people, baskets, motions and proxies at the same time, each with a course of its own, mixed in time. Notices come twice, late, or in the wrong order. Half of the cases also have one to four troubles: a system is busy, an answer is lost, the machine stops in the middle.
- **Scored seeds: 1001 to 1200 for each process** (200 cases). The makers never see them, nor the generator. Seeds 1 to 600 were used to test the reference and the harness.
- **A case is right** when everything the reference did is done, nothing else is, each within an hour, and no invariant is broken. **Grave**: money, orders, parcels, votes, rights. The rest are courtesies (a reminder too much).
- Reported: right cases in %, cases with a grave fault, broken invariants, and the **distinct** faults behind them, since one mistake can spoil many cases.
- **The key can be wrong.** After the first scored run each kind of fault that two or more designs share is held against `source.md`. Where the text allows both, both are accepted, for all designs, and the change is listed below.
- Nothing is mended after its first scored run.

## 2. Can the global logic be seen?

- A fresh **reader** gets one design (all its files, without the kit's text, with ten lines on how the form works) and lists all decision points, loops and waits. A small-tier and a normal-tier reader for each design, since a normal-tier reader may be at the ceiling. For C also with `play.json` alone.
- Then **four stuck cases** for each process: the design's own dump of what it keeps at a moment, and three questions: where does it stand, what does it wait for, what happens next if nothing or if a named event comes.
- A blind **marker** (big tier) compares with `key.md` item by item: found, partly, not. It gets the reader's answer with the names of the form taken out as far as the text allows.
- The size of the material is reported beside each number.

## 3. A rule change that crosses storylines

`change.md` of each process, given to a fresh normal-tier maker with one finished design, its kit and `try.mjs`. For C also `check.mjs`. Scored on **seeds 2001 to 2150** with the reference under the new rule, and the same seeds of the design before the change under the old rule, to tell old faults from new. Reported: right cases, new kinds of faults, cost, lines touched, files touched.

## 4. What can be found without running

- **Real faults**: for each distinct fault of measure 1 in C: did `check.mjs` say something about it?
- **Planted faults**: eight of the same meaning in each design of one process (a case forgotten, a wrong limit, a wrong order, a missing clock). Which are found by what each form offers beforehand: `check.mjs` for C; for A, B and D a syntax check and the type checker over the plain JavaScript.
- Named and not measured: tests somebody writes, and a model made by hand for a model checker.

## 5. Cost and size

Dollars, minutes, turns and lines for each making, from the command line's own report (`cost.jsonl`).

## How often

Each design twice for each process, B+ once or twice for one process. If the money gets short: first second makings go, then planted faults, then the assembly's readers. The limit is $50; at $25 the plan is looked at again.

## The rule for the result

Two makings and 200 cases that share faults are few. So:

- **Formalism: yes** if C is best or within 5 points of the best in measure 1 on both processes, **and** better by a clear margin (at least 10 points in both makings or both reader tiers) in at least two of: seeing (2), change (3), finding beforehand (4).
- **Formalism: no** if another design is at least as good in 1, 2 and 3 at half the cost of C or less.
- **Mixed** otherwise, saying for what it helps.
- **The procedure, not the machine**: if B+ (or the best other design with the analysis) reaches C within 5 points in measure 1, and is better than B.
- **Engine: yes** if the engine runs C's storylines with the same results as the small runtime and what had to be built beside it is small against what the engine gives (its waiting, clocks, history, restart). **No** if the part beside it does the work and the engine is a place to keep a state in.

## Changes
