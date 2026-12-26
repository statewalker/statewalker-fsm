Decide whether a handoff note is needed. Read `docs/process/handoffs.md`, "When to write a note": a note is written only when the issues can't hold what is left.

Weigh what the lists here say against what the pull requests and issues already hold. Return `event` (`noteNeeded` or `issuesHoldIt`), `noteReason` (one or two sentences) and `notePath`: the note's path in its subject's `handoffs/` folder, such as `docs/<subject>/handoffs/<date>-<name>.md`, or empty when no note is needed.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
