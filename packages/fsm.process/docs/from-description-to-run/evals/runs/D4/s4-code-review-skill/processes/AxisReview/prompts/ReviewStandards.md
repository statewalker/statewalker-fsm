Run diffCommand in repo and read the files of standardsFiles there. Report in findings.md, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell of smellBaseline you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Under 400 words, with no ## heading. Return the number of findings in findingCount and the worst one, in a phrase, in worstFinding (0 and `none` when there is none).

## What to read

- `repo` (a start parameter, through `read_data`): The path of the repository under review.
- `diffCommand` (a start parameter, through `read_data`): The full diff command.
- `commits` (a start parameter, through `read_data`): The commit list.
- `standardsFiles` (a start parameter, through `read_data`): The standards files, paths in the repository; for the standards axis.
- `smellBaseline` (a start parameter, through `read_data`): The smell baseline in full; for the standards axis.
- the file `findings.md` (`Read` it): The axis's report, under 400 words, without ## headings. It may be absent: then go on without it.

## What to produce

- Write the file `findings.md`: The axis's report, under 400 words, without ## headings. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `findingCount` through `submit_outputs`: The total of findings in the report. A whole number.
- Return the variable `worstFinding` through `submit_outputs`: The worst issue within the axis, in one phrase; none when there is no finding. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `findingsReported`: The standards reviewer's report of findings passed the check. It needs `findings.md`, `findingCount`, `worstFinding`. The run checks: `outputs.findingCount > 0 && size(normalize(files["findings.md"]).split(" ")) < 400`.
  - `cleanReported`: The standards reviewer's report of no finding passed the check. It needs `findings.md`, `findingCount`, `worstFinding`. The run checks: `outputs.findingCount == 0 && size(normalize(files["findings.md"]).split(" ")) < 400`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
