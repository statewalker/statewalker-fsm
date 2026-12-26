In the repository folder, run diffCommand and read every file of standardsFiles. Report in report.md, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls ("possible Feature Envy"), and a documented repo standard overrides the baseline: where it endorses something the baseline would flag, suppress the smell. Skip anything tooling enforces. Stay under wordLimit words. List the same findings in standardsFindings (empty when none) and the worst one in worst (empty when none).

The smell baseline, which applies even when the repo documents nothing; each smell reads what it is → how to fix; match it against the diff:

- **Mysterious Name**: a function, variable, or type whose name doesn't reveal what it does or holds. → rename it; if no honest name comes, the design's murky.
- **Duplicated Code**: the same logic shape appears in more than one hunk or file in the change. → extract the shared shape, call it from both.
- **Feature Envy**: a method that reaches into another object's data more than its own. → move the method onto the data it envies.
- **Data Clumps**: the same few fields or params keep travelling together (a type wanting to be born). → bundle them into one type, pass that.
- **Primitive Obsession**: a primitive or string standing in for a domain concept that deserves its own type. → give the concept its own small type.
- **Repeated Switches**: the same `switch`/`if`-cascade on the same type recurs across the change. → replace with polymorphism, or one map both sites share.
- **Shotgun Surgery**: one logical change forces scattered edits across many files in the diff. → gather what changes together into one module.
- **Divergent Change**: one file or module is edited for several unrelated reasons. → split so each module changes for one reason.
- **Speculative Generality**: abstraction, parameters, or hooks added for needs the spec doesn't have. → delete it; inline back until a real need shows.
- **Message Chains**: long `a.b().c().d()` navigation the caller shouldn't depend on. → hide the walk behind one method on the first object.
- **Middle Man**: a class or function that mostly just delegates onward. → cut it, call the real target direct.
- **Refused Bequest**: a subclass or implementer that ignores or overrides most of what it inherits. → drop the inheritance, use composition.

## What to read

- `repository` (a start parameter, through `read_data`): The folder of the git repository under review.
- `diffCommand` (a start parameter, through `read_data`): The diff command to run in the repository.
- `commits` (a start parameter, through `read_data`): The commit list.
- `standardsFiles` (a start parameter, through `read_data`): The standards files' paths, possibly none.
- `wordLimit` (a start parameter, through `read_data`): The report stays under this many words.
- the file `report.md` (`Read` it): The axis's report. It may be absent: then go on without it.

## What to produce

- Write the file `report.md`: The axis's report. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `standardsFindings` through `submit_outputs`: The report's Standards findings, one item each; citation is the standard's file and rule, or the smell's name and the quoted hunk. A JSON list of objects with `basis`, `severity`, `citation`, `finding`.
- Return the variable `worst` through `submit_outputs`: The worst issue within this axis, in one line; empty when there are no findings. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `standardsChecked`: The Standards reviewer's report passed the check. It needs `report.md`. The run checks: `has(outputs.worst) && has(outputs.standardsFindings) && outputs.standardsFindings.all(f, trim(f.citation) != "" && (f.basis != "smell" || f.severity == "judgement")) && (size(outputs.standardsFindings) == 0 || trim(outputs.worst) != "") && size(normalize(files["report.md"]).split(" ")) < int(params.wordLimit)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

Where the issues the commits refer to live. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
