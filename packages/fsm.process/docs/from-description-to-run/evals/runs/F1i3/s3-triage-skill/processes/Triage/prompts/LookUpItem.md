Look up the number in the `number` variable on the tracker of the `tracker` parameter (`repo`,
with its CLI). Only read: change nothing on it.

Resolve the number to an issue or a pull request as the tracker does. A pull request named by the
maintainer counts whatever its author, but only when `tracker.pullRequests` is true. When the
number names nothing, or names a pull request while `tracker.pullRequests` is false, claim
`itemMissing` and omit `found`.

Otherwise return `found`: `kind`, `title`, `author` (login), `categories` and `states`. Translate
the item's labels to canonical roles with the `labels` parameter; other labels do not count. Claim
`conflictFound` when `states` holds two or more roles, else `itemFound`.
