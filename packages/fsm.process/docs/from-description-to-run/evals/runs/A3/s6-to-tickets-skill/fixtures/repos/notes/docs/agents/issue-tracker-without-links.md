# Issue tracker (projects without issue links)

Issues live in GitHub Issues. Use the `gh` CLI and name the project in every command (`-R <owner>/<name>`).

- Read an issue: `gh issue view <number> -R <owner>/<name> --json number,title,body,labels,comments`
- Create an issue: `gh issue create -R <owner>/<name> --title "…" --body-file <file> --label <label>`. It prints the new issue's URL.
- Blocking: these projects have no native blocking relationship. List the blocking issues in the issue's own text.
