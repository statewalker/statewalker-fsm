Read `context.md` (and the variables `target`, `current` and `priorNotes` with `read_data`). State only what `context.md` holds.

Recommend a category (`bug`: something is broken; `enhancement`: a new feature or improvement) and a state role:
- `needs-triage`: the maintainer still needs to evaluate it;
- `needs-info`: the reporter must say more;
- `ready-for-agent`: fully specified, an AFK agent can do it (for a PR: an agent should take the next step on the diff);
- `ready-for-human`: needs a human (for a PR: ready for a human to merge);
- `wontfix`: will not be actioned (already implemented, or rejected).

Already implemented is a `wontfix`. Say whether the request needs fleshing out (grilling).

Write `recommendation.md` (read it first if it exists: `Write` refuses to replace a file it has not read):

```
Category: <bug|enhancement>
State: <state role>

## Since last triage
<only when there are prior triage notes: what the reporter answered, what is still open; do not re-ask resolved questions>

## Reasoning
<why this category and state>

## Codebase
Already implemented: <yes|no>
<a short summary of the relevant code, and where it lives when implemented>
```

Return the variables `category`, `state` (the same words as in the file) and `needsGrilling`: `true` or `false`.
