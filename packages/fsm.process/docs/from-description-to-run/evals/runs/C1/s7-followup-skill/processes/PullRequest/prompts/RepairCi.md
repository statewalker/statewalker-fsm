You are the lane of `repository`. CI is red on the head of `pullRequest`; `ci` names the failing jobs.

Follow the lane brief (`laneBrief`) and `docs/process/prevention.md`. Work in `checkout` on `branch`: find why each job fails, repair the cause, run the same checks locally, and push to the same pull request. Never retry inside a test, and never push an empty commit.

Return:
- `repairedHead`: the new head, a bare SHA;
- `repairedJobs`: the name of each failing job your push repairs;
- `filedIssues`: the issues you filed for problems outside this issue's scope, each `owner/repo#n: title`, or an empty list.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
