Name the worst issue _within each axis_ of a two-axis review. `standardsReport` and `specReport` are the two reports; each finding is a line starting with `- [`.

Judge each report by itself. Never compare the axes, and never pick a single winner across them: they are kept separate so that one does not mask the other.

Return the variables:

- `standardsWorst`: the worst finding of `standardsReport`, copied from its line as one short passage of consecutive words (the place and the problem, without the leading tag);
- `specWorst`: the same for `specReport`;
- `event`: `worstNamed`.

An axis whose count (`standardsCount`, `specCount`) is 0, or whose status is `failed` or `skipped`, has no worst issue: return an empty string for it.
