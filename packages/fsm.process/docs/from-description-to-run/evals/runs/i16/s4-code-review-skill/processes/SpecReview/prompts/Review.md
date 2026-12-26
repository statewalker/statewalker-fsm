Read the variables with `read_data`: `repo`, `fixedPoint`, `baseSha`, `diffCommand` (the diff to review: run it as given), `commits` (the commits since the fixed point), `specText` (the spec's contents) and `specFrom` (where it came from). Change nothing in the repository. Code standards and style are the other review's subject: leave them out.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words.

## Output

Write `report.md` (read it first if it exists: `Write` refuses to replace a file it has not read). It is pasted under a `## Spec` heading, so it holds no `#` or `##` heading; one finding per line, no sub-bullets, each quoting the spec line in double quotes (for scope creep, the spec line nearest to it):

```
- [missing] "<spec line>": <what the diff lacks>
- [partial] "<spec line>": <what is there, what is not>
- [creep] "<spec line>": <the behaviour not asked for, quoting the hunk>
- [wrong] "<spec line>": <why the implementation looks wrong, quoting the hunk>
```

With no finding, write the single line `No findings.`

Return the variables `findingCount` (the number of `- [` lines, a bare integer) and `worst` (the worst finding in one line without a final period, or `none`).
