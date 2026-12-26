# Issue tracker

Issues live in GitHub (acme/reports). Use the `gh` CLI.

- Read: `gh issue view <number> --json number,title,body,comments,url`
- Create: `gh issue create --title <title> --body <body> --label <label>`
- Sub-issue: `gh api repos/acme/reports/issues/<parent>/sub_issues -F sub_issue_id=<id>`
- Blocked by: `gh api repos/acme/reports/issues/<number>/dependencies/blocked_by -F issue_id=<id>`
