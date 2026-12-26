Resolve itemRef to an issue or a PR as the tracker config in the repository says; a named PR counts whoever its author is. Write item.md: body, every comment, labels, author, dates and, for a PR, the diff. Return itemKind, itemTitle, rolesFound (the canonical names of the state roles its labels map to, possibly none), category (the category role it carries, or the one its text suggests) and replied (yes when the reporter wrote after the last triage notes, else no).

## What to read

- `repo` (a start parameter, through `read_data`): The path of the project repository.
- `trackerConfig` (a start parameter, through `read_data`): The issue-tracker config, a path in the repository: the tracker, whether external PRs are in scope, who is external, how a bare #42 resolves.
- `roleLabels` (a start parameter, through `read_data`): The label string the tracker uses for each canonical role name.
- the variable `itemRef` (through `read_data`): The issue or PR to triage, as #<number>.

## What to produce

- Write the file `item.md`: The full item: body, comments, labels, author, dates and, for a PR, the diff. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `itemKind` through `submit_outputs`: Whether the item is an issue or a PR. Exactly one of `issue`, `PR`.
- Return the variable `itemTitle` through `submit_outputs`: The item's title. Plain text.
- Return the variable `rolesFound` through `submit_outputs`: The canonical state roles read from the item's labels. A JSON list of strings.
- Return the variable `category` through `submit_outputs`: The category role of the item. Exactly one of `bug`, `enhancement`.
- Return the variable `replied` through `submit_outputs`: Whether the item shows a comment of the reporter after the last triage notes. Exactly one of `yes`, `no`.
- Return the variable `event` through `submit_outputs`, one of:
  - `fetched`: The agent read the whole item. It needs `item.md`, `itemKind`, `itemTitle`, `category`, `replied`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, with its issues and pull requests. is reached with the `gh` command (Bash).
