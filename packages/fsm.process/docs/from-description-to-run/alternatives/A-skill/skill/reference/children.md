# Children: per item, at once, reused steps

A child process is a sibling folder, spawned by a parent table leaf (tables.md, "Fan-out"). Model: `packages/fsm.process/examples/processes/Newsletter/` (spawn per section, join in the rules, compose with a `write`, a form redoing some sections) and `NewsSection/` (the child: forms with `${}`, its result written to shared data).

## Engine rules

- **A child gives its parent only how it ended** (`children[i].end`); results come back through the run's shared data (a child's `write` with `"shared": true`, read by the parent as `shared["<path>"]` or composed by a `write`).
- **A failed child fails its parent** unless the parent leaf routes `childFailed`. A child of forms and tables only, with no agent, cannot fail. A child ending on `failed` has failed: to end with a result the parent reads, route `failed` to a leaf sending the child's own event. A child ending on `timedOut` or `checkFailed` has not failed: the join's failure rule (`children.exists(c, c.end != "published")`) catches it.
- `spawns: ["Child"]` lists what a state may start; its running children are cancelled when it exits. A spawn repeating a key starts nothing, so a later visit keys by round (`"key": "\"s-\" + item.id + \"-v\" + string(state.visit)"`) and `skipIf` skips the items already done.

## Fan-out and join

1. The parent leaf declares `spawns` and `spawn` (`forEach` a list variable, `key`, `process`, `parameters` the item and what the child's agents need, `skipIf`, `into`), and routes its join's events and `childFailed`.
2. **A child's agents see the spawning state**: the engine shows them the parent process's and the spawning state's description and outcome; the child's process `description` says its part of that outcome, and its root declares every parameter as an input (`inputs.variables`) so each agent call is shown the values. Never pass a hand-written goal or context.
3. The child's last leaf publishes its result with a `write` (`"shared": true`, path keyed by a parameter bound to the item: `"sections/" + params.id + ".md"`), declared in its `exports` (X1–X3).
4. The parent's join is its rules over `children` (`children.all(c, c.status == "done" && c.end == "published")`); a later leaf's `write` composes the whole from `shared[...]` (computed paths are fine in a `write`, never in a rule).
5. A child ending without its result while siblings succeed: the parent ends on the source's non-success end naming the missing part (a `set` of `missing`), unless the source says to go on; with none, `childFailed` goes out to the root.
6. **When other children's work must survive a failure** (the source still hands off or reports, or children already changed an outside system): the child ends on a domain end of its own (`notDone`), its result naming what failed and what the outside system holds, and the parent's gather records it; `childFailed` stays for crashes.

- **Different steps at once**: a leaf spawns one process (`spawn.process` is a name, not an expression), so one child process `Branch` with a `kind` parameter whose first leaf is a decision routing to one composite per kind, spawned over the list of kinds (`"forEach": "[\"legal\", \"budget\"]"`); an optional branch is a kind left out of the list (`filter`).
- **An order between children** ("the base before the add-ons"): spawn the later children from a leaf after the earlier ones' join, or, when they must overlap, a departure (tables.md). An order you cannot carry is a `MAPPING.md` row saying why it is dropped.
- **Work the source gives the coordinator each time a worker hands back** (a gate, a merge, a question to a person) stays in the parent, after the join: the child ends `blocked`, what it needs in its result, and the parent spawns the rest in a later round. It sits in the child only with a `MAPPING.md` row saying why.
- **Per item, one after another** ("work the items in order"): no children. A decision `Pick` reads the list and a `position` variable (`next` into the steps, `done` past the end); the rule leaving the last step raises it (`int(vars.position) + 1`), the one entering the loop sets 0. Outputs survive into the next item's visit, so each names its item, compared by the rule with the current one. Data gathered per item is added to totals only when the item succeeds. An empty list goes to the source's "nothing to do" end.
- **A step several processes reuse**: its own process, spawned with `parameters`.

The smoke path answers each child's forms for up to three children (static.mjs); the route check holds for the root only.
