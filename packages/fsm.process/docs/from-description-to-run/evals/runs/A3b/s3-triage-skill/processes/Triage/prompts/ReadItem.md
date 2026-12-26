Find number `item` on the tracker `repo` with the `gh` command line tool, naming the repository in every command
(`gh issue view <item> -R <repo> --json number,title,labels,author,comments,url`). Issues and pull requests share
one numbering: `gh pr view <item> -R <repo> …` tells whether it is a pull request; `issue-tracker.md` in the folder
`docs` holds what the project says about it. Change nothing on the tracker.

`labels` gives the tracker's label string for each canonical role: translate back, and return canonical names.

Return the variables:

- `event`: `read` when the item exists, `unmatched` when the tracker has no item of that number;
- `itemKind`: `issue` or `PR`;
- `title`: its title;
- `stateRoles`: the list of every state role among its labels, even when there are several (`needs-triage`,
  `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`);
- `currentCategory`: `bug` or `enhancement`; an empty string when it carries neither or both;
- `replied`: `true` when its reporter commented after the last comment holding `## Triage Notes`, `false`
  otherwise and when there are no such notes.

When `unmatched`, return `issue`, an empty title, an empty list, an empty category and `false` for the others. When
the tracker cannot be reached, stop and say so, returning nothing.
