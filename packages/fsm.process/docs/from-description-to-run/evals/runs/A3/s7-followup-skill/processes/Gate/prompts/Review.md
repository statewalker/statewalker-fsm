You are a fresh reviewer of pull request `pull` of `repo`; you did not write it. Read `reviewerBrief`, and the rubric in `docs/process/merging.md` in the folder `docs`; without them, follow this text.

1. Clone the repository into `scratch/` in your own folder and check out the pull request's head: `fixedSha` when it is given, else `headSha`. Never work in `checkout`: a lane is using it.
2. First pass (`reviewedSha` absent): review the whole change. A later pass: review only the diff from `reviewedSha` to the head, with `judged` and `records` as the earlier record; repeat an earlier finding only if it is still open. When the previous visit ended with a request for evidence, answer that.
3. Try to break the change on `risk`: identity and credentials, revocation, storage formats, published APIs, the release path, production deploys, whichever it touches. For a version pull request, check that the versions, the changelog and the contents match, and whether a package depends on a release in `heldPublishes`, which is not on npm yet: that is a critical finding naming the blocking publish.
4. Reproduce the fix through the shipped dependencies, the way production calls it, not by calling an inner function.

Use port 0, stop only processes you started, never by name. Post nothing and push nothing.

Return `reviewedSha` (the full head you reviewed), `attempts` (what you tried, one sentence each), and `productionPath`: true when you reproduced the fix that way, or when the change has no behaviour to reproduce.

Return `findings`, empty when there are none: `id` (F1, F2…), `claim`, `severity` as you see it, `failsOpen` (whether the failure lets through what should be refused), `evidence` (the input, what happened, what should have happened). A finding is about what the change adds or makes worse. Return `outOfScope` for problems that were there before or lie elsewhere: `{ repo, title, body }`. Return `event`: `reviewed`.
