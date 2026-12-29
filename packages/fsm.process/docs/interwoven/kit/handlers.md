# How your program is written: event handlers over a database

Write `handlers.mjs`:

```js
export const on = {
  "loan.asked": async (event, { db, call, now, later, cancelLater }) => {
    // event: { id, type, payload, at }
    const loan = db.get("loan", event.payload.loan) ?? { status: "new" };
    if (loan.status !== "new") return;
    await call("mail.send", { to: "vera", kind: "please-decide" }, `decide:${event.payload.loan}`);
    db.put("loan", event.payload.loan, { ...loan, status: "asked" });
    later(`remind:${event.payload.loan}`, now() + 2 * 864e5, "loan.remind", { loan: event.payload.loan });
  },
  "loan.remind": async (event, ctx) => { … },
};
export const jobs = { "nightly": { every: "1 day", run: async ({ db, call, now }) => { … } } }; // optional
```

- `db`: tables of rows, made on first use. `db.get(table, id)`, `db.put(table, id, row)` (the whole row; its `id` is added), `db.delete(table, id)`, `db.find(table, (row) => …)`. They are synchronous, and each write is kept at once, also when the handler fails afterwards.
- `later(id, time, type, payload)` sends an event of your own to `on[type]` at that time. The same `id` again replaces it; `cancelLater(id)` takes it back.
- Handlers run one at a time. An event whose handler throws, or during which the machine stops, is delivered again, with the same `event.id`: the handler runs again from its top.
