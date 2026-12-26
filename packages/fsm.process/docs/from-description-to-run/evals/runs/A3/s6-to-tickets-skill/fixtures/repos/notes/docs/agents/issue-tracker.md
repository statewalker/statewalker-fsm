# Issue tracker

Issues for this project live in GitHub Issues, project `acme/notes`. Use the `gh` CLI and name the project in every command (`-R acme/notes`).

- Read an issue: `gh issue view <number> -R acme/notes --json number,title,body,labels,comments`
- List issues: `gh issue list -R acme/notes --state open --json number,title,labels`
- Create an issue: `gh issue create -R acme/notes --title "…" --body-file <file> --label <label>`. It prints the new issue's URL.
- An issue's database id (the next two operations need it): `gh api repos/acme/notes/issues/<number> --jq .id`
- Make an issue a sub-issue of a parent: `gh api --method POST repos/acme/notes/issues/<parent number>/sub_issues -F sub_issue_id=<child database id>`
- Blocking: GitHub has a native relationship. `gh api --method POST repos/acme/notes/issues/<number>/dependencies/blocked_by -F issue_id=<blocker database id>`; the same path without `--method POST` and fields lists an issue's blockers.

Triage labels: `needs-triage`, `ready-for-agent`, `ready-for-human`.
