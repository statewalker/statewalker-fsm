Read the variables `repo`, `diffCommand`, `commits` and `standards` with `read_data`. Run
`diffCommand` with Bash inside `repo` (`cd "<repo>" && <diffCommand>`), and read every file listed in
`standards`: their paths are relative to `repo`. An empty `standards` list means that only the smell
baseline below applies. Change nothing in the repository.

The brief:

> Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite
> the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk.
> Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but
> baseline smells are always judgement calls, and a documented repo standard overrides the baseline.
> Skip anything tooling enforces. Under 400 words.

## The smell baseline

Two rules bind it:

- **The repo overrides.** A documented repo standard always wins; where it endorses something the
  baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a
  hard violation. Like any standard here, skip anything tooling already enforces.

Each smell reads *what it is* → *how to fix*; match it against the diff:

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

## What to write and return

Write `report.md` in this run's folder on every round, also when there is nothing to report (say so in
one sentence). It is pasted as it is under a `## Standards` heading: start no line with `# ` or `## `
(use `###` or lower), and keep the diff's leading `+`, `-` or space on the lines you quote.

Return:

- `standardsFindings`: a list with one object per finding of the report, `[]` when there are none:
  - `kind`: `documented` or `smell`;
  - `level`: `hard` or `judgement`; always `judgement` for a `smell`;
  - `rule`: the standard's file and its rule (`CONTRIBUTING.md: no default exports`), or the smell's name;
  - `where`: the file and hunk;
  - `quote`: the lines of the diff concerned.
- `standardsWorst`: the worst of these findings in one sentence, or `""` when there are none.
- `event`: `reviewed`.

When the last round was sent back, follow the reason: read `report.md` if it exists, then write it
again and return every variable again.

If `diffCommand` cannot be run (the repository is missing, the command fails), write nothing and
return nothing.
