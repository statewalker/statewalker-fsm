Read the variables `failureReason` and `target` with `read_data`.

Write `failure-report.md`: a short report for the process owner that says the run ended failed.
It holds a section `## Why the work failed` with:

- which of these happened, in these words: "the source cannot be read", "the tools cannot be run"
  (both when both did);
- the text of `failureReason`, quoted as it is.

Say only what `failureReason` says: invent no cause and no remedy.

Then write the same text to `report.md` in the folder `target` names (that folder, not your working
folder). Leave everything else in that folder as it is.

Return `reportPath`, the full path of the report you put in the target folder, and `event`:
`inputsUnusable`.

When the previous visit was sent back, change only what the reason names.

Done when the report in the target folder says why the work cannot be done.
