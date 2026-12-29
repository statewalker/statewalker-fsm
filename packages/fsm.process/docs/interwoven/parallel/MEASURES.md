# What will count, written before the first score

Words: **run**, one started process of our engine. **Child**, a process that another process of the same run started. **Shared fact**, a value in a run's shared data. **Trigger**, a small function that watches data and says which event follows. **Host**, the program around the engine. **CAS** (compare and set), a write that only works if nobody wrote in between.

## The question

Can our engine run interwoven processes as one parent run with parallel children that keep in step through shared facts and like triggers?

## Yes, mixed or no

**Yes**, if all of these hold:

1. *Right behaviour.* On the real engine at least 95% of the generated cases are right for the checkout and for the assembly (strict key, or both readings allowed where the text can be read two ways), and no case has a broken invariant (money, orders, votes).
2. *Keeping in step.* In checks a, b and d no try ends in a lasting disagreement: the first of two decisions wins, the loser follows, a hard stop heals by itself, a late child catches up. For c and e there is one plain rule of writing with which nothing is lost.
3. *The host is thin.* It is the same for both processes, at most 150 lines of code, and knows no word of either process. No journal, no scenes, no copy of the state, no clocks of the process in it.
4. *Time.* "Two days before the meeting" and "every day while closing" can be said in a trigger.
5. *Size.* One change reaches 200 children in under one second.

**No**, if one of these holds: one of the two processes stays under 80% for a reason that lies in the engine; or a stop can leave a lasting disagreement that the library cannot prevent; or the host has to know the process.

**Mixed** otherwise, saying what is missing.

Two further answers are given apart, and do not turn the first:

- *Can the synchronisation be seen?* Yes if the table made by code finds at least half of the planted faults that apply, before anything runs. No if it finds no larger share than the earlier checker (3 of 16).
- *Can an AI write and change it?* Changing: yes if after the change at least 95% are right and it costs no more than the change of design C did ($0.84 and $0.61). Writing (if the money allows): yes at 90% right or more, no under 50%.

## How it is scored

- The cases, the key, the comparison and the simulated world of the earlier experiment, unchanged: `../harness`, `../processes`. Seeds 1001 to 1200; the six cases by hand; for the change seeds 2001 to 2150; the first key from `74bb8988`.
- **While building I use seeds 1 to 400 only.** Then the design is committed, and the first score on 1001 to 1200 is kept, whatever it is. What is mended afterwards is reported as a second number.

## What favours this design

- It begins from C's plan (roles, storylines, scenes), which was made, reviewed and mended before.
- **I am its maker, and I have read the key** (`reference.mjs`), the generator and the readings that were found to be open. The makers of the other designs had not. So a high score here says "the engine can carry it", not "this form is easier to get right". Only makings by a fresh agent could say the second.
- Strong points (stops, busy systems) are partly given by the engine and partly by my host, as they were given to all others by theirs.
