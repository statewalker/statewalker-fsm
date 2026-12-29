# Design: first step, fixed frame, plan format

What the evaluation says about these is in [README.md](README.md). Here is how they are made and why.

## 1. The first step: intent, unknowns, ways

`engine/frame/Frame/prompts/Understand.md`. One call, reading only. It gives six small things:

| what | why it is there |
| --- | --- |
| `aim`: what the user wants, one or two sentences | the only place where later changes and answers are put together |
| `done`: what must hold at the end, each so that somebody else can check it | the critic and the user can hold the result against it |
| `unknown`: what is not known and matters | it says what to look at first |
| `ways`: one to three ways or guesses at the cause, each with `wrongIf`, `cost`, `risk` | a guess without "wrong if" cannot be given up |
| `way`: the one to try now | the cheapest to prove wrong comes first, unless another is clearly more likely |
| `question` | to the user, or empty |

**The user's own guess is one guess among others.** "It needs more workers" and "it is the new fee" get the same `wrongIf` as our own ideas.

**Ask the user only when all three hold:** the answer changes what is done; it is not in the material; a wrong guess costs the user something, above all when it cannot be undone. Everything else is decided, and said at the end. Asking for approval of every plan breaks this rule.

**Small and clear requests need one way and no list.** The prompt says so.

## 2. A fixed frame

`engine/frame/`: 4 states, one chart for every prompt, nothing to generate.

```
Understand ──understood──▶ Work ──done──▶ Check ──right──▶ end
   ▲  ▲  │                 │ ▲              │
   │  │  └─ask─▶ AskUser ◀─┘ └────wrong─────┘   (twice at most, then the end with what is open)
   │  └───answered──┘      │
   └────────refuted────────┘        from every state: changed ──▶ Understand,  failed ──▶ the same state again
```

- "Replan" is no state of its own: it is `Understand` again, with what was tried and why it was wrong.
- "Answer" is no state either: `Work` gives the answer, `Check` reads it.
- `Understand` and `Work` go on in one conversation, so nothing is read twice. `Check` is a fresh one, because its worth is that it did not make the thing.
- After a loss the engine opens the run again. The state that was cut off begins anew with everything earlier states returned. What a state found *inside* its work is lost with it.

## 3. A plan made for one prompt

`engine/plan.schema.json`, `engine/planner.md`, `engine/plan.ts`. One call writes it.

```json
{ "goal": "…",
  "steps": [ { "id": "FindCause", "goal": "…", "done": "…", "check": "node --test", "needs": [], "ask": "",
               "parts": [], "next": "Repair", "fails": "replan" } ] }
```

| field | meaning |
| --- | --- |
| `goal`, `done` | what the step is for, how we know that it is done |
| `check` | a command that must exit with 0, or empty; run by code, no AI |
| `needs` | earlier steps whose notes it gets |
| `next`, `fails` | where to go; `end` and `replan` are the two ways out |
| `ask` | a question to the user before the step |
| `parts` | pieces of the step done side by side, each by an agent of its own |

**Code checks it before it runs** (`planProblems`): ids, targets, needs, no step out of reach, the good way comes to an end. Then the engine's own build checks the chart made from it. What is wrong goes back to the writer in words, three times at most.

**What the compiler adds**, so that the plan's writer need not think of it: a state for the question, a state for the command, a limit of two failures for a step and then `replan`, "again" after a lost session, a way out when the user changes the wish. A plan of 3 steps is about 40 lines of JSON; its chart is about 300. Nobody reads or writes the chart. It is data only (events tables), with no line of code.

**Replanning needs a loop outside the chart.** A run cannot get new states: its chart is fixed when it starts, and a process that is spawned must be known when its parent is built. So `machine.ts` ends the run, has a new plan written from the old one's steps and notes, and starts another run. The history of one request is then spread over several runs.

## 4. A third way, not built

Keep the fixed frame and make the plan **data** in it: `Understand` gives a list of steps, one state `Step` takes them one after the other (`vars.steps[vars.at]`), and a changed plan is a changed list. No chart is made, replanning is one assignment, and the history stays in one run. What is lost: the build's checks of the plan's own ways, and a picture of the plan as a chart. If plans are to be shown and changed by users, try this before section 3.
