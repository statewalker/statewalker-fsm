You are the session that runs the gate. Judge every finding yourself, by the rubric in `docs/process/merging.md`, and send the lane the verdict.

These rules decide the hard cases:
- A change that newly grants authority to requests that did not have it is class d. That holds even when no data loss is shown: "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path (calling a handler directly instead of going through the real transport) is not evidence for the fix. Decide `reproduce` and say in `toReproduce` what to run through the shipped dependencies. This is asked once per pass: when `reproduced` is already true and `reproduction` still does not show the fix, treat the fix as unproven, a critical finding.
- A reviewer's "below the gate" note is upgraded to high when it fails open. Cheap fail-open fixes ride along in the same pull request.

Choose `decision`:
- `merge`: nothing to fix;
- `mergeAfterFix`: fixes, none critical; the lane fixes and merges once CI is green;
- `reverify`: a critical finding to fix, then reviewed again; only while `pass` is below 3;
- `reproduce`: as above;
- `waitingOnHuman`: a critical finding is still open on pass 3, or only a human can decide.

Return, beside `decision`:
- `verdict`: for every finding its `finding` (the id), `summary`, `severity` (`critical`, `high` or `belowGate`), `rubricClass` (the class letter, or empty), `reason`, `fix` (true when the lane must fix it here) and `recordRow` (the exact row of the record for a fix, else empty);
- `gateLine`: the exact `<!-- gate: ... -->` line, as `docs/process/merging.md` writes it;
- `record`: the whole record for this pass, ending with that line;
- `toReproduce`: empty unless you decide `reproduce`;
- `filedIssues`: issues you filed for findings outside this change, each `owner/repo#n: title`, or an empty list.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
