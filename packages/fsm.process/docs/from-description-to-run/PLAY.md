# Play and fix: a design

**Status: a proposal. Nothing of it is built, and no model call was made for it.** What is measured comes from runs and plays made before; what is estimated says so.

**In short:** once a library passes its checks, the Formalizer invents a few cases from the source, plays them with acted people, has a fresh reader judge what happened, and sends every grave mistake back to the writer. It takes the place of the second review. It is off unless asked for, until a run shows that it helps.

## Why

- **The checks we have do not see these faults.** Every generated path passed in every run; ten played cases of the same libraries hold 37 grave mistakes of the machine (and 2 of the acted people). A generated path only gives the answers the model expects.
- **More rules for the writer have not been enough.** Over three party-wall runs the known faults in the model went from 7 to 1.5, the grave mistakes in the plays from 7 to 8, 11 and 10 ([PARALLEL.md](evals/real-processes/PARALLEL.md)).
- **A finding can be made and still change nothing.** In the last run a reviewer wrote that no step lets the two sides choose the third person who decides. It was rated "medium" and not a simple fix. Such findings are listed in `RESULT.md` and never sent to the writer (`sorted` in `compiler/review.ts`). The judge of the play later counted this fault as grave.

Words used here: the **writer** makes the model; a **case** is an invented story with people who act by a script; the **player** acts them; the **judge** reads the log of a play. The **exam** is the cases we measure the Formalizer with, in `evals/`.

## Where it goes

```
Model ─► Compile ─► Check ─► Review (once) ─► Cast ─► Play ─► Weigh ─► Trial ─► Report
           ▲                                    (once)    ▲       │
           └──────────────── Fix ◄────────────────────────┼───────┘ grave mistakes
                              └── Compile, Check ─────────┘
```

| Step | Who | What it does |
|---|---|---|
| `Cast` | agent, big tier, a new conversation | writes the cases, once |
| `Play` | one child process `PlayCase` for each case, side by side | `Act` (code, calling the player) → `Judge` (agent, big tier, new conversation) → `Sort` (code) |
| `Weigh` | code, as for the review | sends mistakes to `Fix`, or goes on |

`PlayCase` has the shape of `ReviewPart` (gather, judge, sort). `Play` is skipped, and `RESULT.md` says so, when the model has fewer than two roles that are people: there is then no life between people to test.

## The parts

### 1. The cases (`Cast`)

The agent sees **the source and the owner's answers, never the model**. Cases made from the model would share its errors. It writes three, and they stay the same through all rounds:

1. **The good end**, with one person silent where the source sets a limit.
2. **Lives that cross**: somebody speaks unasked while another waits; somebody changes their mind or gives up.
3. **A disagreement**: a no with reasons, a second no, then an agreement or somebody who decides.

What does not occur in the source is left out, and the case says so. A case holds: the start, the people with a script each (what they do, after how long), what they say unasked and when, how long people usually take, the end it must come to, and **six to twelve facts that must hold, each with the words of the source or the owner's answer it rests on**. Code checks that these words are really there; a fact without them is dropped.

### 2. The play (`Act`)

The machine exists: `evals/real-processes/harness/play.ts`. It moves into the compiler's folder, and the exam uses the same code. Four changes:

- **A person knows only what they were told.** Today the player gets everybody's messages with every call. That is untrue to life, and it is most of the cost: with their own messages only, the history sent is a fifth to two fifths of that in nine of the ten plays.
- **Each message carries its address** (process, step, instance), so that a mistake can be traced. The judge does not see it.
- **Answers are kept.** When a play is repeated after a fix, a person who has seen and is asked exactly the same gives the same answer again, at no cost and with no luck in it. The first difference ends that.
- **It stops early.** The same question to the same person four times with nothing new between ends the play. Three of the ten plays ran until they were cut off, with 9 to 60 repeats of one question.

### 3. What code finds in a log, free

- a question asked again and again;
- words that were lost: an answer to a closed form, something said unasked that no form takes;
- a person of the case who was never written to;
- a message with a blank where a value belongs;
- a run that waits for nothing, or ends otherwise than the case must.

By my count, reading the ten logs, these point straight at about 10 of the 37 grave mistakes. So they are worth having, and they do not replace the judge.

### 4. The judge

It gets the source, the owner's answers, the case and the log, never the model. For each fact: held, broken or not reached. Then what somebody should have been told and was not, and what was said wrongly or lost. Each mistake names **the line of the log** and **the words of the source**, says whether it is grave, and whether the machine or the acted person caused it. `Sort` drops a mistake whose line or words do not exist, and those of the acted person.

### 5. The way back (`Weigh`, `Fix`)

- **Every grave mistake of the machine goes to the writer**, simple to fix or not. The others are listed in `RESULT.md`.
- Mistakes with one address and one source sentence are put together: six of the last run's ten came from one step.
- The writer gets: what the person experienced, the lines of the log, the source's words, the address. It is told to **mend the cause, not the case**: names, dates and numbers of a case must not appear in the model. Code checks the names.
- A grave mistake the writer contests is **not** settled by that. It goes to `RESULT.md` as open and the library does not count as proven.
- After the fix the library is compiled and checked as always, then **all cases are played again**, since a fix may break what held.
- **At most two rounds of fixes.** If a round ends with more grave mistakes than the one before, the earlier model is kept. What is still grave at the end stands at the top of `RESULT.md`, and the run ends `unverified`.

## What it costs

| | Seen so far | Expected here (estimate) |
|---|---|---|
| Writing the cases | $0.53 to $0.70 for one key | $0.60 |
| Playing one case | $0.88 to $2.82 for the seven not cut off, $1.49 on average | about $1 with shorter prompts |
| Judging one case | $0.22 to $0.49 | $0.35 |
| One fix | $1.46 and $0.28 in the last run | $1.50 |

One round of fixes, with three cases played before and after: **about $10**. A second round: about $5.50 more. The second review, which it replaces, cost $4.56 in the last run, of $13.30 in all. So a run like that would cost about **$19 instead of $13**, or about $24 with two rounds. A limit in dollars (`playBudget`) stops the playing and says so.

## What could go wrong

- **It may not help.** The writer may be unable to mend what a play shows, or mend one thing and break another. This is the main doubt; the first paid step below tests exactly this.
- **Learning for the exam.** The practice cases come from the same source as the exam's, so they may resemble them. The Formalizer never sees `evals/`, and a second text on which nothing was tuned must confirm any gain.
- **A judge that errs** sends the writer after a fault that is none. The checks on line and words help; the writer may contest.
- **Luck.** Three cases do not show every fault. Kept answers take some of the luck out of before and after, not out of which faults appear.
- **Processes whose work is done by agents** need real agents in the play, which costs more. The first version uses the normal tier, as the exam does.

## How we would find out, cheapest first

| Step | Model calls | What it shows |
|---|---|---|
| 1. The log checks, run over the ten kept logs | none | they find what is listed above, and raise nothing false on what the judges found right |
| 2. The whole step with a written-out player and judge | none | cases, plays, stop, way back, rounds and the kept model work on small invented processes |
| 3. The third run's model as it is, compiled anew: the exam's two cases | about $5 | the starting point; also what the mended notices are worth |
| 4. Play-and-fix on that model, then the exam's two cases again | about $15 | whether the writer can mend what plays show |
| 5. The incident text, whole run and exam | about $20 to $25 | whether it holds for another text |

All dollar figures are estimates. **The rule for step 4, fixed now:** it helps if the exam's grave mistakes are at most half of step 3's, no fewer facts hold, and no right end is lost. If not, we stop there, and the Formalizer stays a tool for drafts that a person checks. Step 5 is only asked for if step 4 passes.

## Not in this design

- Changing which *review* findings go to the writer. The example above speaks for sending the "medium, not simple" ones too. It is a small change of its own, and mixing it in would blur what step 4 measures.
- A change to the engine (`packages/*/src`). None is needed: the exam already plays on it with a clock of its own.
