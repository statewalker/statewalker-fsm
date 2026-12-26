Interpret the `request` variable: what the maintainer typed after `/triage`. The `trackerConfig`
variable says where the tracker is (`tracker`), which label string stands for each canonical role
(`labels`) and whether external pull requests are in scope (`pullRequests`). Only read the tracker;
change nothing on it. Name the repository or project of `tracker` in every command.

Return `event` as one of:

- `itemChosen`: the request names one issue or PR to look at ("Let's look at #42").
- `overrideAsked`: the request asks to move one named item to a state role ("Move #42 to
  ready-for-agent"). Return the state as `askedState`, by its canonical name (map a tracker label
  string back through `labels`). A request naming no state role is not a move.
- `listAsked`: the request asks to see items. Return `askedList`: exactly `attention` for what needs
  attention, else a short description of the list ("open items ready for agents").
- `moveUnplaced`: the request clearly asks for a direct move to a state role, but you cannot follow it
  to a single item. Return `askedState` and `problem`.

For `itemChosen` and `overrideAsked`, resolve the named item as the tracker config says (a bare
`#42` may be an issue or a PR) and return `found`: `{ "number", "kind": "issue" | "pr", "title" }`,
read from the tracker. An explicitly named PR is resolved whoever its author is. Never take a nearby
or similar item for the one named.

When any other request cannot be followed (the tracker has no such item, or you cannot tell what is
asked), return `event` `listAsked`, `askedList` `attention` and `problem`. When you cannot tell what
is asked, assume no move.

`problem` is one line saying what was not found or not understood. Leave it out when the request was
followed.

If the tracker cannot be reached, submit nothing.
