# Issue tracker

Issues live in GitHub, repository acme/orders. Use the `gh` command.

- Create: `gh issue create --repo acme/orders --title ... --body ... --label ...`
- Sub-issue: `gh api repos/acme/orders/issues/<parent>/sub_issues -F sub_issue_id=<id>`
- Blocked by: `gh api repos/acme/orders/issues/<number>/dependencies/blocked_by -F issue_id=<id of the blocker>`
- An issue's id: `gh api repos/acme/orders/issues/<number>`
