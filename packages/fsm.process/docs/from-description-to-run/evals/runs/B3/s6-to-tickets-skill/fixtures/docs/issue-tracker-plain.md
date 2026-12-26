# Issue tracker: GitHub, without issue dependencies

Issues live on GitHub. Use the `gh` CLI, naming the repository in every command (`-R owner/name`).

- **Read an issue**: `gh issue view <n> -R owner/name --json number,title,body,comments`
- **Create an issue**: `gh issue create -R owner/name --title "…" --body-file <file> --label <label>`
- **Blocking**: this host has no native blocking relationship. The body's "Blocked by" section is the edge.
- **Make an issue a sub-issue**: `gh api -X POST repos/owner/name/issues/<parent n>/sub_issues -F sub_issue_id=<database id of the child>` (the id: `gh api repos/owner/name/issues/<n> --jq .id`).

Triage labels: `ready-for-agent` is `agent-ready` here.
