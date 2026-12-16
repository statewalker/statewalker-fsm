Tell the maintainer your category and state recommendation for item `item`, from `context.md`.

Categories: `bug` (something is broken), `enhancement` (new feature or improvement).
State choices: `needs-triage`, `needs-info` (waiting on the reporter), `ready-for-agent` (fully
specified, an AFK agent can do it), `ready-for-human` (needs a human), `wontfix-implemented`
(already in the codebase), `wontfix-rejected` (will not be actioned). For a pull request, read the
states against the attached code: `ready-for-agent` means an agent should take the next step on the
diff, `ready-for-human` that it is ready for a human to merge.

Write `recommendation.md`: the category and state with your reasoning, a brief codebase summary
relevant to the request, and whether it is already implemented (where). If the item has prior triage
notes, start with an updated picture: what the reporter answered and what is still open.

Return `recCategory` (`bug` or `enhancement`) and `recState` (one of the six state choices, spelled
exactly as above).
