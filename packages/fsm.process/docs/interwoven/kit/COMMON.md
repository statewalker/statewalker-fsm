# The world around your program

Your program runs a process for a long time, with nobody watching. It hears **events** (`events.json`: each type with an example of its payload) and acts through **operations** (`operations.json`: each with an example of its input, its answers and its refusals). `source.md` says what must happen.

- Events come one at a time. The same thing may be reported twice, late, or in another order than it happened.
- `call(operation, input, key)` does one thing outside. `key` is a text of your own that names this one act: a second call with the same key does nothing again and gives the first answer. So a call may always be repeated, if its key is the same.
- A refusal is an answer: `{ ok: false, code }`. Look at `ok` where an operation can refuse.
- When a system is busy, or its answer is lost, `call` throws. Do not catch that: the host tries again by itself, after 10 seconds, 20 seconds, 40 seconds and so on.
- The machine may stop at any moment, also in the middle of your code. What was kept is still there afterwards, and the host goes on as the kit below says.
- `now()` is the time in ms. Time is simulated: use it, never `Date`'s own clock, and no `setTimeout`. No network, no files. Everything must be plain JavaScript (Node 22, ES modules), in the files named below, with no imports from elsewhere.
- All of the process is one program: it handles many customers, orders, members or motions at the same time.

`node try.mjs` plays a scenario against your program and prints what happened, with the time of each event and each operation. `node try.mjs examples/1.json` plays a file; write more of them in `examples/` as you need. Its options: `--dump` also prints what your program keeps at the end. `--until "5 days"` stops there. A scenario is `{ events: [{ at, type, payload }], plan, faults }`: `at` is a time after the beginning ("2 hours", or ms). `plan` (only where the examples have one) says how the outside systems behave. `faults` is a list of `{ op, nth, play }`: at the nth call of that operation, `play` is `busy`, `lost` (it was done, but no answer comes) or `stop` (it was done, and the machine stops there).
