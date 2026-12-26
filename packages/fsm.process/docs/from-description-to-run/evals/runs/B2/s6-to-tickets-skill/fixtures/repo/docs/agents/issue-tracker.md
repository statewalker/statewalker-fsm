# Issue tracker: GitHub

Issues live in the GitHub project `acme/shop`. Use the `gh` CLI and always name the project.

- **Read an issue**: `gh issue view <number> -R acme/shop --json number,title,state,labels,body,comments`
- **List issues**: `gh issue list -R acme/shop --state all --json number,title,body`
- **Create an issue**: `gh issue create -R acme/shop --title "…" --body-file <file> --label <label>`; it prints the issue's URL.
- **An issue's database id** (the two links below take it): `gh api repos/acme/shop/issues/<number> --jq .id`
- **Blocking edges** are native: `gh api --method POST repos/acme/shop/issues/<number>/dependencies/blocked_by -F issue_id=<database id of the blocker>`; read them with `gh api repos/acme/shop/issues/<number>/dependencies/blocked_by`.
- **Sub-issues**: `gh api --method POST repos/acme/shop/issues/<parent number>/sub_issues -F sub_issue_id=<database id of the child>`; read them with `gh api repos/acme/shop/issues/<parent number>/sub_issues`.
