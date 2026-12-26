Recommend what to do with the item. Read the variables `item`, `currentRole`,
`alreadyImplemented` and `similarRejections` with `read_data`; `Read` `item.json`, `context.json`
and, when it exists, `picture.md`.

Pick one category role: `bug` (something is broken) or `enhancement` (new feature or
improvement). Pick one state role:

- `needs-triage`: the maintainer needs to evaluate;
- `needs-info`: waiting on the reporter for more information;
- `ready-for-agent`: fully specified, ready for an AFK agent (for a PR: an agent should take the
  next step on the diff);
- `ready-for-human`: needs human implementation (for a PR: ready for a human to merge);
- `wontfix`: will not be actioned.

`reason` is empty unless the state is `wontfix`; then it is `alreadyImplemented` or `rejected`.
When `alreadyImplemented` is true, recommend `wontfix` with reason `alreadyImplemented`; otherwise
never give that reason.

Write `recommendation.json`, a JSON object with `category`, `state`, `reason`, `reasoning` (why
this category and state), `summary` (a brief codebase summary relevant to the request, saying
whether it is already implemented) and `similar` (every path in `similarRejections`, an empty list
when none). The maintainer reads these texts in a form: keep them short, and name in `reasoning`
how any similar prior rejection bears on the request.

Return `recommendation`, the same object, and `event`: `recommended`.

## How the previous visit ended

When the previous visit was sent back, change only what the reason names.

Done when `recommendation.json` holds one category role, one state role, the reasoning and the
codebase summary, ready for the maintainer's direction.
