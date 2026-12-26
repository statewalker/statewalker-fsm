Read `item.json`, `context.json` and, when they exist, `notes.json` and `picture.md`. Recommend one category role and one state role to the maintainer, who then gives direction. Nothing is applied now.

- Category: `bug` (something is broken) or `enhancement` (new feature or improvement).
- State: `needs-triage` (the maintainer needs to evaluate), `needs-info` (waiting on the reporter), `ready-for-agent` (fully specified, for an agent working alone), `ready-for-human` (needs a human), `wontfix` (will not be actioned). For a PR: `ready-for-agent` means an agent takes the next step on the diff, `ready-for-human` that a human can merge it.
- When `context.json` says an implementation was found, recommend `wontfix` and say where it lives.
- Surface every prior rejection it lists.
- A transition is usual from no state role, from `needs-triage`, or from `needs-info` once `reporterReplied` is `true` (the item's current roles are in `stateRoles`). From anywhere else it is unusual: flag it.

Write `recommendation.md`:

```
Category: <bug or enhancement>
State: <state role>
Already implemented: <yes, with its location exactly as in context.json | no>
Unusual transition: <from> to <to>, <why>

## Reasoning

## Codebase summary

## Where I looked
```

Leave the `Unusual transition:` line out when the transition is usual. Fill every section; `Where I looked` lists the places in `context.json`'s `searched`.

Return `recommendedCategory` and `recommendedState`, the same bare words as in the file, and `alreadyImplemented`, `true` or `false`.
