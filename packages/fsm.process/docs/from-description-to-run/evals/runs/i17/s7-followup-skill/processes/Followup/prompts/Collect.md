Read the variables `request` and `docsDir` with `read_data`. Read `<docsDir>/process/README.md`, `<docsDir>/process/merging.md`, `<docsDir>/process/prevention.md` and `<docsDir>/agents/issue-tracker.md` first (this work repeats none of them), then `<docsDir>/projects.md` for each repository's layer.

`request` names either a root ticket whose comments link the follow-up issues, or a list of `owner/repo#n` references. Read them with `gh` (`gh issue view <n> -R <owner/repo> --json title,state,labels,body,comments`), always with `-R`.

For each named issue check three things: it is open; it has no live claim (as `issue-tracker.md` defines one); it is not a duplicate. Set aside each that fails one, with the reason `closed`, `claimed` or `duplicate` and a `detail` (who holds the claim, which issue it duplicates).

Group the rest by repository; order the repositories by layer (lower first). Within a repository: bugs before features; an issue another one builds on before that other one (this wins over bugs-first); then by issue number. Note each issue's risk to watch (identity, credentials, storage formats, published APIs, the release path) in `risk`, and anything a lane must know in `notes`.

Return through `submit_outputs`:
- `lanes`: a JSON array `[{ "repo": "owner/repo", "layer": <n>, "issues": [{ "ref": "owner/repo#n", "number": <n>, "title": "…", "kind": "bug" | "feature", "dependsOn": ["owner/repo#n"], "risk": "…", "notes": "…" }] }]`, every issue in exactly one lane;
- `setAside`: `[{ "ref", "reason", "detail" }]` (`[]` when none);
- `rootTicket`: the root ticket's `owner/repo#n`, or `""` when the request is a list.

If the request names nothing the tracker has, submit nothing.
