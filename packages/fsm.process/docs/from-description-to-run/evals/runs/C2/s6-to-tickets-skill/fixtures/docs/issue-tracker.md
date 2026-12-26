# Issue tracker: GitHub

Issues live in the repository `acme/shop`. Use the `gh` CLI, always with `-R acme/shop`.

- Read an issue with its comments: `gh issue view <number> -R acme/shop --comments`
- Create an issue: `gh issue create -R acme/shop --title "…" --body-file <file> --label <label>`; it prints the issue's URL. The identifier is the number at its end, written `#<number>`.
- Blocking is native: `gh api -X POST repos/acme/shop/issues/<number>/dependencies/blocked_by -F issue_id=<blocking issue's id>`
- Sub-issue: `gh api -X POST repos/acme/shop/issues/<parent>/sub_issues -F sub_issue_id=<new issue's id>`
- An issue's `id` (not its number): `gh api repos/acme/shop/issues/<number>`
