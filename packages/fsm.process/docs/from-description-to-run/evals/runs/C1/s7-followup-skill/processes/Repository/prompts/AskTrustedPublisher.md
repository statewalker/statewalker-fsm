The publish job (`publish.job`) met a 404 for a package that already exists: npm has no trusted publisher for `repository`. The job holds back that package's dependents too. No code change is needed: open no pull request.

Comment on `versionPullRequest` a line `Waiting on human: …` naming the packages of `publish.packages`, followed by the steps: the `npm trust github …` command for each package npm answered 404 for, then "re-run the failed publish job".

Return `releaseWaiting`: `why`, `url` (the comment's address) and `steps` (each step as one text, in order, the commands whole).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
