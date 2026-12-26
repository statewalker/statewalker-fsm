Read `comment.md`, `itemRef`, `trackerConfig`, `doneSoFar`.

Post `comment.md` on `itemRef` exactly as it is, once. Reach the tracker as `trackerConfig.tracker` says, naming the repository in every command. If you were sent back, the comment may already be there: look it up and never post it twice.

Return:

- `postedComment`: the link to the comment.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: the comment cannot be posted.
  - `commentPosted`: the comment is on the item.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
