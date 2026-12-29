# The form: one parent process, parallel children, shared facts

The program is a **library of processes** for a state machine engine. One run of the parent process handles everything. The parent hears the outside, writes it down as shared facts and starts a child process for each thing with a life of its own (a customer, an order, a parcel). The children live in parallel. **They never call or message each other.** They keep in step in one way only: one change of a shared fact, and in each process it concerns a trigger that watches that fact and gives an event. Each chart makes its own transition.

```
shared/conditions.ts          the questions about shared facts, each written once, used by every process it concerns
shared/*.ts                   other shared helpers. All of shared/ and facts.ts are copied into lib/ of every process
library/<Name>/process.json        name, version, description, parameters, exports.shared: the shared files it may write
library/<Name>/process.fsm.json    the chart: states with events, transitions [from, event, to]; "" is the beginning or the end
library/<Name>/triggers/<name>.ts        one export per leaf state, named after the state: when does which event come
library/<Name>/handlers/main/<name>.ts   one export per state that does something on entry, named after the state
```

The folder `example/` holds a small whole library in this form, a restaurant with bookings: read it before you write.

**`facts.ts`** (read it): `facts(d, file)` a shared file as a map from id to what is known; `first([event, condition], …)` a trigger, the first condition that holds wins; `inOrder(…)` the same for numbered facts, the oldest one not dealt with first; `change(ctx, file, id, old => new)` one change of one fact: it is asked again when somebody else wrote in between, so of two decisions the first wins if you look at `old`; `call(ctx, name, operation, input, key)` an outside operation, done once for its key, tried again by the host until it is answered; `answered(name, answer => …)` and `allAnswered(…names)` conditions on such answers; `listen(ctx, note, children)` the parent's ear.

**Rules of the form**
1. Only the parent writes what the outside said (`said-…` files), and starts children: in `listen`. Starting a child that is there already does nothing.
2. A decision between two processes (paid or cancelled first?) is one `change` that looks at the old value and leaves it if it is already decided. Both processes then watch the fact and follow it, the loser too.
3. A trigger says what is true **now**. It is asked again at every change of what it watches, on entry of the state, and after a stop. So a child that starts late or was busy catches up by itself. But a value that was overwritten meanwhile is not seen: where each change counts, keep a list with numbers and remember the last one dealt with.
4. An event is only taken in states whose trigger names it. Think for each fact: in which states of each process can it come, and what then? If a trigger names an event that the chart has no transition for, the process fails.
5. A handler may run again after a stop: what it does must be harmless twice. Keys of calls name the act, not the moment. The input of a call must be the same then: take it from `ctx.variables`, which triggers set.
6. When a state is left, its calls that are not answered yet are given up, and children started in it are ended. A child ends by a transition to "".
7. Time: `d.reached(t)` in a trigger that watches `"clock"`, `d.now()` the time of the engine. Never `Date.now()`.
8. Variables: parameters and what triggers set. `ctx.variables.x` in handlers, `d.get("var:x")` in triggers. A handler reads shared files with `JSON.parse((await ctx.shared.read("orders.json")).content)`; triggers use `facts`.
9. A failed child sends its parent `childFailed`: the parent's leaf takes it, as in the example.
10. Choose first which things have a life of their own and become children, and for each fact who writes it. Then each chart by itself, then every fact against every state.
11. In TypeScript the types are not checked; `import` only from `../lib/…` (triggers) and `../../lib/…` (handlers), in `shared/` from `./facts.ts` and other shared files.

`node try.mjs` builds the library, prints what is wrong with it, and plays a scenario.
