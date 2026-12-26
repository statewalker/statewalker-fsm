# Order the lanes

Read `eligibleIssues` (`read_data`), the issues that passed their check, and the project table at the path `projectsDoc` gives, in the session's root repository (`Read`). Read each issue on the tracker (`Bash`, the `gh` CLI or the session's GitHub tools) to learn whether it is a bug or a feature and which issues build on which. Only read: change nothing.

1. Group the issues by repository: one lane per repository.
2. Order the lanes by the repository's layer in the project table, lower layers first, so they merge and release first.
3. Within a lane, order the issues:
   1. bugs before features;
   2. an issue that another one builds on before that other one;
   3. by issue number.

## Outputs

- `proposedLanes`: the lanes in order, each with
  - `repository`: `owner/repo`, spelled as in its issues' references;
  - `layer`: the repository's layer in the project table, a whole number, lower for a lower layer;
  - `issues`: the lane's references, spelled as in `eligibleIssues`, in working order;
  - `kinds`: one letter per issue in the same order, `B` for a bug, `F` for a feature (for example `BBF`).
- `event`: `issuesSorted`.

Every eligible issue sits in exactly one lane, and no other issue appears.

## How the previous visit ended

When the previous lanes were sent back, change only what the reason names.

Done when every eligible issue sits in exactly one ordered lane, one lane per repository, lower layers first, each lane in the order above.
