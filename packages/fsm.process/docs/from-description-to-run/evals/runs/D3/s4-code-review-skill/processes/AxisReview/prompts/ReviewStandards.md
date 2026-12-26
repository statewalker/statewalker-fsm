Run diffCommand in repo and read each of standardsFiles there. Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any smell of smellBaseline you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Under 400 words. Write one line per finding, starting with `- [violation]` or `- [judgement]`; with no finding, say so in one sentence. Change nothing in the repository.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review.
- `diffCommand` (a start parameter, through `read_data`): The command printing the diff.
- `commits` (a start parameter, through `read_data`): The commits under review, one per line.
- `standardsFiles` (a start parameter, through `read_data`): The repository's standards files, possibly none.
- `smellBaseline` (a start parameter, through `read_data`): The code smells checked whatever the repository documents, and the rules binding them.
- the file `report.md` (`Read` it): The axis's report: one line per finding, starting with its label in brackets, and no ## heading. It may be absent: then go on without it.

## What to produce

- Write the file `report.md`: The axis's report: one line per finding, starting with its label in brackets, and no ## heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `findings` through `submit_outputs`: The number of findings in report.md. A whole number.
- Return the variable `worst` through `submit_outputs`: The axis's worst issue, in a few words on one line; empty when there is no finding. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `axisReported`: The axis's report passed the check. It needs `report.md`, `findings`. The run checks: `lines(files["report.md"]).filter(l, l.startsWith("- [violation]") || l.startsWith("- [judgement]")).size() == outputs.findings && (outputs.findings == 0 || (has(outputs.worst) && trim(outputs.worst) != "")) && size(join(lines(files["report.md"]), " ").split(" ").filter(w, trim(w) != "")) < 400`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
