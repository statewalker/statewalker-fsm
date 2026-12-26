Run diffCommand in repo and compare it with spec. Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words. Write one line per finding, starting with `- [missing]`, `- [scope creep]` or `- [wrong]`; with no finding, say so in one sentence. Change nothing in the repository.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review.
- `diffCommand` (a start parameter, through `read_data`): The command printing the diff.
- `commits` (a start parameter, through `read_data`): The commits under review, one per line.
- `spec` (a start parameter, through `read_data`): The spec's text; empty on the Standards axis.
- the file `report.md` (`Read` it): The axis's report: one line per finding, starting with its label in brackets, and no ## heading. It may be absent: then go on without it.

## What to produce

- Write the file `report.md`: The axis's report: one line per finding, starting with its label in brackets, and no ## heading. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `findings` through `submit_outputs`: The number of findings in report.md. A whole number.
- Return the variable `worst` through `submit_outputs`: The axis's worst issue, in a few words on one line; empty when there is no finding. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `axisReported`: The axis's report passed the check. It needs `report.md`, `findings`. The run checks: `lines(files["report.md"]).filter(l, l.startsWith("- [missing]") || l.startsWith("- [scope creep]") || l.startsWith("- [wrong]")).size() == outputs.findings && (outputs.findings == 0 || (has(outputs.worst) && trim(outputs.worst) != "")) && size(join(lines(files["report.md"]), " ").split(" ").filter(w, trim(w) != "")) < 400`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
