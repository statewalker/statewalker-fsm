Close the item in `target` as not to be actioned, for the reason `wontfixReason`. Write
`wontfix-comment.md`, starting with the `disclaimer` line:

- `alreadyImplemented`: point to where the change lives (the `implementation` path of `context.json`
  when it names one). Write nothing to `.out-of-scope/`.
- `rejected` with `category` `bug`: a polite explanation. Write nothing to `.out-of-scope/`.
- `rejected` with `category` `enhancement`: first write a record under `.out-of-scope/` in the
  repository at `repository`, as `out-of-scope-guide.md` says, leave it uncommitted, and link its path
  (`.out-of-scope/<file>.md`) in the comment. Return `maintainerNote` saying the link resolves only
  once that file is pushed.

With `trackerCli`, give the item the `category` label and `wontfix` (strings from `labelMapping`),
removing any other category or state label, post the comment, then close the item.

Return `writtenFiles` (the files listed before plus any you wrote, paths from the repository's root),
`appliedRoles`: `{ "category": …, "state": "wontfix" }`, `closed`: true, and `event`: `wontfix`.

Done when the item is closed with its two roles and the comment that fits the reason.

## How the previous visit ended

When it was sent back, change only what the reason names.
