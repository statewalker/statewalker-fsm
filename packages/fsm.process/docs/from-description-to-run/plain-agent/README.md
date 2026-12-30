# A case led with a plain agent

One agent reads everything that was said, proposes what to write, and says when it wants to look again. One person, the **lead**, sends or changes or drops each message. **It sends nothing itself.** Why this and not a program of states: [../evals/small-guide/README.md](../evals/small-guide/README.md).

## State

- Built, with tests that call no model, and shaken with a stand-in for the model.
- **Not yet played with a real model in this form.** What did well in the test was its forerunner. Four things differ: the agent gets the whole log each time instead of keeping a conversation; it can withdraw a draft that a new message has overtaken; it is told to look at what somebody wrote last before saying that they did not answer; and the lead sees beside a draft what was said with that person (in the test they sometimes took out true sentences, because they could not see where these came from).
- Not used on a real case.

## How to use it

1. **The process folder**: `source.md`, the text. Better also `answers.json` and `plan.json`: `node ../small-guide/run.mjs ../small-guide/make-plan.ts <source.md> <folder>` asks the owner the open questions, writes the plan and checks it ($1 to $5). The questions alone often show gaps in the text.
2. **The case**, in a folder outside the repository:

```
node ../small-guide/run.mjs case.ts ~/case new <process folder> "<how it begins>" "Ada=host" "Bo=guest"
node ../small-guide/run.mjs case.ts ~/case from "Ada" "20 March would be good."
node ../small-guide/run.mjs case.ts ~/case send 1.1          you have sent it yourself
node ../small-guide/run.mjs case.ts ~/case show              when "come back" says so
```

`help` lists the rest. `page.html` in the case folder shows the same, with all that was said. It does not wake by itself: somebody has to run `show` at the time it names.

## Before a real case

- A small one, where a mistake can be put right, and a lead who knows the process and reads every draft.
- Everybody in it knows that an agent reads what they write, and agrees. Their words go to the model's provider.
- Where the folder lies, who can read it, and on which day it is deleted.
- First alongside: the lead goes on as always, and only compares what the agent proposes. Write down what it got wrong, and whether it was grave.
- **Stop** if it proposes one thing that would have been a grave mistake and that the lead only noticed by luck.

## Files

`core.ts` what follows from the log, and what the agent is asked; `page.ts` the lead's page; `case.ts` the command line. The model is called by `../small-guide/ask.ts`. The harness plays the same core: `play.ts agent <case folder> <run>` in `../evals/small-guide`.
