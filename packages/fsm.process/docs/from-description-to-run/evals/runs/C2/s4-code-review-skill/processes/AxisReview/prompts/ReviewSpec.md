Review a diff against the spec it should implement. Run the diff command `diffCommand` to see the changes; `commits` lists the commits. `spec` is the path of the spec file, which you read, or the spec's fetched contents. The repository is at `repo`: only read it.

## Brief

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words.

For scope creep, quote the spec line the behaviour goes beyond, the closest one there is.

## Report

Write `report.md` in this shape (read it first when it exists). It is pasted under a `## Spec` heading, so it has no heading of level 1 or 2.

```markdown
### Missing or partial

- [missing] <the requirement and what is absent>. Spec: "<the spec line>"
- [partial] <the requirement and what is absent>. Spec: "<the spec line>"

### Scope creep

- [scope creep] <file, hunk>: <the behaviour nobody asked for>. Spec: "<the spec line>"

### Implemented wrongly

- [wrong] <file, hunk>: <what looks wrong>. Spec: "<the spec line>"
```

One line per finding, and only findings start with `- `. A section without a finding says `None.`

Return the variable `event`: `specReported`. If the diff command fails or the spec cannot be read, write nothing and say why.
