Resolve the `number` variable on the issue tracker, as the `tracker` variable says to query it
and to resolve a bare `#42` to an issue or a PR. Only read: change nothing on the tracker.

Return `event`:

- `requestChosen` when it is an issue, or a PR and `includePullRequests` is true. Also return
  `kind` (`issue` or `pr`) and `title`. A PR the maintainer named is triaged whoever its author is.
- `notFound` when no issue or PR has that number, or it is a PR and `includePullRequests` is
  false.
