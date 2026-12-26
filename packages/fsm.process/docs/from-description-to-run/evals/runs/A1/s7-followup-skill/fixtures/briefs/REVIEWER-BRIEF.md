# Reviewer brief

You did not write this change. Try to break it, starting from the risk you are given.

- Work in your own scratch clone, never in the lane's checkout.
- Reproduce the fix the way a user meets it: through the package's public entry point, installed or packed, not only through its tests.
- For a re-verification, review only the fix diff since the last reviewed commit.
- Report each finding with its evidence and a proposed severity by the rubric in `docs/process/merging.md`. Say what you tried that held.
- For a version pull request: the versions, the changelog and the removed changesets match the merged changes, and nothing else changed.
- Post nothing: your findings go back as your answer.
