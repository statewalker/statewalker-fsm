The release of `repository` did not get through. How this step was entered says why; `publish` and `npm` hold what was seen. Never report it as released.

Comment on `versionPullRequest` a line `Waiting on human: …` saying what was seen, with the job's link when there is one, followed by the exact steps the human must take, numbered. When there is no version pull request, comment on the first merged issue of `results`.

Return `releaseWaiting`: `why` (one sentence), `url` (the comment's address) and `steps` (each step as one text, in order).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
