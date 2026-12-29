# Are state machines a good glue for interwoven processes?

> Draft: the last runs are still going; places marked with @@ are filled in when they end.

An experiment with two processes in which several lives run through each other: a web shop's checkout (registration, basket, payment, parcel, mails) and a general assembly (members, motions, proxies, votes, minutes). December 2026.

An **HFSM** is a hierarchical finite state machine: named states, some inside others, and named moves between them.

## The answer

**As a formalism: mixed. It is a good picture, not a better way to get the program right.** Splitting the process into storylines (one small machine for each thing with a life of its own) and scenes (the only places where they meet) gave the most readable design. Fresh readers found 97 to 100% of the decision points in it, against 87 to 98% in the others. But plain event handlers, durable scripts, and facts with rules reached the same right behaviour, for a quarter to a third of the money. A new rule was built in right in every form, and cost most in this one. What was hoped for most, that the machine shows forgotten cases before anything runs, came true for one of eight planted faults. With one small addition to the form it is four of eight.

**As an engine: no, not for the glue.** Our engine ran the storylines correctly: the same acts as a small runtime of 248 lines, in all 48 cases tried. But everything that joins the storylines had to be built beside it: the scenes, moves of several machines that happen together or not at all, clocks set to a date, and reading each other's state. What was left for the engine was to keep one word and some data for each storyline.

**What did help was not a form at all: a second look.** Three fresh readers and one round of mending, for about one dollar, repaired both designs that had a grave fault. That works for every form.

**What we would do.** Use the split into roles, storylines and scenes to think, and to show the process to people. Write the running part as ordinary event handlers over tables. Have it read by somebody fresh, and run it against generated cases. Keep the HFSM engine for one process at a time with people and long waits in it. If the declared form is developed further, begin with the four additions at the end.

## The table

A, B, C and D are made from the same description, with the same care for repeated and failed calls. "Normal" and "small" are the strength of the AI that worked. "Right" counts generated cases in which all is done that should be, nothing else, and in time.

@@TABLE@@

@@NOTES@@

## 1. Right behaviour

@@RIGHT@@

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
@@SMALLCHANGE@@

Nothing broke that was right before. In the checkout, B and D each have one case with a mail or a request at the wrong time; D had one such case before the change too. So changing was easy in all forms. C needed the most lines, because each change is made twice: in the declaration and in the code of the scene.

The assembly's numbers allow a second reading of the text in three points; see "What the key leaves open".

## 4. What is found without running

The same eight faults were planted in each checkout design, the way they would be there if the maker had not thought of the case.

| | A | B | C | C, with what an event says as a value | D |
| --- | --- | --- | --- | --- | --- |
| found before running (type checker; for C also its own checker) | 0 | 0 | 1 | 4 | 0 |
| found by 100 generated cases | 8 | 8 | 8 | 8 | 8 |

**Why the checker of C finds so little.** It plays all orders of scenes over all states, 481 different situations for the checkout and 31,504 for the assembly. But a gap is only seen when no outcome fits the *states*. Most of the gaps hang on what the event *says*: "payment notice, confirmed, for an order that was given up". In the form that stood only as text in the condition of an outcome. Another outcome with another condition fits the same states, so the checker is content. When "confirmed, rejected, authorised" are declared as values, it finds four of the eight (`harness/plant-facts.mjs`). I made this addition after seeing the first result, and tried it on the same eight faults. So it shows that it can work, not how often.

The other four can not be found this way: a wrong number of days, goods not set free inside a scene, a wrong belief that is declared as wrongly as it is coded.

**While C was being made** the checker did help: in the checkout's first plan it reported that an account whose owner asked to close it could stay in "leaving" for ever. The maker then added the daily look at such accounts. It passed the final C designs, which had no fault in the scored cases, so there was no real fault left to hold against it.

## 5. The analysis or the machine?

The maker of B also got C's roles, storylines and scenes as plain text, without states, moves and conditions ("B+").

@@BPLUS@@

## 6. The second look

The plan gave the review only to C, as a part of its procedure. That was not a fair comparison, so two things were added.

| the assembly, 200 cases | before | after the review | cost of review and mending |
| --- | --- | --- | --- |
| C, first making | 87 (95) | 200 (200) | $1.44 |
| C, second making | 200 (200) | 200 (200) | $1.75 |
| A, second making | 10 (22) | 190 (200) | $0.99 |
| B, first making | 12 (22) | 190 (200) | $1.03 |

In brackets: with both readings of the open points. In A and B it was the same grave slip: the design sends its messages through a list of its own, and the document "result" and the message to the hall "result" had the same key, so the hall was never told. Two makers made it, in two different forms. In C's draft the fault was mild (the minutes were written anew at each reminder). C's draft also had one key for the document and the message; it did no harm there, because it was called directly and the outer system keeps keys apart for each operation.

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
- A letter vote comes while its motion is withdrawn: is it refused? All makers said yes; I had said no.

C's plan had listed the first two among its 21 open questions for the owner. The other makers listed some choices of this kind at the end of their work as well, but fewer. Asking the owner is worth more than any of the forms.

In the checkout, some of my first cases went beyond the text. They were corrected for all designs before others were scored. `MEASURES.md` lists every change, with the time and the first results.

## What this does not show

- **Few makings.** One or two for each form, process and tier. At the normal tier nearly everything was right, so the measure can not tell the forms apart there; at the small tier one slip can spoil 180 cases. Differences below that are chance.
- **AI makers and readers**, not people. A person may gain more from a picture, or less from a long text. Nobody has shown the scenes to a real owner.
- **Two invented processes** of 1 to 2 pages. A process ten times as large, or one that changes for years, may differ.
- **The forms are my own small kits**, not Temporal, a rule engine, or XState. The care for repeated calls was given to all.
- **The planted faults** and the one addition were tried on one process only.
- **C's procedure was longer** (plan, inside, review, mending), so its cost is of the whole procedure.
- The stitched single machine, all storylines in one, was not built. The checker's count says how large it would be before any hierarchy: 481 and 31,504 situations.

## What to add, if the declared form is kept

In this order, all beside the engine or in its checker:

1. **What an event says as declared values**, so that the check sees the missing case.
2. **A move of several runs that happens as a whole or not at all.**
3. **Clocks set to a kept date**, and clocks that repeat without leaving the state.
4. **Reading the state of other runs** by key, and starting several different ones.

## Money

@@MONEY@@

## What is where

- `MEASURES.md`: cases, measures, the rule for the result, all changes. `SPEND.md`, `cost.jsonl`: every call.
- `processes/`: for each process the description (`source.md`), the events and operations, the key (`key.md`), the reference, the generator of cases, the new rule.
- `kit/`: what each maker was told of the form. `harness/`: the runtimes, the checker, the makers, readers and scorers. `node harness/table.mjs` prints all results.
- `made/`: every design as its maker left it. `results/`: every score, with each fault.

To score a design again: `node harness/score.mjs assembly made/assembly/stage-1`. No model is asked.
