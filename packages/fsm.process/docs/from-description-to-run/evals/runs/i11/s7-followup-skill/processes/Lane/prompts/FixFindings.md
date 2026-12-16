Apply the verdict (`verdict.md`) to pull request `current.pr` in the clone `checkout`: make each fix it lists, with its test, add each record row and `<!-- gate: ... -->` line as the verdict gives them, push, and wait for CI on the new head (a background until-loop).

Return `fixHeadSha` (the new head, a bare 40-character hex string) and `fixCi` (`green` or `red`).
