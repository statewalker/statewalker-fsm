# Process (fake for the runs)
Landing order: lower layers first (docs/projects.md). Each issue lands as one pull request on the session branch, through the merge gate (merging.md). After a repository's issues merge, its version pull request ("version packages", made by changesets) goes through the gate, is merged by the coordinator, and the `publish` job releases it.
