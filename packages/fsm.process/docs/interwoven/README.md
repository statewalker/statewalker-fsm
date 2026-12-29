# Are state machines a good glue for interwoven processes?

**Read first:** the scores of design C, the state machines, come from a small runtime in this folder, not from our engine. The engine was tried apart, and has its own part below.

An experiment with two processes in which several lives run through each other: a web shop's checkout (registration, basket, payment, parcel, mails) and a general assembly (members, motions, proxies, votes, minutes). December 2026.

An **HFSM** is a hierarchical finite state machine: named states, some inside others, and named moves between them.

## The answer

**As a formalism: mixed. It is a good picture, not a better way to get the program right.** Splitting the process into storylines (one small machine for each thing with a life of its own) and scenes (the only places where they meet) gave the most readable design. Fresh readers found 97 to 100% of the decision points in it, against 87 to 98% in the others. But plain event handlers, durable scripts, and facts with rules reached the same right behaviour, for a fifth to a third of the money. A new rule was built in right in every form, and cost most in this one. What was hoped for most, that the machine shows forgotten cases before anything runs, came true for 3 of 16 planted faults.

**As an engine: no, not for the glue.** Our engine ran the storylines correctly: the same acts as a small runtime of 248 lines, in all 48 cases tried. But everything that joins the storylines had to be built beside it: the scenes, moves of several machines that happen together or not at all, clocks set to a date, and reading each other's state. What was left for the engine was to keep one word and some data for each storyline.

**What did help was not a form at all: a second look.** Three fresh readers and one round of mending, for about one dollar, repaired both designs that had a grave fault. That worked in every form where it was tried.

**What we would do.** Use the split into roles, storylines and scenes to think, and to show the process to people. Write the running part as ordinary event handlers over tables. Have it read by somebody fresh, and run it against generated cases, with some written by hand. Keep the HFSM engine for what it was made for, one process at a time with people and long waits in it (not tested here). If the declared form is developed further, begin with the four additions at the end.

## The table

A, B, C and D are made from the same description, with the same care for repeated and failed calls. "Normal" and "small" are the strength of the AI that worked. "Right" counts generated cases in which all is done that should be, nothing else, and in time.

| | A handlers | B durable scripts | C storylines and scenes | D facts and rules |
| --- | --- | --- | --- | --- |
| **right, normal tier**: checkout, of 199 | 199 | 199 | 199 | 199 |
| assembly, of 200, first making | 200 | 12 (22) | 200 | 146 (200) |
| assembly, second making | 10 (22) | 199 | 200 | 190 (200) |
| **right, small tier**: checkout, two makings | 199, 184 | 35, 134 | 152, 1 | 174, 38 |
| assembly, two makings | 147 (195), 189 | 187 (198), 79 (81) | 145 (156), 152 (156) | 118 (126), 186 |
| **seen by a fresh reader**: decision points found, % | 90 to 98 | 94 to 98 | 97 to 100 | 87 to 97 |
| **rule change**, normal tier: right afterwards | all | all but one mild | all | all but one mild |
| rule change: cost, both processes | $0.80 | $0.90 | $1.45 | $0.81 |
| **found before running**, of the first 8 planted faults | 0 | 0 | 1 | 0 |
| **cost of one making**, normal tier | $0.76 to 0.87 | $0.68 to 0.73 | $2.64 to 3.56 | $0.69 to 0.94 |
| minutes | 5 | 4 to 5 | 12 to 17 | 4 to 6 |
| lines | 553 to 708 | 509 to 520 | 763 to 891 | 448 to 488 |

In brackets: with both readings allowed where the text can be read in two ways (see "What the key leaves open"). C's cost is for its whole procedure: plan, inside, a review by three fresh readers, mending. Without the review it costs $1.50 to $2.10, twice the others.

By the rule written down before the first run (`MEASURES.md`) this is **mixed** for the formalism: C is best or level in part 1, but its lead in seeing is under the ten points that the rule asks for, and changing is not better. The engine is a **no**: the part beside it does the work.

## 1. Right behaviour

Cases are generated from a seed: several people, baskets, motions and proxies at once, notices twice, late and out of order. In half of them a system is busy, an answer is lost, or the machine stops in the middle.

**A capable maker gets nearly everything right in any form.** At the normal tier the only grave faults are two copies of one slip (part 6), in one A and one B. The other wrong cases are open readings.

**A weak maker is safest with plain handlers.** At the small tier the four handler designs have 184 to 199 of the checkout and 189 to 195 of the assembly. The other three swing widely from one making to the next, and each has a making that is of no use: scripts 35, storylines 1, facts 38 of the checkout. The storylines with 1 of 199 stop with an error in nearly every case: the maker declared the cues between scenes in the wrong form, and more was wrong behind that. In scripts and facts the small maker often lost track of what was done already: goods stayed held, a request was made again.

**The key was corrected during the work, and this helped two forms.** I found the points to correct by looking at the failures of the handlers. On the key as first committed, the checkout looks different:

| on the first key, normal tier | A | B | C | D | B+ |
| --- | --- | --- | --- | --- | --- |
| checkout, of 198 | 155 | 192 | 193 | 157 | 192 |
| assembly, of 200, first / second making | 109 / 8 | 10 / 108 | 109 / 109 | 82 / 104 | 108 |

Nearly all of the difference in the checkout is one question: a cancel is heard before the "Order" it belongs to. A and D keep the cancel for the order that is on its way; B and C ignore it, as my first key did. The makers' own rules say that things may be reported out of order, so both are fair. Whoever thinks the first key was right should read the checkout as a lead for B and C. In the assembly the corrections helped all forms alike.

**The cases have holes.** Planted faults (part 4) showed four situations that my generator never makes, such as a mere wish that is cancelled. Six cases written by hand cover them (`harness/holes.mjs`). All normal-tier designs of the checkout pass all six; of the small tier, the first makings of A and D and one B do. No such check was made for the assembly.

**The care for repeated and failed calls was given to all.** That hides one possible advantage of B: durable steps are made for exactly this. Nothing in the rule for the result depends on it.

## 2. Can the global logic be seen?

A fresh reader got one design and listed all decision points, loops and waits. A blind marker held the list against the key (26 points for the checkout, 29 for the assembly). Then the reader got four stuck cases: what the design had stored at a moment, with three questions each.

| reader's score, normal / small tier | A handlers | B scripts | C storylines and scenes | D facts and rules |
| --- | --- | --- | --- | --- |
| checkout: points found, % | 98 / 90 | 98 / 94 | 100 / 100 | 88 / 87 |
| assembly: points found, % | 98 / 90 | 97 / 97 | 100 / 97 | 97 / 88 |
| checkout: stuck cases, of 12 | 12 / 12 | 12 / 12 | 12 / 12 | 12 / 10 |
| assembly: stuck cases, of 12 | 11 / 10 | 11 / 9 | 12 / 11 | 12 / 8 |
| size of what was read, thousand characters | 24, 19 | 20, 19 | 35, 46 | 18, 18 |

C is read from its declaration alone (`play.json`), without the code of the scenes. It is first or level in every line. Two things make this less than it looks. The gaps are small, and each number is one reading. And C's text is twice as long, with sentences written to explain: a handler file with as much explanation was not tried. The order in all this is the one we would expect if a declared list of scenes and outcomes helps.

## 3. A rule change that crosses storylines

The checkout's and the assembly's new rules (`change.md`) each touch several storylines. A fresh maker got one finished design. Cases 2001 to 2150.

| | A handlers | B scripts | C storylines and scenes | D facts and rules |
| --- | --- | --- | --- | --- |
| checkout, normal tier | 150 of 150, $0.34, 46 lines | 149, $0.52, 99 lines | 150, $0.84, 174 lines | 149, $0.39, 43 lines |
| assembly, normal tier | 149 of 149, $0.46, 61 lines | 149, $0.38, 49 lines | 149, $0.61, 75 lines | 149, $0.42, 56 lines |
| checkout, small tier, three times | 150, 150, 150; $0.03 | 149, 149, 149; $0.07 | 150, 150, 150; $0.36 | 149, 149, 149; $0.03 |
| assembly, small tier, three times | 149, 149, 149; $0.04 | 149, 149, 149; $0.03 | 149, 149, 149; $0.20 | 126, 126, 149; $0.04 |

Nothing broke that was right before. In the checkout, B and D each have one case with a mail or a request at the wrong time; D had one such case before the change too. So changing was easy in all forms. C needed the most lines, because each change is made twice: in the declaration and in the code of the scene.

The assembly's numbers here allow both readings of the text in three points (see "What the key leaves open"). By the strict key they are 120 of 149 for A, B and C, and 99 for D.

## 4. What is found without running

**First eight faults**, the same in each checkout design, planted the way they would be there if the maker had not thought of the case:

| | A | B | C | D |
| --- | --- | --- | --- | --- |
| found before running (type checker; for C also its own checker) | 0 | 0 | 1 | 0 |
| found by 100 generated cases | 8 | 8 | 8 | 8 |

**Eight new faults, only in C.** One AI thought of them from the owner's description alone. Another planted them. Neither knew of the checker.

| | of 8 |
| --- | --- |
| found by C's checker as it was | 2 |
| found by C's checker with one addition (below) | 3 |
| found by 100 generated cases | 4 |
| found by the generated cases and the six written by hand afterwards | 8 |

So the checker is weak, but it is not a copy of the cases. Two of the three faults it found with the addition were noticed by none of the 100 cases.

**Why the checker of C finds so little.** It plays all orders of scenes over all states, 481 different situations for the checkout and 31,504 for the assembly. But a gap is only seen when no outcome fits the *states*. Most of the gaps hang on what the event *says*: "payment notice, confirmed, for an order that was given up". In the form that stood only as text in the condition of an outcome. Another outcome with another condition fits the same states, so the checker is content. The addition: "confirmed", "rejected" and "authorised" are declared as values of the event (`harness/plant-facts.mjs`). I wrote it after seeing the first eight faults. On those it finds four, which proves little. On the new eight it finds three instead of two.

The rest can hardly be found this way: a wrong number of days, goods not set free inside a scene, a clock not started anew, a wrong belief that is declared as wrongly as it is coded.

**One real fault was seen beforehand.** The small-tier C with 1 of 199 fails the check with 26 problems. The maker had been told to keep the check clean, and handed it over all the same. Nothing comparable warned of the failed scripts and facts.

**While C was being made** the checker did help: in the checkout's first plan it reported that an account whose owner asked to close it could stay in "leaving" for ever. The maker then added the daily look at such accounts. It passed the final normal-tier C designs, which had no fault in the scored cases, so there was no real fault left there to hold against it. The maker saw its limit too, and wrote: "The checker can't see one hole: `payment.matched` with no early word kept would match no `if` in `PaymentNotice`."

## 5. The analysis or the machine?

The maker of B also got C's roles, storylines and scenes as plain text, without states, moves and conditions ("B+").

B+ had no review, so it is held against C as C was before its review.

| right | B | B+ | C before its review |
| --- | --- | --- | --- |
| checkout, normal tier, of 199 | 199 | 199 | 199 |
| assembly, normal tier, of 200 | 12 (22), 199 | 199 | 87 (95), 200 |
| checkout, small tier, of 199 | 35, 134 | 189, 189 | 148, 13 |
| assembly, small tier, of 200 | 187 (198), 79 (81) | 19 (29), 198 | 77 (89), 134 (138) |

**The analysis without the machine is as good as with it.** B+ is behind C in one of its six makings (19 of 200, small tier) and level or ahead in the others. It is not much cheaper: $0.78, and the analysis for $0.62 to $1.05 comes on top, against $1.50 to $2.10 for C without its review. Whether the analysis is better than nothing is less clear. For a capable maker the difference is one slip in one making. For a weak maker it helped in the checkout both times, and in the assembly once and once not. That is a hint, not a proof.

## 6. The second look

The plan gave the review only to C, as a part of its procedure. That was not a fair comparison, so two things were added.

| the assembly, 200 cases | before | after the review | cost of review and mending |
| --- | --- | --- | --- |
| C, first making | 87 (95) | 200 (200) | $1.44 |
| C, second making | 200 (200) | 200 (200) | $1.75 |
| A, second making | 10 (22) | 190 (200) | $0.99 |
| B, first making | 12 (22) | 190 (200) | $1.03 |

In brackets: with both readings of the open points. **The reader must be capable.** Three small-tier readers and a small-tier mender helped only in part: in the checkout C went from 148 to 152 and from 13 to 1, in the assembly from 77 to 145 and from 134 to 152. In A and B it was the same grave slip: the design sends its messages through a list of its own, and the document "result" and the message to the hall "result" had the same key, so the hall was never told. Two makers made it, in two different forms. In C's draft the fault was mild (the minutes were written anew at each reminder). C's draft also had one key for the document and the message; it did no harm there, because it was called directly and the outer system keeps keys apart for each operation.

## Where the formalism got in the way

1. **What an event says is not in the states.** See part 4. A state machine knows "a payment notice came", not "it said confirmed".
2. **Many of one kind.** A quorum, "each member who has not answered", "all other open requests of this basket": one storyline looks at many others. The scenes got a side door for this (`crowd`), used in 17 of 63 outcomes in the checkout and 20 of 119 in the assembly. The checker can only say "this may happen to others", not whether it happens to the right ones. In the assembly, most of the real rules (who may vote, for whom, how many must be there) are counting, and stand in code.
3. **The hierarchy was hardly used.** The storylines have one or two levels ("confirmed", inside it "here" and "leaving"). The weight is in many small machines side by side, not in states within states.
4. **Everything is written twice**, once as declaration and once as code, and both must be changed together.
5. **An "anything else" outcome hides what nobody thought of.** Our makers used none, since the instructions warned them.

## Where the engine got in the way

`harness/on-engine.mjs` (178 lines) puts each storyline on the engine as a run of its own. Nothing in `src/` was changed.

1. **Several runs can not move together.** A payment that arrives moves payment, order and parcel. If the machine stops between two of them, they disagree. It needed a journal beside the engine.
2. **No scene.** One event that several runs look at, with one decision for all, has no place in the engine. Known before: a step cannot start several different child processes, and siblings do not see each other's results.
3. **Clocks.** The engine's `after` counts from entering a state, and leaves the state. "Two days before the meeting", "every day while the account is closing" can not be said. The clocks stayed outside.
4. **Reading others.** A run can not ask for the state or data of another run. A copy of all storylines was kept outside, and the data was passed through the text of a form.
5. **"Done" is not known.** Whether a run has come to rest after an answer can only be seen by waiting for its next form.
6. **Names.** `failed` is a reserved event name. A state that only groups others is refused as "never reached".
7. **Time for one move:** about 23 milliseconds, against well under one for the small runtime. No matter for an assembly, but worth knowing for a shop.

What the engine gave in return, waiting, restart and history, the tables under the other three designs give too.

## What the key leaves open

The key was mine, and three sentences of the assembly can be read in two ways. All results are therefore given twice where it matters: strict, and with both readings allowed.

- The same person casts twice in one vote and is refused twice: is the hall told twice?
- A motion is withdrawn *before* the invitation: may a supporter still take it over?
- A letter vote comes while its motion is withdrawn: is it refused? The normal-tier makers all said yes; I had said no.

C's plan had listed the first two among its 21 open questions for the owner. The other makers listed some choices of this kind at the end of their work as well. An owner could have settled all three in a minute.

In the checkout, some of my first cases went beyond the text. They were corrected for all designs before others were scored; part 1 shows the results on the first key too. `MEASURES.md` lists every change, with the time and the first results.

## What this does not show

- **Few makings.** One or two for each form, process and tier. At the normal tier nearly everything was right, so the measure can not tell the forms apart there; at the small tier one slip can spoil 180 cases. Differences below that are chance.
- **AI makers and readers**, not people. A person may gain more from a picture, or less from a long text. Nobody has shown the scenes to a real owner.
- **Two invented processes** of 1 to 2 pages. A process ten times as large, or one that changes for years, may differ.
- **The forms are my own small kits**, not Temporal, a rule engine, or XState. The care for repeated calls was given to all.
- **The planted faults**, the one addition and the cases by hand were tried on the checkout only, the new faults on C only.
- **C's procedure was longer** (plan, inside, review, mending), so its cost is of the whole procedure.
- The stitched single machine, all storylines in one, was not built. The checker's count says how large it would be before any hierarchy: 481 and 31,504 situations.

## What to add, if the declared form is kept

In this order, all beside the engine or in its checker:

1. **What an event says as declared values**, so that the check sees more missing cases. The gain so far is small: one more fault in eight.
2. **A move of several runs that happens as a whole or not at all.**
3. **Clocks set to a kept date**, and clocks that repeat without leaving the state.
4. **Reading the state of other runs** by key, and starting several different ones.

## Money

$42.85 of $50, for 199 calls: making $24, reviews and mending after them $5, changes of a rule $7, readers and markers $5, planted faults $1. The conversation that ran the experiment is not in it; it has no report of its own cost. `SPEND.md` has the table.

## What is where

- `MEASURES.md`: cases, measures, the rule for the result, all changes. `SPEND.md`, `cost.jsonl`: every call.
- `processes/`: for each process the description (`source.md`), the events and operations, the key (`key.md`), the reference, the generator of cases, the new rule.
- `kit/`: what each maker was told of the form. `harness/`: the runtimes, the checker, the makers, readers and scorers. `node harness/table.mjs` prints all results.
- `made/`: every design as its maker left it. `results/`: every score, with each fault.

To score a design again: `node harness/score.mjs assembly made/assembly/stage-1`. No model is asked.
