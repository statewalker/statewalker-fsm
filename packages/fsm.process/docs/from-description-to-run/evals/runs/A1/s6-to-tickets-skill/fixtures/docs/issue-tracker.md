# Issue tracker: GitHub

Issues live on GitHub, project `acme/library`. Use the `gh` CLI, and always name the project.

- Read an issue with its comments: `gh issue view <number> -R acme/library --comments`
- Create an issue: `gh issue create -R acme/library --title "…" --body-file <file> --label <label>`;
  it prints the new issue's URL, whose last part is its number.
- List issues: `gh issue list -R acme/library`

Native links need an issue's database id, not its number:
`gh api repos/acme/library/issues/<number> --jq .id`

- Blocked by: `gh api -X POST repos/acme/library/issues/<number>/dependencies/blocked_by -F issue_id=<database id of the blocker>`;
  read them with `gh api repos/acme/library/issues/<number>/dependencies/blocked_by`
- Make an issue a sub-issue: `gh api -X POST repos/acme/library/issues/<parent number>/sub_issues -F sub_issue_id=<database id of the child>`;
  read them with `gh api repos/acme/library/issues/<parent number>/sub_issues`

Labels: `ready-for-agent` marks an issue an agent can take.
