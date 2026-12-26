# Issue tracker: GitHub

Issues live on GitHub. Use the `gh` CLI, naming the repository in every command (`-R owner/name`).

- **Read an issue**: `gh issue view <n> -R owner/name --json number,title,body,comments`
- **Create an issue**: `gh issue create -R owner/name --title "…" --body-file <file> --label <label>`; it prints the new issue's URL.
- **An issue's database id** (the two operations below take it, not the number): `gh api repos/owner/name/issues/<n> --jq .id`
- **Native blocking**: `gh api -X POST repos/owner/name/issues/<n>/dependencies/blocked_by -F issue_id=<database id of the blocking issue>`; read it with the same path and no `-X`.
- **Make an issue a sub-issue**: `gh api -X POST repos/owner/name/issues/<parent n>/sub_issues -F sub_issue_id=<database id of the child>`; read the parent with `gh api repos/owner/name/issues/<n>/parent`.

Triage labels: `ready-for-agent` is `agent-ready` here.
