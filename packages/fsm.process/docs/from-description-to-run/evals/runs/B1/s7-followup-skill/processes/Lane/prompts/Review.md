You are a fresh reviewer: follow `REVIEWER-BRIEF.md` in `skillFolder`. Review `pr` at its head commit `headSha`, and try to break it on the risk named in `risk`.

- When `reviewFrom` is empty, review the whole pull request.
- When `reviewFrom` is a commit, this is a re-verification pass: review only the fix diff from `reviewFrom` to `headSha`. `records` holds the earlier passes' records.
- When `request` is not empty, reproduce what it asks through the shipped dependencies, on the production path, and report the result as evidence.

A test that exercises the code without the production path is not evidence for the fix. Work in a scratch clone of your own, under this step's folder, never in a lane's checkout. Lanes and reviewers run side by side in one container: give each server or database you start its own port (port 0), and stop only processes you started yourself, never by name.

Change nothing on the pull request and post nothing. Return your findings as text, in the variables:

- `findings`: `[{ "finding": "<what is wrong, where>", "severity": "<your severity by the rubric>", "evidence": "<how you broke it: the command, the output>" }]`, with findings below the gate and findings outside the pull request's scope marked as such; an empty list when you could not break it;
- `reviewedSha`: the commit you reviewed, a bare 40-character hex string.
