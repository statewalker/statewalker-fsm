Check with gh that no pull request of the session branch is open in the repository: when one is, leave the branch as it is and return its number (#n) in blocker. Otherwise fetch in the checkout, restart the branch from origin/main and push it with --force-with-lease. Where that push is refused, merge the previous pull request's squashed head (lastMerge) into the branch instead, which adds nothing to the next diff. Return in baseSha the commit of origin/main.

## What to read

- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `branch` (a start parameter, through `read_data`): The session branch: the one branch name every lane uses in its repository.
- the variable `lastMerge` (through `read_data`): The merge commit of the lane's last merged pull request; blank before the first.
- the file `lane-brief.md` (`Read` it): The brief the lane works from.

## What to produce

- Return the variable `baseSha` through `submit_outputs`: The commit of origin/main the branch starts from. Plain text.
- Return the variable `blocker` through `submit_outputs`: The open pull request (#n) that blocks the branch; blank when none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `branchReady`: The lane's fresh branch passed the check. It needs `baseSha`. The run checks: `size(trim(outputs.baseSha)) >= 7`.
  - `branchBlocked`: The lane found a pull request open on the branch. It needs `blocker`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
