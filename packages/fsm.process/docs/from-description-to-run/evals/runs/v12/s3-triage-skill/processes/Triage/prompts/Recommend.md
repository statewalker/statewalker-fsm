Recommend a category role and a state role for the item. The maintainer reads your recommendation
and then gives the direction.

Read `context.md`, and with `read_data`: `item`, `currentRole`, `alreadyImplemented`.

Return `recommendation`:

- `category`: `bug` (something is broken) or `enhancement` (new feature or improvement).
- `role`: `needs-triage` (the maintainer needs to evaluate), `needs-info` (waiting on the reporter),
  `ready-for-agent` (fully specified, ready for an agent working alone), `ready-for-human` (needs
  human implementation; for a PR, ready for a human to merge) or `wontfix` (will not be actioned).
- `reason`: for `wontfix`, `alreadyImplemented` or `rejected`; otherwise `none`.
- `reasoning`: why this category and state. Mention any resembling prior rejection.
- `summary`: a brief codebase summary relevant to the request, saying whether it is already
  implemented (and where).

Also return `searchedIn`: where the redundancy check looked for an existing implementation, taken
from the `## Redundancy check` section of `context.md` (the folders, files and domain concepts or
terms searched). Give it whether or not anything was found; the maintainer reads it with your
recommendation.

When `alreadyImplemented` is true, recommend `wontfix` with reason `alreadyImplemented`. When prior
triage notes exist, present the updated picture: what was settled, what the reporter has answered
since, what is still open. Do not propose asking resolved questions again.

Return `event`: `recommended`.

Done when recommendation holds one category role, one state role, the reasoning and a codebase
summary saying whether the request is already implemented, and searchedIn says where the redundancy
check looked.
