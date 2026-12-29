# How your program is written: dated facts, and rules that say what is due

The host keeps one list of facts. Nothing in it is ever changed or removed. Every event is a fact, and so is every act of yours with its answer. You write only `rules.mjs`: from the facts and the time, rules derive what is due now.

```js
export const rules = [
  function askVera(facts, now) {
    return facts
      .filter((f) => f.type === "loan.asked")
      .map((f) => ({ id: `ask:${f.payload.loan}`, call: "mail.send", input: { to: "vera", kind: "please-decide" } }));
  },
  function remindVera(facts, now) {
    return facts
      .filter((f) => f.type === "did:mail.send" && f.payload.id.startsWith("ask:") && !decided(facts, f))
      .map((f) => ({ id: `remind:${f.payload.id}`, at: f.at + 2 * 864e5, call: "mail.send", input: { … } }));
  },
];
```

- A fact is `{ n, at, type, payload }`: its number in the list, when it was heard, and what it says. An event `loan.asked` is a fact of that type.
- A rule is a pure function `(facts, now)`. It gives a list of what is due: `{ id, call, input }` for an operation, or `{ id, state: { type, payload } }` to write down a fact of your own, such as a decision that must not change when more becomes known. Add `at` (ms) when it is due at a later time: it is done then, if the rule still gives it. **A rule must name what will be due later, with its `at`**, or nothing wakes the host at that time.
- Each `id` is done once, ever. It is the call's key, too. A rule may go on giving what is done already: it is left out.
- After an act the fact `{ type: "did:<operation>", payload: { id, input, answer } }` is added, refusals too.
- The host does the first thing that is due (in the order of the rules, and within a rule in the order given), adds its fact, and asks all rules anew, until nothing is due. So nothing changes between two acts except by facts. Events that come in are added in between.
- You may put helpers beside the rules (a function that says how an order stands, from the facts).
