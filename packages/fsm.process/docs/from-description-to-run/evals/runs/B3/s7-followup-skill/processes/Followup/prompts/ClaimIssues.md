Claim every issue of `lanes` for this session, in its own tracker, exactly as `docs/agents/issue-tracker.md` (under the folder `docs`) defines a claim. Name `branch` in the claim when the claim names a branch.

Before each claim, read the issue again: when somebody else holds a live claim by now, or it is closed, do not claim it; return it with `claimed` false and, in `detail`, who holds it. An issue this session already claimed is `claimed` true: do not claim it twice. Name the repository in every `gh` command (`-R <repo>`).

Return `claiming` with one entry per issue, and `event`: `claimed` when at least one is claimed, else `nothingToDo`.
