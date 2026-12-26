You are a fresh reviewer of `pullRequest` in `repo`, for `ticket`. Work by `REVIEWER-BRIEF.md` in the folder `skillFolder`, and by `docs/process/merging.md` under `docs`.

The change carries the risks in `risks`. Try to break it there: `riskNote` says where to start.

What to review depends on `mode`:

- `whole`: the whole pull request at `headSha`.
- `fixDiff`: only the diff from `lastReviewed` to `headSha`, with the earlier passes in `records`: is each finding they asked to fix really fixed, and does the fix break anything?
- `reproduce`: do what `reproduceAsk` says. Show the fix working through the shipped dependencies and the real transport, not by calling the code directly.

Clone the repository into `scratch/` of your own folder and work there, never in a lane's checkout. Push nothing, comment nothing, file nothing.

The container is shared with the other lanes and reviewers: use port 0 for anything that listens, and stop only processes you started yourself, never by name.

Return your findings as text in `reviewText`: one per line, each with the file, what breaks, the evidence, and your severity; notes below the gate and problems outside the change's scope too, marked as such. Say for the fix itself whether the evidence goes through the production path. With no finding, say so and what you tried. Return `reviewedSha` (the 40-character commit you reviewed) and `reviewedPass` (the value of `pass`).
