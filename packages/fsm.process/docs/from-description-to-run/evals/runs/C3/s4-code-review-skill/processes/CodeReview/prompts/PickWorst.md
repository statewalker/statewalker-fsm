Two reports came back from a two-axis code review: `standardsReport` and `specReport`.
Each finding is a line starting with `- `. A report without such a line has no finding; an empty one
came from a review that was not made.

For each report on its own, pick the worst issue within that axis. The two axes are deliberately
separate: do not compare them, merge or rerank their findings, or name an overall winner.

Return the variables:

- `worstStandards`: the words of the worst finding of `standardsReport` that name the issue, copied
  as they are, on one line, without the leading `- `; `""` when it has no finding.
- `worstSpec`: the same for `specReport`.
- `event`: `worstPicked`.
