The user said the spec is at `specRequest.path`, relative to the repository at `repo`.

- If that file exists and has text, copy its text unchanged to `spec.md`, and set
  `specLoad` = `{ "round": <specRequest.round>, "status": "ok" }` and `spec` = `{ "source": "<the path>" }`.
- Otherwise write no file and set `specLoad` = `{ "round": <specRequest.round>, "status": "unreadable",
  "reason": "<path> does not exist in the repository." }` (or why it cannot be read).

`specLoad.round` must equal `specRequest.round`. Do not change the repository.
When done: `specLoad` is set.
