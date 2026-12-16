You are the session: judge every finding yourself, by the rubric in `docs/process/merging.md`
(`workspace`), not by the reviewer's claimed severity.

- A change that newly grants authority to requests that did not have it is class d, critical, even when no
  data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (a handler called directly instead of through
  the real transport) is not evidence for the fix: decide `reverify` and ask the reviewer to reproduce
  the fix through the shipped dependencies.
- A reviewer's "below the gate" note is high when it fails open; a cheap fail-open fix rides along in the
  same pull request.

Write `verdict.md`: each finding with its judged severity and reason; for each fix the exact record row
(`| finding | severity | fix |`) and the `<!-- gate: ... -->` line; and the decision. Set `fixes`
(`[{ id, severity, row, gateLine }]`), `decision` (`merge` when nothing needs a fix, `fixThenMerge`,
`fixThenReverify` after a critical finding, `reverify`, or `waitingOnHuman` when only a human can decide,
such as a production deploy) and `judgedPass` = `pass` (1 when missing).
