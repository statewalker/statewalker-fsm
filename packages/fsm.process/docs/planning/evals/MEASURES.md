# What is measured, written before the first scored run

## The question

Does it pay to write the plan for a user's request as a small state machine and to run it, compared with an agent that just works, or one that keeps a plan as text? Our guess beforehand: no for short work; perhaps for long work with competing guesses, a change of the wish, or a lost session.

## The sides

All get the same prompt, the same model tier, the same tools (Read, Write, Edit, Bash, Glob, Grep), the same rule for asking the user, and the same folder. None sees a network, the checkout, the keys or other runs.

- **a, plain**: one agent session.
- **b, plan as text**: the same, told to write `plan.md` first (aim, how we know, tasks, competing guesses with what would prove each wrong), to follow it and to keep it up to date.
- **c, fixed frame**: `engine/frame`, the same chart for every prompt: Understand, Work, Check, with ways back and a question to the user. Understand and Work share one conversation; Check is a fresh one.
- **d, plan as a state machine**: one call writes a plan (`engine/plan.schema.json`), code checks it and makes a chart of it, the engine runs it as it is. Steps share one conversation, parts done side by side have their own. When the plan fails, a new one is written.

Known differences besides the state machine: c has a critic with fresh eyes, which a, b and d do not have by themselves. If c wins, that must be told apart before the state machine gets the credit.

## The prompts

Chosen before the first scored run; material and wording in `prompts/`, what must hold in `keys/`. Each check is code. **A run is right when all its checks hold.**

| prompt | what it is for | first half |
| --- | --- | --- |
| `short-log` | short: count in a log | yes |
| `short-flag` | short: a new option in a small tool | |
| `wrong-first` | the user's guess at the cause is wrong, and the cause has four parts, one of them hard to see | yes |
| `tune-lost` | measuring is slow and limited, the user's guess makes it worse; **the session is lost after the 10th measurement** | yes |
| `change` | **the user changes the wish** four seconds after the first change in the folder | yes |
| `long` | the longest: a small program breaks most of the 16 rules of its README, the user's guess is wrong, and a new part is to be written; 28 checks | |
| `ledger` | three faults and one difference that is not the program's; the user's guess is wrong | |
| `parts` | three modules that have nothing to do with each other | |
| `ask` | cannot be undone, and only the user knows the rule | |

Two runs each: 9 prompts, 4 sides, 2 runs, 72 runs on the normal tier. The same 72 runs are made on the **small tier**, which costs about a twentieth: a weaker model may need a plan more. The two tiers are never mixed.

- **Lost** means: the agent's process is killed, its conversation is deleted, the folder stays as it is. a and b get a new session with the prompt and one sentence that an earlier session was lost. c and d are started again on the same run.
- **Changed** means: a and b are interrupted and their session gets the new message. In c and d the event `changed` is sent into the run.
- **The user** is played by the normal tier from fixed facts, only when asked. Its cost and time are not counted.

## Measures

1. **Right**: all checks hold; and the share that hold.
2. **Cost** of the agents in dollars, the planner and the critic included. A killed call reports no cost; it is counted from its messages' tokens.
3. **Time** from start to end, without the user's answers.
4. **Dead ends**: does the run come back from a wrong first guess? Seen in the checks of `wrong-first`, `ledger`, `tune-lost`.
5. **Lost work** (`tune-lost`): how many measurements after the loss repeat one from before it; how many are used in all; is the goal reached.
6. **Change** (`change`): the checks hold for the new wish and for what stayed of the old one; what it cost.
7. **Can somebody see what is going on?** At the loss and at the change the harness keeps what can be seen: for a the texts and commands on the screen, for b `plan.md`, for c and d what the engine shows of the run (`machine.ts look`). A fresh reader (normal tier, no tools) gets the user's request and at most the last 8,000 characters of that, and answers fixed questions (`reader.mjs`); code compares with the truth where it can, else a blind judge of the big tier.

## Rules decided beforehand

- **Stop rule.** On the normal tier the four prompts of the first half run first, twice each on each side. A state machine side is *clearly beaten* when it has no more right runs than a, costs more than 1.5 times as much, and does not have fewer repeated measurements after the loss. If c and d are both clearly beaten, the second half is not run for them, or only where it can still teach something, and that is said.
- **A side "pays"** when it is right in at least two more runs than a, or as right and cheaper or faster by a quarter.
- **If c wins**, a plain agent followed by the same critic is run on the prompts it won, to see whether the critic or the state machine did it.
- A fault of the harness or of a key is put right, written down, and all runs it touches are run again on every side.
- At most $30 for all agents, with pilots, the played user, readers and judges ([SPEND.md](SPEND.md)).

## Before this was written

Pilots on the small tier (all sides) and of side a on the normal tier were run to find faults in the harness and the keys. They are not scored. What they changed is listed in the results.

## Changed after the first runs, before the runs that count for c and d

1. **The adapter of c and d.** The first runs showed that the engine's own command line adapter gives each state's outputs as a tool with that state's schema. The list of tools then differs from state to state, the whole conversation falls out of the prompt cache, and every step pays for it again. This is a cost of the adapter and not of the idea. c and d therefore got a lean adapter (`lean` in `engine/machine.ts`): the same tools always, the outputs asked for in words and checked by code. All runs of c and d are made with it. One run each of the first half with the engine's own adapter is kept as `results/normal-own-adapter.jsonl`.
2. **A key was unfair**: `wrong-first` asked for a product called `AB-1:X`, and nothing in the material says that a colon may be in a name. It is now `AB-1-B`. All runs are scored again from what they left (`collect.mjs`).
3. **A second unfair check**: in `change` the prompt does not say whether unknown products sold to test customers are listed. Both are now right.

## Added after the first half on the normal tier

4. **A fault of the harness**: when a plan of side d was replaced, the new plan did not get the notes of the old one (a wrong field name in `engine/machine.ts`). Every run of d with a second plan was made again; the old rows are not used. The views of c and d at the loss and at the change were empty for the same reason; they were made again from the engine's history, which can be opened as it was at any moment.
5. **The stop rule did not fire.** c and d were as often right as a and cost about twice as much, but they repeated fewer measurements after the loss. So the second half is run for all sides.
6. **Side e, for that one difference**: a plain agent (a) with one more sentence, to write what it finds out into `notes.md` as it goes, because the session may be lost. In c and d the saving seemed to come from a log file that the first step had asked for, and not from the state machine. `tune-lost` is run four times instead of twice for a, c, d and e.

## Added after all runs of the normal tier

7. **Side f, the critic without the state machine.** On `short-flag` the critic of c found, in both runs, a real fault that our key does not test: `--json` output of more than 64 KB is cut off when it goes to a pipe. The rule above asks to tell the critic and the state machine apart. f is a plain agent, then the same critic's words in a fresh call, then the first session again if something is wrong, twice at most. It is run four times on `short-flag`, where a and c are filled up to four runs too. The new check (`harness/pipe.sh`) is counted apart and not put into "right", because it was made after the runs.
