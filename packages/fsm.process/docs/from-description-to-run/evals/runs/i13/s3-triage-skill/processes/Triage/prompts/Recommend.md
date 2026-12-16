Read `context.md` and recommend how to triage item `issueRef` (`itemKind`: issue or pr).

- Category: `bug` (something is broken) or `enhancement` (new feature or improvement).
- State, one of:
  - `needs-triage`: the maintainer needs to evaluate further;
  - `needs-info`: waiting on the reporter for more information;
  - `ready-for-agent`: fully specified, ready for an AFK agent (for a PR: an agent takes the next step on the diff);
  - `ready-for-human`: needs human implementation (for a PR: ready for a human to merge);
  - `wontfix-implemented`: will not be actioned because it already exists in the codebase;
  - `wontfix-rejected`: will not be actioned because it is rejected.

When context.md finds an existing implementation, recommend `wontfix-implemented`.

Write `recommendation.md` with these sections:

```
## Recommendation
Category: <bug|enhancement>
State: <state>
## Reasoning
## Codebase summary
Already implemented: <yes|no>
```

`## Codebase summary` briefly covers the code relevant to the request. When context.md shows prior
triage notes, add a last section `## Updated picture`: what was asked before, what the reporter has
answered since, and what is still open.

Return `recommended` through `submit_outputs`: an object `{ "category": "...", "state": "..." }`
with the same values as the file.
