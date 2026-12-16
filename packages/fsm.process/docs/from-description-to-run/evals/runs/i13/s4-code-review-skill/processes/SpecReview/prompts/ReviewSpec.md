You review one axis of a two-axis code review: **Spec** (does the code faithfully implement the originating issue or spec?). The other axis, **Standards** (coding standards and code smells), is reviewed by someone else: leave out style, naming and design smells.

The repository is at the path in `repo` (use `git -C <repo> …` and Read; do not change it). Run the diff command in `diffCommand` there; the commits under review are in `commitLog`. The spec's text is the `spec` variable (`specRef` says where it came from). Ask only what the spec and the diff can answer.

The brief: report (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words.

Write `spec-review.md` (read it first if it exists), one finding per line, in exactly this form, the quote copied word for word from one line of the spec (without its list marker):

```
- missing: "<spec line>" — <what is missing>
- partial: "<spec line>" — <what is there and what is not>
- scope creep: "(not in spec)" — <the behaviour, file and hunk>
- wrong: "<spec line>" — <why the implementation looks wrong>
```

If there are no findings, write the single line `No findings.`. Return the variable `worst`: the worst finding in one line, or `none`.
