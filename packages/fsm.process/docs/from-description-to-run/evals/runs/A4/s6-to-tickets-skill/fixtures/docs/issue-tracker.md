# Issue tracker: GitHub

Issues live on GitHub, in the repository given as the project. Use the `gh` CLI, with `-R <owner>/<name>` in
every command.

- **Read an issue**: `gh issue view <number> -R <repo> --json number,title,body,comments`.
- **List issues**: `gh issue list -R <repo> --state open --json number,title`.
- **Create an issue**: `gh issue create -R <repo> --title "…" --body-file - --label <label>`, the body on
  standard input; it prints the issue's URL, which ends with its number.
- **An issue's database id** (the two operations below need it, not the number):
  `gh api repos/<repo>/issues/<number> --jq .id`.
- **Make an issue a sub-issue of a parent**:
  `gh api -X POST repos/<repo>/issues/<parent number>/sub_issues -F sub_issue_id=<database id of the child>`.
- **Blocking relationship** (native): `gh api -X POST repos/<repo>/issues/<blocked number>/dependencies/blocked_by -F issue_id=<database id of the blocker>`.
  Read it with `gh api repos/<repo>/issues/<number>/dependencies/blocked_by --jq '.[].number'`.

Triage labels: `needs-triage`, `ready-for-agent` (an agent can take it as it is), `ready-for-human`.
