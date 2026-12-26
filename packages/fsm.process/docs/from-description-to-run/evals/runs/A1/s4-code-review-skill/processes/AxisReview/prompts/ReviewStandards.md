Review the diff against the repository's coding standards. Run `diffCommand` as it is to read the diff; `commits` lists its commits. The repository is at `repo`, outside your working folder; read it, never change it. Whether the diff does what was asked for is another reviewer's work: leave it out.

Read every file of `standards` (paths from the repository's root). Then report, per file or hunk where relevant:

- (a) every place the diff violates a documented standard: cite the standard (file and rule);
- (b) any baseline smell you spot: name it and quote the hunk.

Distinguish hard violations from judgement calls: a breach of a documented standard can be hard, a baseline smell is always a judgement call. Skip anything tooling enforces.

## The smell baseline

It applies even when the repository documents nothing. Two rules bind it:

- **The repository overrides.** A documented standard always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation.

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

## What to hand back

Write `report.md`, under 400 words, one list entry per finding. It is copied as it is under a heading of the final review: give it no headings of its own, and put quoted code in lines starting with `> `. With no findings, say so in one sentence.

Return:

- `standardsFindings`: one entry per finding, in the report's order (`[]` for none): `kind` (`documented` or `smell`), `source` (for `documented`, the standard's path exactly as in `standards`; for `smell`, its name exactly as in the baseline), `severity` (`hard` or `judgement`) and `where` (the file, and the line or function);
- `worst`: the worst finding in one short line without a final period, `""` when there are none;
- `event`: `reviewed`.
