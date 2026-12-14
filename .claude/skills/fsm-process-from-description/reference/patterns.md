# Patterns: source wording → chart

Each pattern is the chart fragment plus the code it needs (see code.md for the code's shape).

## A person fills something in / approves / chooses
A leaf with an `asks` entry; its handler opens the form; its trigger reads `form:<id>` and assigns the answer.
- approve/reject → `approval`, events `approve`, `reject`.
- pick one of N → `choice`, one event per option (the trigger returns the option's value as the event).

## A decision made from data (amount > 1000, severity, type)
A code leaf whose trigger reads the variable and returns one event per branch, every branch declared, the conditions exhaustive (M6). No handler is needed when the trigger reads only existing data; give the leaf an output variable for the decision (`route`) and assign it.

## Sent back / retried (a loop)
A transition back to an earlier state: `["Review", "reject", "Draft"]`. Pass the reason as the proposal's `facts.reason`: the engine puts it in the next visit (`ctx.previousReason`, and an agent's prompt). Give every loop an exit (M5): a limit is a code leaf counting visits (`state:visit`) or a person's choice.

## Agent work (write, analyse, classify, summarise)
A leaf with `prompts/<State>.md`, no handler, `agent.tools` listing `read_data` and every CLI tool the work needs: `Write` (and `Edit`) when it has file outputs, `Read` when it has file inputs. Its trigger checks the outputs exist. Add `["<State>", "failed", …]` where the source says what happens when the work cannot be done.

## The same steps once per item, at the same time (fan-out / fan-in)
A child process per item. The parent leaf declares `"spawns": ["Child"]`; its handler spawns one child per item under a fixed key (`section-1`, `section-2`…), passing the item as parameters; its trigger waits until `child:*` lists every item and none is `running`. A child returns its result through the run's **shared data**: its last state is a code leaf whose handler copies its result with `ctx.shared.write("<folder>/<slot>.md", content)` (the child's own files and variables do not reach the parent: `child:<instance>` gives only `{ process, status, event }`). The parent then reads `ctx.shared.read(path)` in a later code state. Route `childFailed` from the parent leaf.

## Different steps at the same time
Same as fan-out, one child process per kind of work (`spawns: ["Travel", "Stay"]`); the trigger waits for each by `process` name.

## A wait or a deadline
`after: { "2d": "reminded" }` on the waiting state (the event goes through its transitions like any other), `timeout` on a leaf (sends `timedOut`), `at` for a date held in a variable.

## A step reused by several processes
Its own process folder, spawned where needed, with `parameters`.
