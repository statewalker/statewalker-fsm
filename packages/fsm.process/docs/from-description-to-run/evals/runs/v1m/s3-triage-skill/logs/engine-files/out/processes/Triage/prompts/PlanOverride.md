Plan the maintainer's quick override. Do not evaluate the item, verify its claim or question
anyone, and change nothing on the tracker.

Read the variables `request`, `item` and `currentRole` with `read_data`, and the file `item.json`
with `Read` when it is there. `request.targetRole` is the state role asked for, and `request.text`
holds the maintainer's words.

Return all of these variables, each one on every visit:

- `overrideCategory`: `bug` (something is broken) or `enhancement` (new feature or improvement).
  When `item.categoryRoles` holds exactly one role, return that one. Otherwise pick the one that fits
  what the item says.
- `overrideReason`: a value other than an empty string only for a move to `wontfix`.
  `alreadyImplemented` when the maintainer's words say the change already exists, `rejected` when
  they say the request will not be done. Take it from what the maintainer said, never from your own
  judgment of the item: when the words give no reason, return an empty string. For any other target
  role, return an empty string.
- `overrideExplanation`: what the maintainer's words add about that reason (where the change lives,
  why it is rejected); an empty string when they add nothing.
- `event`: `reasonMissing` when the target is `wontfix` and the request gives no reason, else
  `planned`.

When a previous visit was sent back, change only what the reason names.

Done when one category role is proposed and a wontfix reason the request gives is recorded.
