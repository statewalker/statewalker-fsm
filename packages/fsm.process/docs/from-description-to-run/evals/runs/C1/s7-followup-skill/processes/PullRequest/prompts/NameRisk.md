You are the session that runs the gate. Name the risk `pullRequest` carries, so that a fresh reviewer can try to break it.

Read the pull request's diff at `head`, the issue `issue`, and `riskNote`, the risk noted when the lane started. When `pass` is above 1, read only the fix diff since `lastReviewed`.

Look for these areas, as `docs/process/merging.md` defines them: identity and credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys. A version pull request always touches the release path. When none applies, use `behaviour of the change`.

Return `risk`, one or two sentences saying what could go wrong and for whom, and `riskAreas`, the areas it touches.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
