Interpret what the maintainer wants. Their words are `request`. When `reply` is present, it is
their later answer to the listing in `listing`: follow `reply`, and use `request` only to complete
it (a reply naming just an item keeps the state the request asked to move it to).

Change nothing on the tracker: this step only reads it. Reach it with the `tracker` configuration
(its `kind` and `project`, naming the project in every command, e.g. `gh … -R <project>`).

A bare `#42` resolves to an issue or a PR as `tracker.references` says. Look the item up, so that
`item` holds its real `kind`, `number`, `url` and `title`. A PR named explicitly counts whoever
its author is, but only when `tracker.pullRequestsInScope` is true. State roles go by their
canonical names; `labels` maps them to the tracker's label strings (a role it does not list is
labelled with its canonical name).

Return `event`, one of:

- `itemChosen`: the words name or describe exactly one issue or PR to look at or triage. Return
  `item`.
- `overrideRequested`: the words ask to move exactly one item straight to a named state. Return
  `item` and `requestedState` (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`
  or `wontfix`).
- `listAsked`: the words ask to see items. Return `attention` (true when they ask what needs the
  maintainer's attention) and `query`, a short line saying what to list (e.g. "issues ready for
  agents").
- `unclear`: no single item follows: it does not exist, several fit, it is a PR while PRs are out
  of scope, the state named is not one of the five, or the words cannot be understood. Return
  `problem`, one sentence to the maintainer saying why.
- `listingShown`: only with a `reply` that declines every item ("none", "that's all").

Never guess an item or a state. If the tracker cannot be reached, submit nothing.
