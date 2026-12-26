Read the variables `repo`, `diffCommand`, `commits`, `specLocation` and `specText` with `read_data`. Run `diffCommand` to see the diff; `commits` lists the commits it covers. The spec is `specText`; when that is empty, read the file at `specLocation`. Read files of `repo` for context where a hunk needs it. Change nothing in the repository.

## Brief

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words.

For scope creep, quote the spec line nearest to the behaviour, or say that no line asks for it.

## What to leave

Write the report to `report.md`: one bullet per finding, or the sentence "No findings." when there are none. It is pasted under a `## Spec` heading, so use no heading of level one or two.

Return the variable `event`: `specReported`. When the diff command cannot be run or the spec cannot be read, write no file and submit nothing.
