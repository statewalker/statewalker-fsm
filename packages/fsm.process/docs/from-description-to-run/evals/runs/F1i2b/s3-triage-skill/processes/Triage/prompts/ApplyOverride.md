Apply the move the maintainer confirmed, exactly as confirmed. Work on the repository
`trackerConfig.repo`, reached as `trackerConfig.access` says (with `gh`, pass `-R <repo>` to every
command). When the tracker cannot be reached, write nothing.

First read the item's labels, comments and open or closed status, so that nothing already done is
done twice. Then, in this order:

1. When `overrideScopePath` is not empty, write `overrideScopeContent` to that path under `repoDir`.
2. Give the item the labels `labels[overrideCategory]` and `labels[override.state]`, and remove every
   other category label and state label named in `labels`. Leave other labels alone.
3. When `overrideDraft` is not empty, post it verbatim as a comment.
4. When `override.state` is `wontfix`, close the item (never merge a PR). Otherwise leave it open or
   closed as it is.

Read the item back and return:

- `event`: `applied`.
- `overrideApplied`: `number`, `category` (`overrideCategory`), `state` (`override.state`), `closed`
  (true only when you closed it for `wontfix`, or it was already closed for `wontfix`); add
  `wontfixReason` (`overrideReason`) for `wontfix`, `commentUrl` when a comment was posted, and
  `outOfScopeFile` (`overrideScopePath`) when the file was written. Omit what does not apply.
- `overrideItemLabels`: the item's label strings as the tracker now shows them.
- `overridePosted`: the body of the posted comment as the tracker shows it, or an empty string.
