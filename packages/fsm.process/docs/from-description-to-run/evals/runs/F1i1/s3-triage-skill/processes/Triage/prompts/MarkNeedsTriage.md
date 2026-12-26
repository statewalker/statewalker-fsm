Put the issue or PR in the `request` variable in `needs-triage` on the tracker the `tracker` variable
describes: add the label string `roleLabels["needs-triage"]` and remove any other state role's label.
Leave category labels and everything else as they are, and post no comment.

Read the labels back and return `labelsNow` with all of them, and `event`: `marked`.
