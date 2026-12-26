Read the variables `request` and `docsDir` with `read_data`. Before anything else read, under `docsDir`, `docs/process/README.md`, `docs/process/merging.md`, `docs/process/prevention.md`, `docs/agents/issue-tracker.md` (what a live claim and a duplicate look like) and `docs/projects.md` (the project table with each repository's layer).

`request` is either a root ticket (`owner/repo#n`), whose comments link the follow-up issues, or a list of `owner/repo#n` references. Use the `gh` CLI on the PATH (`gh issue view <owner/repo#n> --json state,title,labels,body,comments`).

For each issue the request names, check three things: it is open; it has no live claim; it is not a duplicate. Group the issues that pass by repository. Order the repositories by layer from the project table, lower layers first. Within a repository order the issues: bugs before features (the `bug` / `feature` label); an issue another one builds on before that other one (its body says "Builds on <ref>"); then by issue number.

Write `lanes.json` (read it first if it exists: `Write` refuses to replace a file it has not read), a JSON list, `[]` when every issue is set aside:

```
[{ "repo": "<owner/repo>", "layer": <layer>, "issues": [{ "ref": "<owner/repo#n>", "number": <n>, "title": "<title>", "kind": "bug" | "feature", "dependsOn": ["<ref>"], "risk": "<the risk the change carries, from the issue>", "notes": "<per-issue notes for the lane, or empty>" }] }]
```

Return the variable `found`: a JSON list of every issue the request names, `[{ "ref", "state", "claimed": true|false, "duplicateOf": "<ref>" | "" }]`.

Return the variable `setAside`: a JSON list `[{ "ref", "reason" }]` of the issues left out, each with its stated reason (closed, a live claim by whom, a duplicate of which), `[]` when none.

Every issue in `found` sits in exactly one lane or in `setAside`. If the request names no issue you can read, write nothing.
