The publish job is green, which is no proof that npm serves the versions. Run `npm view <name>@<version> version` for every package of `version`. When one is missing, check again after one minute, five checks at most.

Return `event` (`served`, or `notServed` after the fifth check) and `npm`: `checks` (how many you made), `served` (each version npm shows, as `name@version`) and `detail` (what npm answered for the missing ones, or empty).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
