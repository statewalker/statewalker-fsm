Read spec and run diffCommand in repo. Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Write the report in report.md, under wordLimit words, with no `#` or `##` heading. Return each finding in findings (kind missing, scopeCreep or wrong; basis: the spec line, word for word; where: the file and hunk), [] when there is none, and the worst one in worst ("" when there is none).

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review.
- `diffCommand` (a start parameter, through `read_data`): The full diff command, run in repo.
- `commits` (a start parameter, through `read_data`): The commit list.
- `spec` (a start parameter, through `read_data`): The spec's contents; empty when there is none.
- `wordLimit` (a start parameter, through `read_data`): A report stays under this many words.
- the file `report.md` (`Read` it): The axis's report. It may be absent: then go on without it.

## What to produce

- Write the file `report.md`: The axis's report. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `findings` through `submit_outputs`: The report's findings, in its order: basis is the standard's file and rule, the smell's name, or the quoted spec line. A JSON list of objects with `kind`, `severity`, `where`, `basis`, `text`.
- Return the variable `worst` through `submit_outputs`: The worst issue within the axis, in a few words; empty when there is no finding. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `specReviewed`: The spec reviewer's report passed the check. It needs `report.md`. The run checks: `size(normalize(files["report.md"]).split(" ")) < params.wordLimit && has(outputs.findings) && has(outputs.worst) && (size(outputs.findings) == 0 || size(trim(outputs.worst)) > 0) && outputs.findings.all(f, f.kind in ["missing", "scopeCreep", "wrong"] && trim(f.basis) != "" && containsLoose(params.spec, f.basis))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
