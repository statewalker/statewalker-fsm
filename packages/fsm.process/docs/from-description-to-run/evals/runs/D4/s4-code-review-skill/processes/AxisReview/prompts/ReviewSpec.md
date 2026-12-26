Run diffCommand in repo and read spec. Report in findings.md: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words, with no ## heading. Return the number of findings in findingCount and the worst one, in a phrase, in worstFinding (0 and `none` when there is none).

## What to read

- `repo` (a start parameter, through `read_data`): The path of the repository under review.
- `diffCommand` (a start parameter, through `read_data`): The full diff command.
- `commits` (a start parameter, through `read_data`): The commit list.
- `spec` (a start parameter, through `read_data`): The spec's source and contents; for the spec axis.
- the file `findings.md` (`Read` it): The axis's report, under 400 words, without ## headings. It may be absent: then go on without it.

## What to produce

- Write the file `findings.md`: The axis's report, under 400 words, without ## headings. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `findingCount` through `submit_outputs`: The total of findings in the report. A whole number.
- Return the variable `worstFinding` through `submit_outputs`: The worst issue within the axis, in one phrase; none when there is no finding. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `findingsReported`: The spec reviewer's report of findings passed the check. It needs `findings.md`, `findingCount`, `worstFinding`. The run checks: `outputs.findingCount > 0 && size(normalize(files["findings.md"]).split(" ")) < 400`.
  - `cleanReported`: The spec reviewer's report of no finding passed the check. It needs `findings.md`, `findingCount`, `worstFinding`. The run checks: `outputs.findingCount == 0 && size(normalize(files["findings.md"]).split(" ")) < 400`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
