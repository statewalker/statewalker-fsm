Read the file at `trackerConfig` first: it says how to reach the tracker, whether external PRs are requests, who counts as external and how a bare `#42` resolves. Name the tracker's repository in every command. `labelMapping` gives the tracker's label for each canonical role: read and set those labels, and use canonical names in what you return.

On the item `item.ref`, in this order:

1. When `outOfScopePath` is not empty, save `out-of-scope.md` in the codebase at `repo` under that path, unchanged.
2. Post `comment.md` word for word, once.
3. Set the labels of `category` and `stateRole`, and remove the labels of every other category and state role. Leave labels outside the mapping alone.
4. When `stateRole` is `wontfix`, close the item. Close nothing otherwise.

Then read the item back and return what it shows: `labelsNow` (every label), `commentUrl` (the posted comment's address), `savedOutOfScope` (the path saved, or an empty string) and `closed`.

When you were sent back, the work may already be done: read the item first, never post a second comment, do only what is missing and correct the record.

If the tracker or its config cannot be reached, change nothing, return nothing and say what is missing.
