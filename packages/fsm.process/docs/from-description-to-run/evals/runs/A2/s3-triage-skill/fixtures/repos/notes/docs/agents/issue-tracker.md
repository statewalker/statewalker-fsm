# Issue tracker

Issues live on GitHub. Use the `gh` CLI and name the repository in every command (`-R acme/notes`).

- List: `gh issue list -R acme/notes --state open --json number,title,author,labels,createdAt,comments` (`--label <label>` to filter)
- Read: `gh issue view <number> -R acme/notes --json number,title,body,author,labels,comments,createdAt,state`
- Comment: `gh issue comment <number> -R acme/notes --body-file <file>`
- Labels: `gh issue edit <number> -R acme/notes --add-label <label> --remove-label <label>`
- Close: `gh issue close <number> -R acme/notes`

## Pull requests

Pull requests are a request surface: **yes**, external ones are triaged like issues.

- The same commands with `gh pr`; also `gh pr diff <number> -R acme/notes` and, inside a clone, `gh pr checkout <number> -R acme/notes`.
- External: the author is not a collaborator. The collaborators are `maya` (the maintainer) and `jon`.
- Issues and pull requests share one number series. Resolve a bare `#42` with `gh pr view 42`; when there is no such pull request, it is an issue.
