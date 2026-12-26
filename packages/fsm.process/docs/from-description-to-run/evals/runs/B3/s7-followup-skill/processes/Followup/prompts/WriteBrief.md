Write the brief the lanes follow, and a note per lane.

1. Read `LANE-BRIEF.md` in the folder `skill` and write `lane-brief.md` from it: the text every lane shares, filled in for this session. Add what the template leaves out of these rules: the container is shared, so every port is 0 and a lane stops only processes it started itself, never by name; a CI flake gets only its failed jobs re-run and is reported, never a retry inside a test or an empty commit; a problem outside an issue's scope is reported, never fixed along the way; CI is waited for in a background until-loop.
2. For each lane of `lanes`, write one `note`: a line per issue, starting with its ref, then the risk to watch in it (from the issue, `deferredBugs` and `mechanics`), and `first publish needed` when the change adds a package npm does not have.

When `lane-brief.md` is already there, read it before you rewrite it. Return `briefing` with one entry per lane, and `event` `briefed`.
