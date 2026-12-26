Answer the maintainer's question in the variable `request` from the issue tracker. The document at `trackerConfig` says which tracker it is and how to query it; `labels` maps each triage role to its label there. Name the tracker's repository in every command. Change nothing in the tracker or the repository.

Write `answer.md`: a heading `# Answer`, then the answer: the count of the items it names, then one line per item, oldest first, with its reference and a one-line summary. When no item fits, say so.

Return `event`: `answered`.
