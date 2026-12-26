# Issue tracker: GitHub

Issues live in the GitHub repository `acme/ledger`. Use the `gh` CLI and name the repository in every command.

- **Read an issue**: `gh issue view <number> -R acme/ledger`, and its comments with `gh issue view <number> -R acme/ledger --comments`.
- **List issues**: `gh issue list -R acme/ledger --state all`.
- **Create an issue**: `gh issue create -R acme/ledger --title "…" --body-file <file> --label <label>`. It prints the new issue's URL.
- **Read an issue's REST id** (not its number): `gh api repos/acme/ledger/issues/<number> --jq .id`.
- **Block an issue by another** (native): `gh api repos/acme/ledger/issues/<number>/dependencies/blocked_by -X POST -F issue_id=<REST id of the blocker>`. The same path without `-X POST` lists its blockers.
- **Make an issue a sub-issue**: `gh api repos/acme/ledger/issues/<parent number>/sub_issues -X POST -F sub_issue_id=<REST id of the child>`. The same path without `-X POST` lists the sub-issues.

Triage labels: `needs-triage`, `ready-for-agent`.
