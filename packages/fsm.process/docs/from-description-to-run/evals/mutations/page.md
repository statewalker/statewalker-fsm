# Writing the model, on one page

You turn a written process into **one JSON file, `model.json`** (its shape: `model.types.txt`). A compiler makes the runnable library from it; you never see or write that. `node kit/check.mjs` tells you, line by line, what is missing or wrong: rely on it for every rule this page does not state.

- **roles**: every actor of the source: `person`, `agent` (with `tier`, `effort`), `system` (an outside system, with a `fake` that answers its commands). One has `starts: true`.
- **processes**: the first is the root; a child only for work done per item or at the same time (a `spawn`). `parameters` are what it starts from, a value the source fixes as `default`, anything else with an `example`. `cells` are the variables and files its steps hand on. `ends` are the ways it stops, by what the caller does next.
- **steps**: `form` (a person answers), `agent` (AI work, with a `brief`), `decision` (code, on data), `spawn` (children), `write` (code composes files), `wait` (time). Each has an imperative `description`, an `outcome` that is a fact to check in a cell, `src` (the source's words), `reads`, `writes`, and `next`: event → step, phase or end.
- **An event is one fact**, said by who sends it ("The manager approved the request."), never two joined by "or" or "and".
- **goal and acceptance** of the process, each phase, form and agent step: what it is for, and the facts that must hold, each with the step that proves it (`by`), never an agent's word for its own work. The process's are its contract: they carry every demand of the source on it.
- **loops** with no person in them have a `bound` and an `exhausted` event. Every form has one answer with `declined: true`, to an end the source names.
- **Every sentence of the source** that asks for work, a decision, a wait or an end is in the model; nothing is invented. What stays open and changes a route is a `question` with a `default`; what the model cannot say is a `departure`.
- Expressions are CEL over `vars`, `params`, `answer`, `outputs`, `files["…"]`, `children`; texts take `${<cel>}`.
- Agents reach outside systems by command (`Bash`, `uses`): draft first, act in a later step, return a record of what was done; give an outcome for "not done" too.
