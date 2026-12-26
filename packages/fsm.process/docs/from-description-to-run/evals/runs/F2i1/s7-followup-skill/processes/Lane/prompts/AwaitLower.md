Read `waitsFor` and `lowerRepos` with `read_data`. Wait, with a background until-loop and a long timeout, until `npm view <name>@<version> version` prints each package of `waitsFor`. On each turn look also at the version pull requests and issues of `lowerRepos`: a `Waiting on human` comment on the release you wait for means it is stuck. Change nothing.

Return the variables:

- `event`: `lowerServed` when npm serves them all, `lowerStuck` when one is held up;
- `lowerSeen`: what `npm view` printed for each, and for a stuck one the link that shows why, on one line.
