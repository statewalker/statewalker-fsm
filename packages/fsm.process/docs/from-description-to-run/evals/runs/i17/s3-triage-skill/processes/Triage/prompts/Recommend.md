Read `context.md` and the variables `item`, `itemType`, `currentState`, `implementedAt` and `priorRejection` with `read_data`.

Recommend one category role (`bug`: something is broken; `enhancement`: a new feature or improvement) and one state role:

- `needs-triage`: the maintainer still needs to evaluate;
- `needs-info`: waiting on the reporter for more information;
- `ready-for-agent`: fully specified, ready for an AFK agent (for a PR: an agent should take the next step on the diff);
- `ready-for-human`: needs human implementation (for a PR: ready for a human to merge);
- `wontfix`: will not be actioned, because it is already implemented (`implementedAt` is set) or rejected.

When context.md names prior triage notes, start the reasoning with the updated picture: what the reporter answered and what is still open.

Write `recommendation.md`:

```
## Recommendation
Category: <bug|enhancement>
State: <state role>
Already implemented: <yes|no>

## Reasoning
<why, including any resembling prior rejection>

## Codebase
<a brief summary of the code relevant to the request>
```

`Already implemented:` is `yes` exactly when `implementedAt` is not empty.

Return the variables `recCategory` and `recState` (the same bare words), `recReason` for `wontfix` (`implemented` or `rejected`), and `needsGrilling`: `true` when the request needs fleshing out with the maintainer before it can be briefed (open design questions, fuzzy domain terms), else `false`.
