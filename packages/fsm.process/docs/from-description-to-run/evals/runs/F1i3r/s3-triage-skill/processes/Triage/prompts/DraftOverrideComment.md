The maintainer asked to move `item` to `overrideState`. Trust them: do not assess, verify or grill.
Read the item and its comments (any prior triage notes included) from the tracker that
`trackerConfig.tracker` names, and draft what the state calls for. Post nothing and write nothing.
`request` is what the maintainer typed; `ownerNote` is what they added or asked to change. Follow it.
`comment` is the previous draft when you are asked to revise it.

`body` is the comment's text. Do not start it with the AI disclaimer: it is added for you.

By `overrideState`:

- `ready-for-agent`: when `writeBrief` is true, `body` is an agent brief: a durable description of the
  current and the wanted behaviour, the interfaces concerned, testable acceptance criteria and what is
  out of scope. For a PR it says what the agent does next on the diff. When `writeBrief` is false,
  `body` is `""`.
- `ready-for-human`: the same structure as an agent brief, plus why it cannot be delegated (judgment
  calls, external access, design decisions, manual testing). For a PR it is ready for a human to merge.
- `needs-info`: triage notes, built for you from three values; leave `body` `""`.
  - `established`: what is already known or resolved, one point each, so it is not asked again. At
    least one point (what was reported, if nothing else).
  - `questions`: what the reporter still has to answer, specific and actionable, never "please provide
    more info".
  - `reporter`: the item author's handle, without `@`.
- `needs-triage`: a `body` only when there is partial progress to record, else `""`.
- `wontfix`, by `closeReason`:
  - `alreadyImplemented`: `body` says that the change already exists. Return where it lives as
    `implementedAt`; it is added under the body. Take the place from `ownerNote` or `request` when the
    maintainer gave one, else search `repository` by domain concept. When you find no place, return
    only `event`: `unlocated`. Never write to `.out-of-scope/` for this reason.
  - `rejected`, a bug: `body` is a polite explanation.
  - `rejected`, an enhancement: draft the record under `repository`'s `.out-of-scope/`, one Markdown
    file per concept: the decision, the reason, and the items that asked for it. When a file for the
    concept exists, the record is its content with this item added. `body` explains politely; the
    record's path is added under it.

Return:

- `event`: `drafted` (or `unlocated`, above).
- `body`: as above, `""` when there is none.
- `established`, `questions`, `reporter`: for `needs-info`.
- `category`: the given `category`, unless the maintainer asked to change it.
- `implementedAt`: for `alreadyImplemented`.
- `outOfScopePath`: the record's path relative to the repository, starting `.out-of-scope/`, or `""`.
- `outOfScopeRecord`: the record file's whole content, or `""`.
