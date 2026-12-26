Read `item`, `targetState`, `maintainerWords`, `labelMapping`, `tracker`, `plan`, `briefWanted` and `requestedChanges` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub). Read the item in full; change nothing.

Return `plan`:
- the item must end with exactly one state label, that of `targetState`, and one category label: `addLabels` and `removeLabels` use the strings of `labelMapping`. While `category` is empty, leave the category labels out of both: the maintainer's answer adds the right one;
- `category`: the one its label, the item or the maintainer's words make clear, else empty;
- `unusual`: false from unlabeled to any state, from `needs-triage` to any of the other four, from `needs-info` to `needs-triage` once the reporter has replied, and for an unchanged state; true for any other move;
- `conflicting`: whether it carries several state labels; the state the maintainer named is kept;
- `closes`: true only for `wontfix`; `closedNow`: whether it is closed today; `reopen`: true only when the maintainer asked for it;
- `brief`: for `ready-for-agent`, `wanted` or `declined` as the maintainer said, else `open`; for any other target, `notApplicable`;
- `flagNote`: what is unusual, conflicting or closed, and why; never a question;
- `open`: the questions left, asked together.

When `requestedChanges` is present, start from the standing `plan`, apply what they ask to it, and keep every answer already given (`briefWanted`, the category).

Return the variable `event`, one of:

- `failed`: the item cannot be read from the tracker. Return `failure` too: what failed and what was already done.
- `detailOpen`: the target is `ready-for-agent` and the maintainer has not said whether they want an agent brief, for an issue or a PR; or the item has no category label or both, and neither the item nor the maintainer's words make the category clear.
- `planned`: the item was read and no such question is open.
