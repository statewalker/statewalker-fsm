Read the standardsFiles in repo and run diffCommand there. Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any smell of smellBaseline you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Write the report in report.md, under wordLimit words, with no `#` or `##` heading. Return each finding in findings (kind documented or smell; basis: the file and rule, or the smell's name; where: the file and hunk), [] when there is none, and the worst one in worst ("" when there is none).

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review.
- `diffCommand` (a start parameter, through `read_data`): The full diff command, run in repo.
- `commits` (a start parameter, through `read_data`): The commit list.
- `standardsFiles` (a start parameter, through `read_data`): The files documenting the repository's standards, possibly none.
- `smellBaseline` (a start parameter, through `read_data`): The smell baseline, in full, with its two binding rules.
- `wordLimit` (a start parameter, through `read_data`): A report stays under this many words.
- the file `report.md` (`Read` it): The axis's report. It may be absent: then go on without it.

## What to produce

- Write the file `report.md`: The axis's report. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `findings` through `submit_outputs`: The report's findings, in its order: basis is the standard's file and rule, the smell's name, or the quoted spec line. A JSON list of objects with `kind`, `severity`, `where`, `basis`, `text`.
- Return the variable `worst` through `submit_outputs`: The worst issue within the axis, in a few words; empty when there is no finding. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `standardsReviewed`: The standards reviewer's report passed the check. It needs `report.md`. The run checks: `size(normalize(files["report.md"]).split(" ")) < params.wordLimit && has(outputs.findings) && has(outputs.worst) && (size(outputs.findings) == 0 || size(trim(outputs.worst)) > 0) && outputs.findings.all(f, f.kind in ["documented", "smell"] && trim(f.basis) != "" && (f.kind != "smell" || f.severity == "judgement"))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
