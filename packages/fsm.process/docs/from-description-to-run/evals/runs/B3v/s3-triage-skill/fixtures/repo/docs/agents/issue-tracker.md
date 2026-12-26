# Issue tracker

Issues and pull requests live on GitHub, in the repository `acme/reminders`. Use the `gh` CLI and name the repository in every command: `gh … -R acme/reminders`.

- List: `gh issue list -R acme/reminders --state open --json number,title,body,labels,author,createdAt,comments --limit 100`, and `gh pr list` with the same options plus `authorAssociation`.
- Read one: `gh issue view <n> -R acme/reminders --json number,title,body,labels,author,createdAt,state,url,comments`; a pull request with `gh pr view <n>`, its diff with `gh pr diff <n>`.
- Issues and pull requests share one numbering: a bare `#42` is a pull request when `gh pr view 42` finds it, an issue otherwise.
- Change: `gh issue edit <n> --add-label <label> --remove-label <label>`, `gh issue comment <n> --body-file <file>`, `gh issue close <n> --reason "not planned"`, `gh issue reopen <n>`; the same with `gh pr` for a pull request (its close takes no reason).
- Try a pull request: `gh pr diff <n> -R acme/reminders | git apply` in a copy of the repository.

## Pull requests as a request surface

Yes: external pull requests are triaged like issues. External means `authorAssociation` other than `OWNER`, `MEMBER` or `COLLABORATOR`.
