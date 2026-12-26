# Children: per item, at once, reused steps

A child process is a sibling folder, spawned by a parent leaf. Children per item: `example/processes/Programme` (spawn, join, compose) and `Notes` (the child: its result to shared data, its failure routes), paths `programme`, `programme-missing`. Two kinds at once: `packages/fsm.process/examples/processes/Trip` (joined on `child:*`).

## Engine rules

- **A child gives its parent only how it ended**; results come back through the run's shared data.
- **A failed child fails its parent** unless the parent leaf routes `childFailed`, which arrives before any join sees the child. A child of forms and code only cannot fail. A child ending on `failed` (unrouted or routed to its end) has failed: to end with a result the parent reads, route `failed` to a leaf sending the child's own event. A child ending on `timedOut` or `checkFailed` has not: to fail its parent, route it to a leaf whose trigger returns `failed` at once (`Notes/TimedOut`), so the join never reads it as done.
- A job (`job:<key>`): a child that ended on `failed` is `done` with `outcome.status: "failed"` (`Programme`'s triggers), which a join and a `missing` list test.
- `spawns: ["Child"]` lists what a state may start; its running children are cancelled when it exits. A spawn repeating a key's parameters starts nothing, unless that child was cancelled; other parameters replace it.

## Fan-out and join

1. The parent leaf declares `"spawns": ["Notes"]` and routes its join's event and `childFailed`; the child declares the item as `parameters`; a parent's file it needs goes as a parameter holding its text, or through `ctx.shared`.
2. Its handler spawns one child per item under a key per item and round (`notes-3-r1`, redone `notes-3-r2`), the round being the state's `ctx.visit`; on a later visit (an escalation, a later step) only the items redone or without a shared result, the keys in a variable (`pending`).
3. **A child's agents see the spawning state**: the engine shows them the parent process's and the spawning state's description and outcome; the child's process `description` says its part of that outcome, and its parameters are its item and, on a redo, its previous result and the reason. Never pass a hand-written goal or context. Its prompts keep to its part.
4. The child's last leaf is a code state writing its result to the shared data, read first (an existing file is overwritten only with its current version); other values (a count) in a JSON file beside it.
5. The join watches `job:*` (keyed by spawn key, surviving rounds; `child:*` is by instance) and waits until the keys in `pending` are all `done`; a later code state (a handler) reads `ctx.shared` and builds the whole.
6. A child ending without its result while siblings succeed: the parent ends on the source's non-success end naming the missing part (`missing: ["style"]`), unless the source says to go on; with none (a person's cancel or decline end is none), a failed child's `childFailed` goes out to the root (`Programme`), another missing result `checkFailed`.
7. **When other children's work must survive a failure** (the source still hands off or reports, or children already changed an outside system): the child ends on a domain end of its own (`notDone`), its result file naming what failed and what the outside system holds, and the parent's gather and hand-off record it as failed; `childFailed` stays for crashes.

- **Different steps at once**: one child process per kind (`spawns: ["Legal", "Budget"]`, keys `legal`, `budget`); an optional branch is a child not spawned, absent from `pending`.
- **An order between children** ("the base before the add-ons"): the later child's step waits on a shared fact each earlier child writes on every exit, failure included, its status in the file name (`done/<item>--ok.json`, `done/<item>--failed.json`, listed by the trigger: code.md); the spawning handler passes each child what it waits for. An earlier child that did not finish goes to a person's form (go on or stop) only when the source names who decides, else to the source's own hold. An order you cannot carry is a `MAPPING.md` row saying why it is dropped. Paths: one forcing the wait (the earlier child slower, or stopped at a form), one where the earlier child failed.
- **Work the source gives the coordinator each time a worker hands back** (a gate, a merge, a question to a person) stays in the parent, after the join: the child ends `blocked`, what it needs in its result, and the parent spawns the rest in a later round. It sits in the child only with a `MAPPING.md` row saying why (the worker asks: the form stays in the child, the join waits).
- **Per item, one after another** ("work the items in order"): no children. A decision `Pick` reads the list and a `position` (`next` into the steps, `done` past the end); the trigger leaving the last step raises it, the one entering the loop sets 0. Outputs survive into the next item's visit, so each names its item (`Reviewed: <id>`), compared with the current one by the trigger. Data gathered per item in a loop that may stop is added to totals only when the item succeeds. An empty list goes to the source's "nothing to do" end. A path pins the first step's visits to the list's length.
- **A step several processes reuse**: its own process, spawned with `parameters`.

## Paths

- Child requests are `<instance>/<State>/<ask id>`; children are `root.1`, `root.2`… in spawn order across the run (restarts counted), a grandchild `root.1.1` (ids in `logs/check/<name>.trace.json`). Pin counts with `children`, a child's states as `root.1/<State>`.
- Parallel children: one path where they end differently, each child's end pinned with `route`; when the only different end is `childFailed`, pin the failing child and the parent's `childFailed`, nothing of its siblings (cancelled at a moment timing decides).
- A drawn `childFailed` route: a path where the child's stand-in fails (a required output unwritten, or an input it cannot read: `programme-missing`); a form-only child's route is listed untested. A child's check failing to its bound may be that path.
