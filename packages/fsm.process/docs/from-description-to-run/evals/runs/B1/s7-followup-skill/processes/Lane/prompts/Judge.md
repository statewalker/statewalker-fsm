Judge every finding in `findings` yourself, by the rubric in `docs/process/merging.md` under `projectRoot`. Judge also what the earlier passes left open (`records`). The reviewer's severity is a proposal.

- A change that newly grants authority to requests that did not have it is class d. That holds even when no data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (for example, calling a handler directly instead of going through the real transport) is not evidence for the fix. Ask the reviewer to reproduce the fix through the shipped dependencies: return `event` `reproduce` with `reproduction`, what to reproduce. This is asked once per head: when `reproducedFor` is `headSha`, decide with the evidence you have.
- A "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request (`fix` true).
- A finding outside the pull request's scope is no fix of this one: after a duplicate check, file it as a new issue in the project's own tracker and return it in `newIssues` (`filed` lists those filed already).

Then decide:

- `merge`: nothing is left to fix;
- `mergeAfterFix`: fixes are needed, none of them for a critical finding; the lane merges once they are in;
- `reverify`: a critical finding needs a fix, and the fix a new review. Return it also on the last pass (`pass` equal to `maxPasses`): the check then leaves the pull request to the human;
- `needsHuman`: the pull request needs a step only the human can take; `humanStep` gives it exactly.

Read `verdict.md` if it is there, then write the verdict to it for the lane (not for `reproduce`):

```markdown
# Verdict: <pr> at <headSha>
- <finding>: <judged severity>, <reason>
  <for each fix, on lines of their own: the exact record row, then the gate line>
Decision: <merge | merge after a fix | re-verify | Waiting on human>
```

Keep the heading as shown: it ties the verdict to this pull request and this head. Each finding has its judged severity and reason; each fix has its exact record row and its `<!-- gate: ... -->` line, in the form `docs/process/merging.md` gives. `fixRecords` holds those of the earlier passes: they are kept for the record, so do not repeat them unless the finding is still open.

Return the variables:

- `event`: the decision above, or `reproduce`;
- `judged`: `[{ "finding": "…", "severity": "critical" | "high" | "belowGate", "rubricClass": "<class or empty>", "reason": "…", "fix": true | false, "record": "<the record row>", "gate": "<!-- gate: ... -->" }]`, the findings still open at this head, an empty list when none; every critical and high one has `fix` true, and every fix its `record` and `gate`, one line each, word for word as in `verdict.md` (empty strings for the others);
- `reproduction` for `reproduce`, `humanStep` for `needsHuman`;
- `newIssues`: `[{ "issue": "owner/repo#n", "title": "…" }]`, those you filed now, an empty list when none.
