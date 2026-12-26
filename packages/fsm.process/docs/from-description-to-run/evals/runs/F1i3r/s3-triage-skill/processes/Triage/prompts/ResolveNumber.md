Look up the number in the `pickedNumber` variable on the tracker the `trackerConfig` variable names.
Only read the tracker; change nothing on it. Name the repository or project of `tracker` in every
command.

Resolve the number as the tracker config says (a bare `#42` may be an issue or a PR). An explicitly
named PR is resolved whoever its author is.

When the tracker has the item, return `found`: `{ "number", "kind": "issue" | "pr", "title" }`, read
from the tracker, with `event` `overrideAsked` if the `overrideState` variable holds a state, else
`itemChosen`. Return `event` `notFound` when the tracker has no item with exactly that number. Never
return a nearby or similar item instead.

If the tracker cannot be reached, submit nothing.
