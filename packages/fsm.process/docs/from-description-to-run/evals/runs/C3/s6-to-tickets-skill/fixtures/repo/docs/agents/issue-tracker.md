# Issue tracker: GitHub

Issues live in the repository the caller names; pass it to every command (`gh … -R <owner/repo>`).

- Read an issue: `gh issue view <number> -R <repo> --json title,body,comments`
- Create an issue: `gh issue create -R <repo> --title "…" --body-file <file> --label "…"`; it prints the URL
- An issue's id: `gh api repos/<repo>/issues/<number> --jq .id`
- Make an issue a sub-issue: `gh api --method POST repos/<repo>/issues/<parent number>/sub_issues -F sub_issue_id=<child id>`
- Blocking link: `gh api --method POST repos/<repo>/issues/<blocked number>/dependencies/blocked_by -F issue_id=<blocker id>`; `gh api repos/<repo>/issues/<number>/dependencies/blocked_by` lists them, and answers 404 where the repository has no such links
