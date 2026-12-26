Read the tracker config at `trackerConfig`: it says which commands to use and whether PRs are a request surface. Name the tracker in every command (for a `gh`-like tool, `-R <tracker>`).

List every open item that carries the label `labelMapping` gives for `ready-for-agent`; include PRs when the config puts PRs in scope.

Return `readyLines`, one line per item: `#<number> <one-line summary>`, with `[PR]` or `[issue]` right after the number when PRs are in scope. Return an empty list when there is none. Change nothing on the tracker. When the tracker cannot be reached, return nothing and stop.
