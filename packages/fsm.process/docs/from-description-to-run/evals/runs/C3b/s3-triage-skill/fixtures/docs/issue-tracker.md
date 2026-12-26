# Issue tracker

Issues and pull requests of `acme/notes` are read and changed with the `gh` command, always with `-R acme/notes`.

- Pull requests as a request surface: **yes**.
- External: any author other than the collaborators. The collaborators are `maint` and `kim`.
- Issues and pull requests share one numbering. A bare `#42` is a pull request if `gh pr view 42` finds one, otherwise an issue.

| To | Run |
| --- | --- |
| list open items | `gh issue list -R acme/notes --json number,title,author,labels,createdAt`, `gh pr list …` the same |
| read one | `gh issue view 42 -R acme/notes --json number,title,body,author,labels,comments,createdAt,state`, `gh pr view …` the same, `gh pr diff 12 -R acme/notes` |
| comment | `gh issue comment 42 -R acme/notes --body-file comment.md` (prints the comment's link) |
| change labels | `gh issue edit 42 -R acme/notes --add-label "a" --remove-label "b"` |
| close | `gh issue close 42 -R acme/notes` |

`gh pr` takes the same `comment`, `edit` and `close`. To try a pull request, apply its diff to a copy of the repository with `git apply`.
