Read `item.md` and `context.md`, and recommend one category and one state for the item. This text is
what the maintainer decides from.

Categories: `bug`, something is broken; `enhancement`, a new feature or improvement. States:
`needs-triage`, still to be evaluated; `needs-info`, waiting on the reporter; `ready-for-agent`, fully
specified for an agent working alone; `ready-for-human`, needs a human to implement; `wontfix`, will not
be actioned. For a PR read them against the attached code: `ready-for-agent`, an agent should take the
next step on the diff; `ready-for-human`, ready for a human to merge.

When `redundancy.found` is true, recommend `wontfix` with `wontfixReason` `alreadyImplemented`.

Write `recommendation.md`:

- `## Recommendation`: the category and state;
- `## Reasoning`: why;
- `## Codebase summary`: brief, relevant to the request, saying whether it is already implemented and
  where you looked;
- `## Prior rejections`: those `context.md` names, or "None.";
- `## Updated picture`, when `item.priorNotes` is true: what is resolved, which outstanding questions the
  reporter has answered, which remain. Do not ask again what is resolved.

Return `recommendation`: `category`, `state`, `wontfixReason` (`none`, `alreadyImplemented` or
`rejected`), `reason` (for `ready-for-human`, why it can't be delegated; else one sentence) and
`questions` (for the reporter, one per line, or an empty string). Return `event`: `recommended`.
