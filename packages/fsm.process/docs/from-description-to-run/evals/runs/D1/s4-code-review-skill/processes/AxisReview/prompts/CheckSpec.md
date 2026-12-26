In the repository folder, run diffCommand and compare the diff with spec. Report in report.md: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Stay under wordLimit words. List the same findings in specFindings (empty when none) and the worst one in worst (empty when none).

## What to read

- `repository` (a start parameter, through `read_data`): The folder of the git repository under review.
- `diffCommand` (a start parameter, through `read_data`): The diff command to run in the repository.
- `commits` (a start parameter, through `read_data`): The commit list.
- `spec` (a start parameter, through `read_data`): The spec's contents; empty when there is none.
- `wordLimit` (a start parameter, through `read_data`): The report stays under this many words.
- the file `report.md` (`Read` it): The axis's report. It may be absent: then go on without it.

## What to produce

- Write the file `report.md`: The axis's report. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `specFindings` through `submit_outputs`: The report's Spec findings, one item each, with the spec line quoted. A JSON list of objects with `kind`, `specLine`, `finding`.
- Return the variable `worst` through `submit_outputs`: The worst issue within this axis, in one line; empty when there are no findings. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `specChecked`: The Spec reviewer's report passed the check. It needs `report.md`. The run checks: `has(outputs.worst) && has(outputs.specFindings) && outputs.specFindings.all(f, trim(f.specLine) != "") && (size(outputs.specFindings) == 0 || trim(outputs.worst) != "") && size(normalize(files["report.md"]).split(" ")) < int(params.wordLimit)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

Where the issues the commits refer to live. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
