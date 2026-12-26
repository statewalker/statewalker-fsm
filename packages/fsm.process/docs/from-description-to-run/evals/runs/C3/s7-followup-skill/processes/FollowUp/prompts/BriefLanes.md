Write `lane-brief.md` from `LANE-BRIEF.md` in `briefsDir`: what every lane must know, whatever its repository. Keep its text; fill its placeholders. When it is missing, write the brief from the rules below. The brief must say:

- one lane works one repository's issues strictly in sequence, tests first (`docs/process/prevention.md` in `rootRepo`);
- the branch is restarted from `origin/main` only after its previous pull request has merged; an open pull request is never restarted over;
- the lane hands back a repository, a pull request, a head SHA and a ticket, once CI on that head is green; it never launches a reviewer or merges before the verdict;
- flakes: only failed jobs are re-run, and the flake is filed; problems outside an issue's scope become new issues;
- the shared machine: port 0, only one's own processes are stopped.

Then return `lanes`: one entry per repository of `repositories` that is ready, in `plan`'s order, with its `repository`, `layer`, `checkout` and its `issues` exactly as in `plan` and in that order. Complete each issue's `note` with what its lane must watch: a deferred bug it touches, "first publish needed" when it adds a package npm does not have.

A lane of more than `batchSize` issues is worked in sequential batches of at most `batchSize`, in this order: add a section to the brief for each such lane, `## <repository>: batches`, listing which issues each batch holds and what a later batch needs to know of an earlier one. The last batch is followed by the repository's release.
