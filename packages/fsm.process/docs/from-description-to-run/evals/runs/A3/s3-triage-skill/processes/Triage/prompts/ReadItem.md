Read item `number` of the repository `repo` with `gh`, always naming the repository. Try `gh pr view <number> -R <repo> --json number,title,author,labels,body,comments,createdAt` first: when it answers, the item is a pull request (`kind`: `pr`); otherwise `gh issue view <number> -R <repo> --json …` (`kind`: `issue`). Only read: change nothing.

`labels` maps each canonical role to the label string the tracker uses. Return:

- `title`, `kind`, `reporter` (the author's login);
- `stateLabels`: the canonical state roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) the item's labels give, all of them, `[]` when none;
- `category`: the canonical category its labels give. When they give none, or both, the one its text describes: `bug` when something is broken, `enhancement` for a new feature or improvement;
- `replied`: true when the reporter commented after the latest comment holding "## Triage Notes"; false otherwise, and without such a comment;
- `event`: `read` with at most one state role, `conflicting` with more than one, `unmatched` when the tracker says there is no item with this number (then return "" for `title` and `reporter`, `issue`, `bug`, `[]` and false for the rest).
