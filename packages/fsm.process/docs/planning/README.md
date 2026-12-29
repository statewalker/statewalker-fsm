# A plan as a state machine: does it pay?

**No, not for answering one prompt.** We gave nine prompts to a plain agent, to an agent that keeps a plan as text, to a fixed state machine (understand, work, check) and to a state machine made for the prompt. On the normal tier all but the text plan were right every time (18 of 18 runs), and the state machines cost **2.3 to 2.4 times** as much and took twice as long. On the small tier, where runs did fail, they were no better: 12 of 18 right each, against 14 for the plain agent, for a quarter to a third more money. Two things in them did help, and neither needs a state machine: **notes in a file**, so that a lost session goes on where it was, and **a critic with fresh eyes** at the end. One more sentence in the prompt and one more call give the same. So build those two first, and do not build a plan-to-state-machine step. A state machine may still pay where the *process* is known beforehand and is run many times, waits for people for days, or must not skip a step. We did not test that.

How things are made is in [DESIGN.md](DESIGN.md), what was fixed before the first scored run in [evals/MEASURES.md](evals/MEASURES.md), what it cost in [evals/SPEND.md](evals/SPEND.md).

## What was compared

| side | what it is |
| --- | --- |
| a | a plain agent, one session |
| b | the same, told to write and keep up `plan.md` |
| c | a fixed frame as a state machine: Understand, Work, Check, ask the user |
| d | a plan written for this prompt, checked by code, made into a chart and run by the engine |
| e | a, with one more sentence: write what you find out to `notes.md` as you go (added later, only for the lost session) |
| f | a, then c's critic as one more call (added later, only for `short-flag`) |

Same model, tools, folder and rule for asking on all sides. Success is judged by code only.

## Results, normal tier

Right runs, mean cost, mean time. Two runs each.

| prompt | a | b | c | d |
| --- | --- | --- | --- | --- |
| ask | 2/2, $0.039, 13 s | 2/2, $0.054, 21 s | 2/2, $0.117, 36 s | 2/2, $0.085, 29 s |
| change | 2/2, $0.131, 47 s | 2/2, $0.132, 59 s | 2/2, $0.236, 90 s | 2/2, $0.312, 109 s |
| ledger | 2/2, $0.080, 31 s | 2/2, $0.098, 48 s | 2/2, $0.139, 52 s | 2/2, $0.139, 56 s |
| long | 2/2, $0.289, 126 s | 2/2, $0.501, 300 s | 2/2, $0.486, 281 s | 2/2, $0.632, 272 s |
| parts | 2/2, $0.126, 53 s | 2/2, $0.199, 111 s | 2/2, $0.396, 161 s | 2/2, $0.376, 131 s |
| short-flag | 2/2, $0.024, 11 s | 2/2, $0.032, 17 s | 2/2, $0.223, 87 s | 2/2, $0.065, 30 s |
| short-log | 2/2, $0.020, 11 s | 2/2, $0.028, 14 s | 2/2, $0.067, 24 s | 2/2, $0.050, 21 s |
| tune-lost | 2/2, $0.122, 164 s | 2/2, $0.143, 162 s | 2/2, $0.222, 171 s | 2/2, $0.284, 207 s |
| wrong-first | 2/2, $0.057, 25 s | 1/2, $0.073, 37 s | 2/2, $0.176, 61 s | 2/2, $0.174, 70 s |

| all nine prompts | right | $ a run | s a run | against a |
| --- | --- | --- | --- | --- |
| a | 18 of 18 | 0.099 | 53 | |
| b | 17 of 18 | 0.140 | 85 | 1.4 × |
| c | 18 of 18 | 0.229 | 107 | 2.3 × |
| d | 18 of 18 | 0.235 | 102 | 2.4 × |

With the engine's own command line adapter c and d cost still more (`results/normal-own-adapter.jsonl`; for example $0.15 instead of $0.07 for c on `short-log`). We gave them a leaner adapter, to judge the idea and not the adapter.

## Results, small tier

A weak model might need a plan more. It did not.

| prompt | a | b | c | d |
| --- | --- | --- | --- | --- |
| ask | 2/2, $0.003, 16 s | 2/2, $0.005, 25 s | 2/2, $0.010, 49 s | 2/2, $0.013, 64 s |
| change | 2/2, $0.009, 49 s | 2/2, $0.010, 55 s | 2/2, $0.017, 93 s | 1/2, $0.019, 96 s |
| ledger | 1/2, $0.014, 72 s | 2/2, $0.012, 65 s | 1/2, $0.015, 84 s | 2/2, $0.043, 211 s |
| long | 0/2, $0.092, 312 s | 0/2, $0.062, 289 s | 1/2, $0.071, 366 s | 0/2, $0.078, 325 s |
| parts | 2/2, $0.044, 243 s | 2/2, $0.040, 197 s | 1/2, $0.068, 347 s | 2/2, $0.038, 130 s |
| short-flag | 2/2, $0.002, 9 s | 2/2, $0.003, 19 s | 2/2, $0.006, 35 s | 2/2, $0.003, 20 s |
| short-log | 2/2, $0.002, 9 s | 2/2, $0.002, 14 s | 2/2, $0.005, 30 s | 2/2, $0.004, 27 s |
| tune-lost | 2/2, $0.022, 213 s | 2/2, $0.026, 198 s | 0/2, $0.048, 216 s | 0/2, $0.030, 222 s |
| wrong-first | 1/2, $0.007, 41 s | 0/2, $0.007, 39 s | 1/2, $0.016, 88 s | 1/2, $0.012, 69 s |

| all nine prompts | right | $ a run | s a run |
| --- | --- | --- | --- |
| a | 14 of 18 | 0.022 | 107 |
| b | 14 of 18 | 0.019 | 100 |
| c | 12 of 18 | 0.029 | 145 |
| d | 12 of 18 | 0.027 | 129 |

Where the state machines lost: `tune-lost`, 0 of 4 right, against 8 of 8 for a, b and e. The small model stopped a step early and handed on a half result. Once the critic wrote "settings.json and findings.md are absent, so the deliverables are not done" and then chose `right`, because the answer said honestly that it was not finished. More steps are more places to stop too soon.

## The hard cases, one by one

**A first guess that is wrong** (`wrong-first`, `ledger`, `tune-lost`). On the normal tier all sides came back from it, inside one call: no run of c ever took the way "this guess was wrong, choose another", and no plan of d was replaced because it failed. The agent tries, sees and turns round by itself, faster than a chart can.

**A lost session** (`tune-lost`). Each measurement counts, and the session is deleted after the tenth.

| four runs each | measurements repeated after the loss | $ a run |
| --- | --- | --- |
| a | 2, 4, 3, 4 | 0.114 |
| c | 0, 0, 0, 4 | 0.229 |
| d | 0, 4, 0, 0 | 0.298 |
| e, notes in a file | 1, 0, 0, 0 | 0.128 |

This looked like the state machine's win, and it is not. What an agent finds out *inside* a state is lost with the session; the engine keeps only what a finished state returned. c and d were saved by a log file that their first step had asked for. One sentence in the prompt does the same for 12% more than a.

**The user changes the wish** (`change`). All sides got it right on the normal tier (8 of 8). c and d cost 1.8 and 2.4 times as much. An agent in one session just takes the new message; d ends the run, writes a new plan and starts another run.

**Two or three parts side by side** (`parts`, `long`). d ran the parts at the same time and was still slower than a on the normal tier (131 s against 53 s), because each part's agent reads everything anew and a review follows. On the small tier it was the fastest for `parts` (130 s against 243 s, same cost). That is the one place where d won something.

**Asking the user** (`ask`). All asked before they deleted anything, with the same rule in the prompt.

**The critic.** In 3 of 18 runs of c on the normal tier it found something real. On `short-flag` it found a fault that our own key does not test: long `--json` output is cut off in a pipe. We looked at this afterwards on all sides:

| `short-flag`, normal tier | output whole | $ a run | s a run |
| --- | --- | --- | --- |
| a | 1 of 4 | 0.023 | 11 |
| b | 0 of 2 | 0.032 | 17 |
| d | 1 of 2 | 0.065 | 30 |
| c | 4 of 4 | 0.202 | 83 |
| f, the critic without a chart | 4 of 4 | 0.142 | 86 |

So the critic is worth having, and it does not need the chart. It is also most of the price: do not use it for everything. On the small tier it found nothing here.

## Can somebody see what is going on?

At the loss or the change a fresh reader got the user's request and what could be seen: for a and e the commands and texts on the screen, for b `plan.md`, for c and d the chart, its steps and its data. 44 readings on both tiers, 8 of them for e.

| what the reader got right | a | b | c | d |
| --- | --- | --- | --- | --- |
| at the loss, of 6 questions | 69% | 58% | 40% | 53% |
| at the change, of 5 questions | 100% | 50% | 65% | 75% |
| "What comes next?" | 6 of 9 | 3 of 8 | 8 of 9 | **10 of 10** |
| "What is being done now?" | **8 of 9** | 3 of 8 | 2 of 9 | 3 of 10 |

The two views show different things. The state machine shows **where this is going**; it does not show what happens inside the state, and that is where the work is. The screen shows what is being done, and little of what follows. Good is both: a short list of steps, and under the active one the last commands and numbers. The engine's history has one real strength: any earlier moment of a run can be opened again. We needed that ourselves.

## What a good first step looks like

Six small things: the aim; what must hold at the end; what is not known; one to three ways, each with *wrong if*, cost and risk; the one to try first; a question or none. The user's own guess is one of the ways. For a small, clear request: one way, no list. The words are in `engine/frame/Frame/prompts/Understand.md`. **Ask the user only when all three hold:** the answer changes what is done, it is not in the material, and a wrong guess costs something.

We did not see that writing this down makes results better: a, without it, was as often right. Its worth is for the reader.

## The plan as a state machine

One call can write it: 42 of 45 plans passed all checks at the first try, the others at the second. The format is small (id, goal, done, check, needs, ask, parts, next, fails). But look at what was written: 2 to 3 steps on average, and in 40 of the 42 plans each step simply goes to the next one. **The plans are lists, not state machines.** The charts add only "again", "ask" and "replan", the same each time, and that is a fixed frame.

So if steps are to be shown to users or approved by them, keep one fixed frame and make the plan **data** in it (DESIGN.md, section 4). That needs no generated chart, and changing the plan is one assignment. We did not build it.

## What to build

1. **Notes**: one sentence in the prompt of every long task. Today, no code.
2. **A critic with fresh eyes** as one more call, normal tier or better, for work where a hidden fault costs something.
3. **Only if users ask to see or approve plans**: a list of steps as data, with the last commands under the active one.
4. Not: a chart generated for each prompt.

## Limits

- **The ceiling.** On the normal tier almost everything was right, so the prompts cannot show that a plan makes results better, only that it costs more. Harder work could look different. The small tier, where runs did fail, points the same way.
- **Our longest prompt took two to five minutes.** We know nothing about work of hours or days, or work that outgrows one conversation. That is where we would look again.
- Two runs a cell (four where said) are few. Differences of one run mean nothing.
- The fixed frame and the planner's words are first versions. Better words may lower the cost, but each state's hand-over and new start stays.
- e, f and the check for cut-off output were added after we had seen results; this is said in MEASURES.md. f was tried on one prompt only.
- The readers and the judge of their answers are models, with one reading a run.
- A fault of ours: until 09:31 on the day of the runs, a new plan of d did not get the old plan's notes. The runs it touched were made again.

## Prior art

From titles and search summaries only: arxiv.org could not be reached from here, and we did not go round that. Read them before you rely on them.

- **For**: StateFlow (2403.11322) reports better results at several times less cost with a state machine written *by hand for a kind of task*, with an older model. MetaAgent (2507.22606) has a model write state machines for groups of agents, again for a *kind* of task, then used many times. Both fit our reading: the machine pays when it is reused.
- **Plan first, then change it**: Plan-and-Act (2503.09572), GoalAct (2504.16563), and work on dynamic planning (2308.06391) find that plans must be changed on the way. The plans there are text or lists.
- **Competing ways**: LATS (2310.04406) and SWE-Search (2410.20285) search a tree of tries. DARS (2503.14269) points at what that costs.
- **Safety**: a guide to plan-then-execute (2509.08646) gives a reason we did not measure: a plan fixed *before* foreign text is read cannot be bent by that text. This may be the best reason for a fixed plan.

## Should be filed (nothing was filed)

1. The command line agent adapter gives each state's outputs as a tool with that state's schema. In a conversation shared by several states the list of tools changes, and the whole conversation falls out of the prompt cache: about $0.04 a step on the normal tier.
2. The same adapter does not notice that a conversation to be resumed is gone when the error comes as a result line. The state then fails again and again instead of beginning a new conversation.
3. "Declared outputs did not change": a state whose required output happens to have the same value as an earlier state's fails on its first visit. This hits any output with a few values, such as `event`.
4. An agent state cut off by a loss begins anew with no word on what it had done. The engine could at least hand over the last lines of its progress.
5. A run cannot get a new plan or an unknown child process while it runs. A plan that changes needs a loop outside the engine.
6. The fixed prompt lines about files ("change no other file", "files that are not declared are not kept") do not fit a step that works in the user's own folder, and cannot be turned off.

## Run it again

`evals/harness/setup.sh` prepares the machine. Then `PLANNING_BUNDLE=planning-lean PLANNING_ADAPTER=lean node evals/harness/queue.mjs normal short-log,change abcd 1,2 4`; finished runs are skipped. `collect.mjs` scores again, `table.mjs <file> 2` prints the tables, `reader.mjs` asks the fresh reader, `pipe.sh` tests for cut-off output. Raw records of the runs are not in the repository.
