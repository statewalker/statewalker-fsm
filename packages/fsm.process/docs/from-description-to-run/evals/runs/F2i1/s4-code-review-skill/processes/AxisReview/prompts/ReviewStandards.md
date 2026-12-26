Review a diff against the coding standards of its repository. Run the command in `diffCommand` inside
the repository at `repo`; `commits` lists the commits it covers. Read each file in `standards` (paths
relative to the repository). Only read: change nothing there.

Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the
standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk.
Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but
baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip
anything tooling enforces. Under 400 words in all.

## The smell baseline

These code smells (Fowler, _Refactoring_, ch. 3) apply even when the repository documents nothing.
Two rules bind them:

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

## What to return

- `event`: `reviewed`;
- `findings`: one entry per finding, an empty list when there is none:
  - `title`: a few words, unlike any other finding's;
  - `kind`: `hard violation` or `judgement call` for a documented standard, `smell` for a baseline smell;
  - `where`: the file and the hunk;
  - `cites`: for a documented standard, the path of its file as `standards` lists it, then `: ` and the
    rule; for a smell, its name from the baseline alone, such as `Feature Envy`;
  - `hunk`: the lines of the diff it is about, quoted; always for a smell, else when they help;
  - `detail`: what is wrong, and for a smell how to fix it;
- `worst`: the exact `title` of the worst finding, or an empty string when there is none.
