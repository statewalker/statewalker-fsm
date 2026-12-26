# Issue tracker

- Issues and pull requests of `acme/shop`, read and changed with the `gh` CLI; pass `-R acme/shop` in every command. Read JSON output (`--json`) as it is: `--jq` and `--search` are not available.
- External pull requests are a request surface: triage covers them. A pull request is external when its author's `authorAssociation` is not `OWNER`, `MEMBER` or `COLLABORATOR`.
- Issues and pull requests share one numbering: a bare `#42` is the pull request of that number if there is one (`gh pr view`), else the issue (`gh issue view`).
- To check a pull request out, run `gh pr checkout <number> -R acme/shop` in a clone holding its branch (`pr-<number>`).
