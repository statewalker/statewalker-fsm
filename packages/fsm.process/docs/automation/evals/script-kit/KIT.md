# Writing an automation

Write `automation.mjs`. It runs once for each event, on a durable runner: after a restart, or after a rest, it runs again from its top, and the steps that are done give their kept result and are not done again.

```js
export default async function run(event, step, env) {
  const order = await step.do("look up", () => env.call("shop.order", { id: event.payload.order }));
  …
}
```

- `event.payload`: the event, as in `event.json`. `event.timestamp`: when it came (a Date).
- `step.do(name, [config], async () => value)`: does something once and keeps its JSON value. When the function throws, it is tried again: by default 5 more times, after 10 s, 20 s, 40 s and so on; `{ retries: { limit, delay: "10 minutes", backoff: "constant" | "linear" | "exponential" } }` changes that. An error whose `name` is `"NonRetryableError"` is not tried again. Once the tries are spent, `step.do` throws. After a restart in the middle, the function runs again. A name may be used again: the steps of one name are counted in order. Keep everything that acts, asks or depends on time or chance inside steps.
- `step.sleep(name, "3 days")`, `step.sleepUntil(name, date)`.
- `await step.waitForEvent(name, { type, timeout: "1 day" })`: the event `{ type, payload }`, or it throws when the time is over.
- `env.call(operation, input, { key })`: calls an operation of `operations.json` (`<system>.<operation>`) and gives its output. It throws an error with a `kind`: `"refused"` (the system said no, nothing happened; `code` is one of the operation's errors), `"busy"` (too many calls, nothing happened; `retryAfter` in ms), `"unknown"` (no answer: it may have happened, or not). `key` is a text of your own: an operation described as knowing a key does nothing twice under the same one. `repeat` in `operations.json` says what may be done after `"unknown"`: `safe`: call again; `key`: call again with the same key; `find`: ask the operation in `find` whether it happened first; `never`: nobody can tell.
- `env.ask(person, question)`: sends a question to a person, by their first name in small letters, and gives an id. Their answer comes as an event of that type, with the payload `{ yes, text }` (`yes` is missing when the question is no yes-or-no question). People answer only what is asked this way.
- `env.ai({ prompt, schema, tier })`: one call of an AI model, with an answer that fits the JSON schema (`tier`: `"small"` by default, or `"normal"`). Use it only to read, sort or write text.
- `env.now()`: the time in ms. Time is simulated in tests: use it, never `Date.now()`.

`node try.mjs` runs `automation.mjs` on `event.json` with the example answers of `operations.json`, and prints every call. Options, each may be given more than once: `--set <operation>=<JSON>` (another answer), `--fail <operation>` (its first call fails), `--lost <operation>` (it happens, no answer), `--down <operation>` (it never answers), `--refuse <operation>=<code>`, `--answer <person>=yes|no|<text>` (else nobody answers), `--ai <JSON>` (what the AI answers).
