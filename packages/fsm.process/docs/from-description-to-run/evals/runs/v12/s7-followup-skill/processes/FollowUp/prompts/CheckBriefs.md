Look for the two brief files the lanes and reviewers work from.

Read with `read_data`: `skillFolder`, `laneBriefTemplate`, `reviewerBrief`.

Check whether the files named by `laneBriefTemplate` and `reviewerBrief` exist in `skillFolder` and are not empty. Change nothing, and never write a replacement for a missing one.

Outputs:
- `absentBriefs` = the file names (the values of `laneBriefTemplate` or `reviewerBrief`) that are missing, `[]` when both are there
- `event` = `briefsPresent` when both files are there, else `briefsMissing`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when each of the two files is found or listed as missing.
