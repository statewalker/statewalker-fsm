Does the diff conform to the repository's documented coding standards?

The repository is the folder named by the variable `repo`: only read it. See the changes with the
command in `diffCommand`, run inside that folder (`cd "<repo>" && <diffCommand>`); `commits` lists the
commits it covers. The standards are the files listed in `sources`, paths inside the repository: read
each one. When the list is empty the repository documents nothing, and only the baseline below applies.

## The smell baseline

A fixed set of Fowler code smells (_Refactoring_, ch.3) that applies even when a repository documents
nothing. Two rules bind it:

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

## The report

Report, per file or hunk where relevant, (a) every place the diff violates a documented standard: cite
the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk.
Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but
baseline smells are always judgement calls, and a documented repo standard overrides the baseline.
Skip anything tooling enforces. Under 400 words.

Write it to `report.md` in Markdown. It is copied as it is under a heading of its own, so use no `#`
or `##` heading (`###` at most). When you find nothing, say so in one sentence.

Return with `submit_outputs`:

- `event`: `reviewWritten`
- `findings`: one entry per finding of the report, in its order; an empty list when there is none:
  `kind` (`violation` of a documented standard, or `smell`), `call` (`hard` or `judgement`; a smell is
  always `judgement`), `cites` (the standard's file and rule, or the smell's name), `quote` (the
  words of the diff it is about)
- `worst`: the worst of these findings, in one line; the empty string when there is none

When the previous visit was sent back, read `report.md` and change only what the reason names.
