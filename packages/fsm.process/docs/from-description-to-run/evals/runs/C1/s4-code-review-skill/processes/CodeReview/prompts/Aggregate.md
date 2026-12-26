Read the variables `standardsReport` and `specReport` with `read_data`. An empty one means that axis has no report.

The two axes are deliberately separate, so that one does not mask the other: do not merge or rerank findings, and do not pick a single winner across axes. Treat each report on its own. The reports themselves are presented word for word by the next step; you only supply the summary's figures.

Return the variables:

- `event`: `aggregated`.
- `standardsFindings`: the total number of findings in `standardsReport`; `0` when it has none or is empty.
- `standardsWorst`: the worst issue within `standardsReport`, a short phrase on one line copied word for word from it (no line break, no words of your own); `""` when there are no findings.
- `specFindings`: the total number of findings in `specReport`; `0` when it has none or is empty.
- `specWorst`: the worst issue within `specReport`, in the same way; `""` when there are no findings.
