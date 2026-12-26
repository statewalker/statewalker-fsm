# Issue tracker

Issues and pull requests of this project live on the tracker as `acme/notes`. Use the `gh` CLI and always name the repository: `gh issue view 42 -R acme/notes --comments`.

- A bare `#42` is an issue or a pull request: numbers are shared. Try `gh issue view`, then `gh pr view`.
- External pull requests are a request surface: yes. A PR is external when its author is neither `mara` nor `joel` (the collaborators).
- `gh issue list -R acme/notes --state open --json number,title,labels,createdAt,author,body` (the same for `gh pr list`), `gh pr diff <n>`, `gh issue edit <n> --add-label <l> --remove-label <l>`, `gh issue comment <n> --body-file <file>`, `gh issue close <n>`; `gh pr` has the same `edit`, `comment` and `close`.
