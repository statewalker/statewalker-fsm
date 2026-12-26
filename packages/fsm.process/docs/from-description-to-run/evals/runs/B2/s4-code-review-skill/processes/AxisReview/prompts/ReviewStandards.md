Review the diff on one axis only: does the code follow this repository's documented standards?
Whether it does what was asked is another reviewer's work: leave it out.

Run `diffCommand` for the full diff; `commits` lists the commits in it. Work in `repo`, read only.
Read each file of `standards` (paths relative to `repo`); open the code around a hunk when you need it.

Report, per file or hunk where relevant:

- (a) every place the diff violates a documented standard: cite the standard (the file and the rule);
- (b) any baseline smell you spot: name it and quote the hunk.

Distinguish hard violations from judgement calls: breaches of a documented standard can be hard,
baseline smells are always judgement calls. Skip anything tooling already enforces. Keep the whole
report under 400 words.

## The smell baseline

Fowler's code smells (_Refactoring_, ch. 3). It applies even when `standards` is empty. Two rules bind it:

- **The repo overrides.** A documented repo standard always wins; where it endorses something the
  baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a
  hard violation.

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

## Return

- `standardsFindings`: a list, `[]` when there is nothing to report, each finding with
  - `title`: a few words on one line; for a smell, `possible <Name>` first ("possible Feature Envy in formatOrder")
  - `basis`: `standard` or `smell`
  - `severity`: `hard` or `judgement` (a smell: always `judgement`)
  - `source`: for a standard, its file, written as in `standards`; for a smell, `""`
  - `rule`: for a standard, the rule broken, in its words; for a smell, its name exactly as above
  - `where`: the file and hunk ("src/order.js, line 12")
  - `quote`: the lines of the hunk concerned (a smell: always; a standard: `""` when there is no one hunk)
  - `note`: what is wrong and how to fix it, in a sentence or two
- `standardsWorst`: the `title` of the worst finding, copied exactly; `""` when there is none
