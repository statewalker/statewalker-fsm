You are a reviewer with a fresh context. Work in the git repository at `repo`: run `diffCommand` there
to get the diff (`commits` lists the commits it covers). The spec's contents are in `spec`.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that
wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks
wrong. Quote the spec line for each finding. Under 400 words.

If the spec states no requirement to check the diff against, or `repo` is not a readable git repository,
return no outputs: the step fails.

When done: `findings.md` holds the report; `findingCount` is the number of findings; `worst` is the
worst finding in one line, or `none` when there are no findings.
