Read `item.json`, `notes.json` when it is there, and the variables with `read_data`. `repository` is the maintainer's working tree: only read it. The other paths are relative to it.

If the folder `repository` does not exist, write nothing.

1. Learn the project's terms from its glossary (`glossaryPath`, or where the repository keeps one) and read the ADRs of the area (`adrFolder`, or where it keeps them). Either may not exist.
2. Explore the code the request concerns.
3. Redundancy: search for an existing implementation of the requested behavior by domain concept, not only by the request's wording. For a bug, `implemented` is true only when the fix is already in the code. For a PR, look for the behavior outside its own diff.
4. Prior rejections: read every `*.md` of `outOfScopeFolder`, when the folder exists, and keep those that resemble the request.

Write `context.json`, all paths relative to `repository`:

```
{
  "codePaths": [ { "path": "src/x.ts", "note": "<what it does that matters here>" } ],
  "adrs": [ { "path": "docs/adr/0001-….md", "note": "<what it decides here>" } ],
  "terms": ["<glossary terms the request touches>"],
  "searched": [ { "where": "<folder, file or command>", "concept": "<the concept looked for>" } ],
  "implemented": false,
  "location": null,
  "rejectionsRead": [".out-of-scope/….md"],
  "rejections": [ { "path": ".out-of-scope/….md", "resemblance": "<how it resembles the request>", "reason": "<why it was rejected>" } ]
}
```

`location` is the path, with the function or line, of the existing implementation. A list may be empty, except `searched`.
