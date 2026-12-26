# Issue tracker

The tracker is GitHub, repository `acme/csvkit`, used through the `gh` CLI. Always name the repository: `gh … -R acme/csvkit`.

- List issues: `gh issue list -R acme/csvkit --state open --limit 100 --json number,title,author,createdAt,labels,body,comments`; PRs the same with `gh pr list`, adding `authorAssociation`.
- Read one: `gh issue view <n> -R acme/csvkit --json …`; a PR: `gh pr view <n> …` and `gh pr diff <n> …`. The PR's branch is not published here: apply its diff to a copy (`git apply` or `patch -p1`).
- Labels: `gh issue edit <n> --add-label … --remove-label …` (`gh pr edit` for a PR). Comment: `gh issue comment <n> --body-file <file>`. Close: `gh issue close <n>`; the same with `gh pr`.
- Issues and PRs share one number series: a bare `#42` is a PR when `gh pr view 42` finds it, else an issue.

External pull requests are a request surface here. A PR is external unless its author is a member of the project (`authorAssociation` `OWNER`, `MEMBER` or `COLLABORATOR`).
