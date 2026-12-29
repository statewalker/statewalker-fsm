# One parent, parallel children, shared facts

Can our engine (`packages/fsm.process`) run interwoven processes as one parent run with parallel child processes that keep in step only because their triggers watch the same data? December 2026, a sequel to `../README.md`, which had answered "engine: no" but had never tried this.

Words. **Run**: one started process of the engine. **Child**: a process that another process of the same run started. **Shared fact**: a value in a run's shared data. **Trigger**: a small function that watches data and says which event follows. **Host**: the program around the engine. **Strict**: scored by the key as it stands; *both readings*: also right where the text can be read in two ways.

**All scores below were made with two of the engine's settings changed, unless it says otherwise: unloading off (`hotSet: false`) and the limits on children raised.**

## The answer

By the rule written down before the first score (`MEASURES.md`), given for each setting:

| settings of the engine | answer | checkout, assembly right (strict) | a slow store |
| --- | --- | --- | --- |
| **its own defaults** | **no** | 199 of 199, **2 of 200** | loses orders |
| limits raised, unloading on | **no, do not use it** (by the letter of the rule: mixed) | 199 of 199, 200 of 200 | **loses orders** in 11 to 14 of 14 rounds |
| **limits raised, `hotSet: false`** | **yes** | 199 of 199, 200 of 200 | nothing lost in 80 rounds |

- The 2 of 200 is no fault but a limit: by default 16 children run at once, the others wait for a place. In this form most children wait for something, so the places stay taken. The checkout's cases are too small to reach it.
- The lost orders are a fault in the engine, on `main` too. Two lines seem to mend it (part 3).

With the third setting:

- No scenes, no journal, no messages. The host is the same for both processes, 93 lines of code, and knows no word of either.
- In no try did two processes end in disagreement: not in races, not after hard stops, not with children that came late.
- "Two days before the meeting" and "every day while closing" can be said in a trigger. The earlier report was wrong to call this impossible.
- One change reaches 200 children in 80 to 440 milliseconds.

**What it does not give.** The table of who reacts to what is good to read, but it finds hardly any forgotten case by itself. A rule change was right, but not cheaper than elsewhere. A fresh AI that never saw my libraries wrote right programs from the description and the guide, four times out of four. But it kept to this form only when a stricter guide demanded it.

**What favoured this design.** I began from the finished plan of design C (roles, storylines, scenes), and I had read the key and the cases' generator. So the scores say "the engine can carry it". Whether the form is easy to get right is for the four fresh makings to say (part 9): their makers had neither the plan nor the key.

| rule of `MEASURES.md` | asked | found |
| --- | --- | --- |
| 1 right behaviour | 95% in both, nothing broken | 100% in both, nothing broken |
| 2 in step | a, b, d never a lasting disagreement; one plain rule for c and e | so it is, with unloading off |
| 3 thin host | same for both, at most 150 lines, no word of the process | 93 lines, no word of the process |
| 4 time | both sentences in a trigger | yes |
| 5 size | 200 children in under 1 second | 80 ms for small children; 390 to 440 ms for the last of 200 calls in the assembly |
| apart: can it be seen? | half of the planted faults | **no**: 2 of 15 for certain, 5 if one reads very long lists |
| apart: can it be changed? | 95% right, not dearer than C | right in both; checkout cheaper ($0.64, C $0.84), **assembly dearer** ($0.95, C $0.61) |
| apart: can an AI write it? | 90% right | **yes**: 100%, 100%, 100% and 95% (100% with both readings) |

## How it is built

- **One run** holds the whole shop, or one assembly with its second meeting. Smaller runs (one for each customer or basket) do not work: a basket changes hands, one person has several baskets, and closing an account looks at all of them. **Two runs can not see each other's facts.** So whatever must keep in step has to be in one run, and that run grows for as long as the shop lives.
- **The parent** (`Shop`, `Assembly`) hears the outside, writes what it heard as a fact, and starts children from a composite state (a state with states inside) that is never left. The children: Account, Basket, Order, Payment, Parcel; and Member, Proxy, Motion, Minutes, Task.
- **A question about shared facts is written once**, in `shared/conditions.ts`, and used in each chart it concerns:

```ts
// shared/conditions.ts
export const basketIs = (is) => ({ watch: ["shared:/baskets.json", "var:basket"],
  holds: (d) => facts(d, "baskets")[d.get("var:basket")]?.is === is });
// Order:  Take      = first(["taken", basketIs("taken")], ["basketGone", basketIs("thrown")])
// Basket: ThrowAway = first(["thrown", basketIs("thrown")], ["taken", basketIs("taken")])
```

- **The format does not allow such sharing.** A process may only use files of its own folder. The loader (`kit/library.mjs`) therefore copies `shared/` into each process when it builds. There is one source, but the engine sees copies, and one changed line changes the version of every process.
- **Two processes that decide against each other** (paid or cancelled? taken or thrown away?) write the same fact with a compare-and-set, a write that only works if nobody wrote in between. The first wins, the other looks again and follows.

`GUIDE.md` is the guide for makers, `example/` a small whole library, `kit/` the tools (`facts.ts` holds the helpers). Size without empty lines: checkout 658, assembly 888, charts included.

## 1. Right behaviour

Same cases, key and scorer as before, unchanged.

| | cases | strict | first key | on `main` (8bf2abcb), strict |
| --- | --- | --- | --- | --- |
| checkout | 199, 72 with a stop | **199** | 196 of 198 | 199 |
| assembly | 200, 74 with a stop | **200** | 200 | 200 |
| six checkout cases by hand | 6 | 6 | | not run |

- The two checkout cases that are wrong on the first key (c1029, c1133) are wrong there for design C too.
- The other designs' first-key scores for the assembly (10 to 109) can not be compared with 200: I knew the open points, their makers did not.
- **The very first official checkout run did not finish.** It hung at case 1178, a second stop during the coming back from the first. That was a fault of my host. I mended it and played all cases again. No case came out wrong, but this is a mend after the first look at official cases.
- While building (seeds 1 to 400) the assembly was wrong in several cases, twice for a real gap: a refused vote left the ballot open for ever, and a proxy whose holder left had no end.
- **`main` is different in one point.** It does not know the field `exports` in `process.json` (which shared files a process may write) and refuses the library. With the field left out everything is the same.

## 2. Keeping in step

| check | what was done | found |
| --- | --- | --- |
| a. several decide at once | 200 rounds, 3 deciders; 80 rounds of pay, cancel and throw away in the checkout | each time one winner, all others follow |
| b. stop in the middle | a stop before and after every single write, 888 plays; 149 hard kills in 45 rounds; an old host that goes on beside the new one, 24 | same end as without the stop, every time |
| c. overwritten before it was seen | "red, green, red" at once | a trigger on the value sees "red", at times "green red". A numbered list sees all |
| d. late child | started after the change | `observe` catches up. `subscribe` never hears of it |
| e. change in a state that does not ask | | stays; the fact waits, and the next state that asks gets it |
| e. trigger names an event the chart does not take | | the child fails while running; the build says nothing |

**The plain rule for c and e.** Use `observe` for what is true now. Where each change counts, keep a numbered list and remember the last one dealt with. Use `subscribe` only in a state that is never left between two changes, or not at all: its memory belongs to the visit of the state, so what happens elsewhere is lost and the child can stay wrong for ever.

With that rule the facts look much like a log of what was heard. That is a price: "no journal beside the engine" is true, but some facts are little journals inside it.

One small flaw: when paying and cancelling happen at the same instant, the customer can get both "cancelled" and "money-back".

## 3. The engine fault: unloading

The engine unloads children that wait (`hotSet`, on by default). **If a child is unloaded while the answer of its job is being stored, it goes on twice**, once as the old copy and once loaded anew. The next child it starts then fails: `instance root.3 of run r is out of the hot set`.

| | rounds in which the order was lost |
| --- | --- |
| this branch, store takes 0 to 3 ms a write | 13 of 14 and 12 of 14 |
| `main`, the same | 11 of 14 and 14 of 14 |
| `main` with two lines added, in a scratch copy | 0 of 14 |
| this branch, `hotSet: false` | 0 of 80 |

- A small example without any of my kit: `checks/unloading.mjs`. It fails in 9 of 90 rounds here, 6 of 90 on `main`, and never with unloading off.
- The cause: `complete()` in `src/core/jobs.ts` marks the job as done and then waits for the store. In that gap the child does not count as busy. Raising `startingCount` during the write closed the gap in 14 rounds. I have not run the engine's own tests with it, and `src/` is not changed.
- It never showed in memory or on a fast local disk. A store over a network would show it.

## 4. The host

`kit/host.mjs`: hands an event to the run, does the outside calls as recorded jobs of the engine, moves the engine's clock. What it must do beyond that:

1. **Guess when an event is dealt with.** The engine has no word for it. The host asks twice whether the history has settled and counts calls and writes under way.
2. **Try calls again.** Recorded jobs have no second try. The host waits 10, 20, 40 seconds.
3. **Throw away a run whose start was cut short.** After a stop at write 2 to 20 of a start, the run can neither be opened nor started again: "has no commits", and "run id is taken" (`checks/cut-start.mjs`, on `main` too). The host takes a new id.
4. **Raise two limits.** By default only 16 children run at once; the assembly then gets 2 of 200.
5. **Switch unloading off** (part 3).

## 5. What the engine still lacks

| lack | example |
| --- | --- |
| **A watch can not depend on the child** | `watch: ["shared:/orders.json"]` is fixed for all orders. All orders lie in one file, each change wakes every child that watches it, and the whole file is stored again |
| shared code between processes | `import "../../shared/conditions.ts"` is refused |
| a warning for an event without a way out | trigger `["paid", …]`, no transition `["Paying", "paid", …]`: found only when the child fails |
| a composite state that waits for a shared fact | its handler can only wait for events from outside |
| "stay where you are" for a whole composite | `childFailed` must be sent back to itself in each inner state |
| children that outlive a leaf | a leaf that starts a child ends it when it is left. So each Order starts its Payments and its Parcel up front, whether they are needed or not |
| checks that look into helpers | 51 and 36 remarks about variables that are in order |
| a run that can shrink | ended children stay in the history of a run that never ends |

**The one small addition: a watch with a parameter of the child in it**, for example `shared:/orders/${var:basket}.json`. Each order would have its own file, only its own children would wake, and only that file would be stored. By my estimate this would remove most of the growth with the square (part 6). I have not built it.

## 6. Speed

| | |
| --- | --- |
| one change to all small children: 10, 50, 200, 1000 | 9, 23, 80, 333 ms |
| assembly, one joining or paying: 12, 50, 100, 200 members | 4 to 5, 10, 31, **120 ms** |
| 200 members: invitation, 201 letters | 1,027 ms |
| 200 members: motion withdrawn, last of 200 calls | 390 ms |
| 200 members: motion taken over / vote closed | 435 / 437 ms |
| store after 609 events | 15 megabytes |

The time for one event grows with the square of the members, since each event wakes all of them and each reads the whole list. 200 members are fine. A shop with thousands of open orders in one run would not be.

## 7. Can the synchronisation be seen?

`kit/table.mjs` reads the library and writes one table: shared fact, who writes it, who reacts with which event from which state (`results/table-*.md`). A piece:

| shared fact | written by | question | who reacts |
| --- | --- | --- | --- |
| baskets | Basket: thrown; Order: taken | basketIs | Basket **thrown** ThrowAway → end, **taken** ThrowAway → Open; Order **taken** Take → Hold, **basketGone** → end |

It is the scene of design C, read from the code and not written by hand. As a picture I find it useful. As a check it is weak. One AI, told nothing of the table, planted the 16 earlier faults into the checkout; 15 apply.

| found | of 15 | which |
| --- | --- | --- |
| the library no longer builds | 2 | 1, 2 |
| list "looks forgotten" (facts nobody reads, or watched and never written) | 0 | |
| a new line in the list "states that do not take an event" | 3 | 11, 12, 13 |
| *only when compared with the table of the right version*: a line is gone | 4 more | 4, 5, 6, 14 |
| not at all | 6 | 3, 7, 8, 9, 10, 16 |

- **So 2 of 15 for certain** (13%; the earlier checker had 3 of 16, 19%), which is "no". And the two are partly luck: the planter left an empty state behind, and the build refuses that.
- The list of states that do not take an event has 187 lines for the right checkout. Nobody would notice one more.
- The 4 more need a right version to compare with. That helps when changing, not when writing.
- The 100 generated cases find 9 of the 13 that build, the six by hand 3 more (9, 12, 16). Fault 10 is found by nothing.

The reason is the same as for design C. What is forgotten mostly hangs on what a fact *says*, a number of days or a reason, and that is inside the question.

## 8. A rule change

A fresh agent of the normal tier (strength of AI) got the finished library and `change.md`. Cases 2001 to 2150.

| | this design | A handlers | B scripts | C scenes | D facts |
| --- | --- | --- | --- | --- | --- |
| checkout: right, of 150 | 149 | 150 | 149 | 150 | 149 |
| cost, lines | $0.64, 40 added, 12 removed | $0.34, 46 | $0.52, 99 | $0.84, 174 | $0.39, 43 |
| assembly: right, of 149, both readings (strict) | 149 (120) | 149 (120) | 149 (120) | 149 (120) | 149 (99) |
| cost, lines | $0.95, 148 added, 25 removed | $0.46, 61 | $0.38, 49 | $0.61, 75 | $0.42, 56 |

The one wrong checkout case has an extra mail "order-dropped". Changing is safe here, and costs about twice what it costs with plain handlers. By my rule: yes for the checkout, no for the assembly, because of the cost.

## 9. Can an AI write it?

A fresh agent of the normal tier got the description, the events and operations, `GUIDE.md`, `facts.ts` and the small example `example/` (a restaurant). No plan, no key, no cases. Same cases as in part 1, scored once, nothing mended.

| | strict | both readings | cost | minutes | lines |
| --- | --- | --- | --- | --- | --- |
| checkout, with `GUIDE.md` | 199 of 199 | 199 | $1.65 | 9 | 645 |
| assembly, with `GUIDE.md` | 200 of 200 | 200 | $1.24 | 7 | 543 |
| checkout, stricter guide | 199 of 199 | 199 | $1.90 | 11 | 698 |
| assembly, stricter guide | 190 of 200 | 200 | $1.88 | 11 | 1,123 |

The two checkouts also pass the six cases by hand (one of them by the other reading of one case).

**With the first guide the makers did not keep to the form.** The assembly is one log and one function of about 400 lines that plays it again and says what is due; the charts have one to three states and only carry it out. That is a journal inside the engine, just what this test was to do without. The checkout is nearly one big chart: 39 of its 49 states are in `Basket`. Both are right, but they are no evidence for this form.

**So I made a second pair with a stricter guide** (`GUIDE-strict.md`: a child for each life, the course in the charts, no log that is played again). I wrote it after seeing the first pair, and it knows nothing of the two processes. These two do keep to the form: Basket, Order, Payment, Customer; and Member, Phone, Proxy, Meeting, Motion, Vote, Ballot, Minutes, Task. They are longer and cost more, and are no more right.

In money: plain handlers cost $0.76 to $0.87 for a making, design C $1.50 to $2.10 without its review and $2.64 to $3.56 with it. This form costs about twice the handlers.

**My reading, not a measurement:** an AI drifts to one central place for the rules when it may, because that is simpler to get right. The parallel form is a choice for the sake of people who read the charts, or of processes that change apart. It does not make the program more right.


## What this does not show

- **I am the maker of the two libraries in parts 1 to 7, and I knew the key.** See above. The rule changes began from my right library.
- **One change for each process, two makings for each, and only at the normal tier.** A weaker maker was not tried, and that is where the earlier designs came apart. Differences of some cents or lines are chance.
- **The simulated world hands over one event after the other** and lets the run come to rest. Races were tried apart (part 2), not in the scored cases.
- **Nothing ran for months.** How a run that never ends grows is known only from 609 events.
- **One host at a time.** An old host beside a new one was tried 24 times; its writes did not fall between two reactions.
- **The mend of the engine fault** is tried in 14 rounds of one scenario, no more.
- Which tier an AI has is my reading of the earlier cost list, not something I could look up.

## Earlier results that I would correct

- `../README.md`, "Where the engine got in the way": point 3 (clocks) does not hold. A trigger on `clock` with `d.reached(date)` says both sentences; `checks/time.mjs` shows it, with the date moved and a stop in between. Points 1, 2 and 4 hold between runs, not between children of one run.
- Cases, key and scorer: I found nothing wrong, and changed nothing.

## Cost

Seven calls, **$8.74** of $25. All normal tier; each is a line of `cost.jsonl`.

| | |
| --- | --- |
| two rule changes | $1.60 |
| planting the faults | $0.46 |
| two makings, first guide | $2.89 |
| two makings, stricter guide | $3.79 |

## To play it again

```
export NODE_OPTIONS="--experimental-transform-types --no-warnings"
node kit/run.mjs checkout checkout 1001 200        # or: assembly assembly 1001 200
source kit/main.sh <a built checkout of main>      # then the same with the engine of main
node checks/small.mjs; node checks/checkout.mjs race 20; node checks/kill.mjs; node checks/time.mjs; node checks/speed.mjs
node checks/unloading.mjs 30; node checks/cut-start.mjs
node kit/table.mjs checkout
```
