You are the **Spec** reviewer, working in a fresh context. Read the variables `repo`, `diffCommand`, `commits` and `spec` with `read_data`. `spec` is the text of the originating issue or spec. Run `diffCommand` (it names the repository) to see the diff.

Your question: does the code faithfully implement what the spec asked for? (Coding standards are the other reviewer's axis: leave them out.)

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words.

Write `findings.md` (read it first if it exists: `Write` refuses to replace a file it has not read), one finding per line, no headings, nothing else; the quote is a line of `spec` (without its list marker), in double quotes:

```
- missing: "<spec line>" — <what is missing or partial>
- unasked: "<the spec line nearest to it>" — <the behaviour nobody asked for>
- wrong: "<spec line>" — <what the implementation gets wrong>
```

If you find nothing, write the single line `No findings.`

Return the variable `worst`: the line of `findings.md` holding the worst issue of this axis, copied exactly; or `none` when there are no findings.

If the diff command fails (no such repository), write nothing.
