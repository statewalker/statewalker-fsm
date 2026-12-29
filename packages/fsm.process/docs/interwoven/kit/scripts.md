# How your program is written: durable scripts

Write `scripts.mjs`: as few scripts as a good programmer would use. A script runs from its beginning to its end for as long as it takes, days or months. After a rest or a stop it runs again from its top, and the steps that are done give their kept result and are not done again.

```js
export const scripts = {
  async loan(event, step, env) {
    // event: the one that started it, { id, type, payload, at }
    const { loan } = event.payload;
    await step.do("ask", () => env.call("mail.send", { to: "vera", kind: "please-decide" }, `decide:${loan}`));
    const answer = await step.waitForEvent("decision", { type: ["loan.allowed", "loan.refused"], timeout: "2 days" });
    if (!answer) { … } // the time is over
  },
};
/** Which runs hear an event. */
export function route(event, { db, running }) {
  if (event.type === "loan.asked") return [{ script: "loan", id: event.payload.loan, start: true }];
  return [{ script: "loan", id: event.payload.loan }];
}
```

- `route` gives, for each event, the runs that get it: a script's name and an `id` of your own. With `start: true` a run is begun if there never was one of that name and id; else the event goes to the run's inbox. A run that has ended gets nothing. `running(script, id)` tells whether one is going on.
- `step.do(name, async () => value)` does something once and keeps its JSON value; what throws is tried again by the runner (10 times). The same name may be used again: steps of one name are counted in order. Everything that acts, or depends on time or on the database, belongs inside a step, or a second run through the script takes another way.
- `await step.waitForEvent(name, { type, match, timeout | until })` gives the first event of the inbox that fits, or waits for one. `type`: one or a list; `match(payload)`: optional; `timeout`: "2 days" or ms; `until`: a time in ms. It gives `{ id, type, payload, at }`, or `null` when the time is over. Events that do not fit stay in the inbox until something asks for them.
- `step.sleep(name, "3 days")`, `step.sleepUntil(name, ms)`.
- `env.call`, `env.now` as above. `env.db`: tables that all scripts and `route` share: `get(table, id)`, `put(table, id, row)`, `delete(table, id)`, `find(table, (row) => …)`; synchronous, each write kept at once. Use it inside steps.
- `env.emit(type, payload, id)`: an event of your own to `route`; the same `id` is sent only once. Use it inside a step.
- Do not run steps at the same time (`Promise.all`, `Promise.race`).
