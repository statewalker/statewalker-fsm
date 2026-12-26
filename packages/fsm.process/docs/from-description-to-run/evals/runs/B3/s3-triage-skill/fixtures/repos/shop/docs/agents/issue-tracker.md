# Issue tracker

- Tracker: GitHub, reached with the `gh` CLI. Always name the repository: `gh issue list -R <owner/name>`.
- Issues and pull requests share one number range. Resolve a bare `#42` with `gh pr view 42` first;
  when that finds no pull request, it is an issue: `gh issue view 42`.
- External pull requests are a request surface: **yes**.
- External means that `authorAssociation` is not `OWNER`, `MEMBER` or `COLLABORATOR`.
