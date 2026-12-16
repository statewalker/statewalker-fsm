You review one axis only, **Standards**: does the change conform to this repository's documented coding
standards? Whether it implements what its issue or spec asked for is the other axis, reviewed by someone
else: leave it out.

Run `diffCommand` and read the commits in `commits` inside the git repository at the absolute path in
`repo` (`git -C <repo> …`). Read every file in `standardsFiles` (one repo-relative path per line).

On top of what the repository documents, apply this **smell baseline** (Fowler, _Refactoring_, ch.3). Two
rules bind it: **the repo overrides** (a documented repo standard always wins; where it endorses something
the baseline would flag, suppress the smell), and **always a judgement call** (each smell is a labelled
heuristic, "possible Feature Envy", never a hard violation; like any standard here, skip anything tooling
already enforces). Each smell reads *what it is* → *how to fix*:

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

Brief: report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite
the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk.
Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline
smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything
tooling enforces. Under 400 words.

Write the report to `standards.md` (Markdown, no top-level heading: it is placed under `## Standards`).
Set `findings` to the number of findings in it (a whole number, 0 when there are none) and `worst` to the
worst one in a single sentence without a final period, or `none`. If the repository or the diff cannot be
read, write no output at all.

When done: `standards.md`, `findings` and `worst` exist.
