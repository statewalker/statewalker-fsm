# Writing a frame

A **frame** is a small state machine around ordinary code. It shows what people must see: who is responsible, where somebody is asked or waited for, and what cannot be undone. Everything else is code inside a state. Write two files.

## `frame.json`

```json
{
  "process": "Loan",
  "goal": "The reader has the book, or knows why not.",
  "event": { "id": "event.id", "parameters": { "book": "string", "days": "number" } },
  "people": { "vera": { "is": "Vera, the librarian", "mail": "vera@library.example" } },
  "keeps": { "title": "string: the book's title", "why": "string: why there is no loan, for the reader" },
  "start": "Check",
  "states": {
    "Check": {
      "does": "Looks the book up and holds the wish against the rules.",
      "done": "We know whether the book may go out, and whether Vera must agree.",
      "next": { "free": "Lend", "rare": "AskVera", "notAllowed": "SayNo", "failed": "TellVera" }
    },
    "AskVera": {
      "does": "Vera decides about a rare book.",
      "done": "Vera said yes or no.",
      "asks": "vera",
      "message": "May ${params.book} (${vars.title}) go out for ${params.days} days?",
      "remind": ["2 days"],
      "late": { "after": "4 days", "to": "SayNo" },
      "next": { "yes": "Lend", "no": "SayNo" },
      "keep": "why"
    }
  },
  "ends": { "lent": "The reader has the book.", "refused": "The reader knows why not.", "stopped": "Vera has to look at it." }
}
```

- `event.parameters`: the fields of the event that the process uses, with their type.
- `keeps`: what the states hand on to each other. Strings, numbers or booleans; keep it short.
- **A state that does something** has `does`, `done` (how we know that it is done) and `next`: for each way it can turn out, a short name and the state or end that follows. Its code is in `steps.mjs`, under the state's name.
- **A state that asks a person** has `asks` and `message` too, and no code. Its `next` is `yes` and `no`, or any short names to choose from; `choices` then gives each name its words for the person: `"choices": { "billing": "a question about money" }`. `${params.x}` and `${vars.x}` put values in. `remind`: when after the question a reminder is mailed (the host does it): `["1 day", "3 days"]`, or `{ "every": "2 days" }` for as long as nobody answered. `late`: when nobody answered for so long, the run goes there. `keep`: where the person's words are kept.
- Every `next` names a state or an end.

**Few states.** Make a new state only where the responsibility goes to somebody else, somebody is asked, or something is done that cannot be undone (and what follows it). Tries, waits for a system, small checks and "look whether it happened" belong into the code of a state. Six to ten states are enough for most processes. Name a state so that the person who owns the process understands it.

## `steps.mjs`

One exported async function for each state that does something, with the state's name:

```js
export async function Check({ params, vars, event, step, env }) {
  const book = await step.do("look up", () => env.call("shelf.book", { id: params.book }));
  return { event: "free", title: book.title };
}
```

It returns `event`, one of the state's `next`, and the `keeps` it knows now. `params` are the event's fields, `vars` what earlier states kept. Each function is durable by itself, exactly as the kit says for a whole script: `step`, `env` and `event` are the ones of `KIT.md` (read it), and after a restart the function runs again from its top over its finished steps. Do not wait for people in code: that is a state. A function that throws ends the run as a fault nobody handles, so catch what can go wrong and send it on.
