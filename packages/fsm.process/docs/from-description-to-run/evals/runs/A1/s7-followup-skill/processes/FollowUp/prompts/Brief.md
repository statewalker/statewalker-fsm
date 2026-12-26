Write `lane-brief.md` from the template at `laneBrief`. When the template cannot be read, write the brief from the inputs alone and say so in its first line.

Keep the template's rules as they are. Then add one section per lane of `lanes`, headed exactly `## <owner/name>`, holding:

- the checkout's absolute path (from `preparations`) and the branch, `sessionBranch`;
- the lane's issues in the order `lanes` gives, each as `owner/repo#n`, with its title and its note: the risk to watch;
- "first publish needed: <package>" for each of the repository's `newPackages`;
- the repository's deferred bugs and its release mechanics.

Return the variable `event`: `briefed`.
