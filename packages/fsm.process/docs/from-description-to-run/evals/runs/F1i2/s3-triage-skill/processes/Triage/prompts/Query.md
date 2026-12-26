Query the issue tracker and build the listing the maintainer asked for (`askedFor`). Change nothing
on the tracker: this step only reads it. Reach it with the `tracker` configuration (its `kind` and
`project`, naming the project in every command, e.g. `gh … -R <project>`). `labels` maps the
canonical roles to the tracker's label strings (a role it does not list is labelled with its
canonical name).

When `attentionAsked` is true, return exactly these three groups, in this order, empty ones too:

1. `unlabeled`: never triaged.
2. `needs-triage`: evaluation in progress.
3. `needs-info`: only those with reporter activity since the last triage notes, which therefore
   need re-evaluation.

Otherwise return the group or groups that answer `askedFor`, each named after the bucket or state
it shows.

When `tracker.pullRequestsInScope` is true, include PRs in the groups, but only external ones
(`tracker.externalAuthors` says who counts as external): a collaborator's PR in progress is not
triage work. When it is not true, list no PR.

Order each group oldest first. Give each item its `kind` (`issue` or `pr`), `number` and a one-line
`summary`. A group's `count` is the number of items in it.

Return `event`: `listed`, and `listing`: `{ "query": <what was asked for>, "groups": [{ "name",
"count", "items": [{ "kind", "number", "summary" }] }] }`. If the tracker cannot be reached,
submit nothing.
