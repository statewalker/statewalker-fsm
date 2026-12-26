# Issue tracker: GitHub, project acme/shop

Always pass `-R acme/shop`.

- Read: `gh issue view <n> -R acme/shop --comments`; list: `gh issue list -R acme/shop --state all --json number,title,body,labels`
- Create: `gh issue create -R acme/shop --title "…" --body "…" --label "…"` (prints the issue's URL)
- An issue's database id: `gh api repos/acme/shop/issues/<n> --jq .id`
- Blocked by (native): `gh api repos/acme/shop/issues/<n>/dependencies/blocked_by -F issue_id=<blocker's id>`
- Sub-issue: `gh api repos/acme/shop/issues/<parent>/sub_issues -F sub_issue_id=<child's id>`
- Read links: the same two paths without `-F`

Triage labels: `ready-for-agent` is `agent-ready`.
