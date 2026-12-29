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

1. *After the first scored run of the first design (checkout, handlers, first making: 155 of 198 right), before any other design was scored.* Two things in the checkout's cases go beyond what `source.md` settles, and are taken out for all designs. (a) A cancel heard before any "Order" for that basket: the kit says that things are reported "in another order than they happened", so taking the cancel for an order still on its way is a fair reading. (b) The same content of a basket reported again to prolong its three days: a fair reader may take it for a report heard twice; the content now differs. The first result is kept in `results/checkout-handlers-1-before-change-1.json`.
2. Cases whose right end hangs on the second at which a call is tried again are left out (the reference with trouble does not give the same as without): 0 to 2 of 200. So the number of cases can be a little below 200.
3. *After the second run of the same design (195 of 200), still before any other.* `account-closed` is "the last mail", and goods can come back too late after it: whether `return-refused` or `money-back` is then still sent is open. Such mails are not counted, neither when they are there nor when they are missing. The money itself still counts.
4. *At the same time*: a case in which my generator emptied a basket before its goods were held (an order over nothing) is left out.
5. *After change 4, before any other design was scored*: the first design has every checkout case right, so a normal-tier maker may be at the ceiling. **Added: small-tier makers**, two or three makings of each design for each process as far as the money allows, scored on the same cases, reported apart. They tell which form carries a weaker maker. The rule for the result looks at the normal tier first; where that shows no difference, the small tier is named as such.
6. *Before any design of the assembly was made*: its kit says "may be reported twice, or late" and no longer "or in another order than it happened", since its description says nothing of disorder. All checkout designs are made with the first wording.
7. *After the first scored run of the assembly's first design (handlers, first making: 109 of 200), before any other design of the assembly was scored.* The generator sometimes sent the very same ballot or the very same proxy again and wanted a second answer. The description and the kit say that things are reported twice, so silence is right as well. Exact copies (the same ballot within one vote; the same proxy while it is the member's last) are taken out for all designs; the same ballot with another choice stays. The first result is kept in `results/assembly-handlers-1-before-change-7.json`.
8. *After the first run of the assembly's `facts-1` (146 of 200) and `scripts-1` (12 of 200).* Two of the faults rest on sentences that can be read in two ways. (a) The same person casts for the same member again within one vote, with another choice, and is refused both times: my reference tells the hall twice; "nobody gets the same message twice for the same reason" can be read so that once is enough. (b) A motion withdrawn *before* the invitation is then taken over: my reference takes "then any member who supported it may take it over" as said only of the time after the invitation. The cases stay as they are, and `right` stays the strict count. A second number, `rightOrArguable`, also takes a case as right if its only faults are of kind (a), or if it has (b) in it. It is given for all assembly designs, and the comparison is made with both numbers.
9. *After the first three changed designs of the assembly (handlers, C, facts) failed in the same 29 of 149 cases.* `change.md` does not say what becomes of a letter that comes while its motion is withdrawn: my reference takes it (the motion may come back), all three makers refuse it ("not on the agenda"). When all fail alike, the text is open. `right` stays strict; `rightOrArguable` also takes the other reading, as a second run of the reference with that one rule turned.
10. *At $25 spent*: the plan was looked at again. The stitched single machine (C2) is left out. Added, because the normal tier is near the ceiling here too: **the rule change made by the small tier** in good designs made by the normal tier, one of each form and process, twice. It tells which form a weaker maker can change safely.
11. *After the reviews of design C were seen.* The plan gave only C a review by fresh readers, as a part of its procedure, so C's result is form and review together. C is therefore also scored as it was before its review (`made/drafts`), and the two designs of other forms with a grave fault get the same review (`-reviewed`). Also corrected in the scorer: each case now loads the design anew, so that nothing a design keeps in the module's memory reaches the next case. This touched only C's draft for the assembly, the only design with such a memory.
12. *Asked for by the reader of the second report.* Changes 1, 3, 4 and 7 were found in the failures of the handlers only, which can favour that form. So every design is also scored on the cases and the key as first committed (`74bb8988`, `results/first-key/`), and both numbers are given.
13. *Asked for by the same.* The addition to C's checker was written after its eight planted faults were known, so 1 of 8 is the result, and the 4 of 8 is only what gave the idea. The addition, unchanged, is tried on eight new faults, thought of by an AI that saw only the description and the events, and planted by another that was told of no checker (`harness/plant-new.mjs`).
14. *After 13.* Four of the new faults were noticed by no generated case: the generator never makes those situations. Six cases written by hand cover them (`harness/holes.mjs`); all checkout designs are played on them, apart from the 199. For money that comes for a dropped order after the account was closed, a refund and a revived order both count as right.
15. *Asked for by the reader of the first report.* Design B+ got no review, so it is compared with C as C was before its review.
