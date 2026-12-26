You are the lane of `repository`. The gate sent you its verdict on `pullRequest`: fix every finding of `verdict` whose `fix` is true.

Follow the lane brief (`laneBrief`) and `docs/process/prevention.md`: a test that fails without the fix comes first, through the production path. Work in `checkout` on `branch`, and push to the same pull request. Fix nothing the verdict does not ask for.

Return:
- `fixedHead`: the new head, a bare SHA;
- `fixedIds`: the ids of the findings you fixed;
- `filedIssues`: the issues you filed for problems outside this issue's scope, each `owner/repo#n: title`, or an empty list.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
