Read `item.json` and, when it exists, `notes.json`. Then explore the working copy at `repository`, only reading it:

1. Its domain glossary (`GLOSSARY.md`) and the ADRs of the area the item touches. Use the glossary's terms.
2. **Redundancy**: search for an existing implementation of the behaviour asked for, by domain concept and not only by the item's wording. Keep every place you searched.
3. **Prior rejection**: read `.out-of-scope/*.md` (the guide `outOfScopeGuide` says how that folder works; a relative path is looked for in `repository`; go on without it when it is missing) and keep each entry resembling the request.

Write `context.json`:

```json
{
  "summary": "<the code relevant to the request, in the glossary's terms>",
  "glossaryTerms": ["<term used>"],
  "adrs": [{ "path": "<path>", "decision": "<what it decides here>" }],
  "searched": ["<path or search>"],
  "implementation": { "found": false, "location": null },
  "priorRejections": [{ "path": ".out-of-scope/<file>.md", "resemblance": "<how it resembles>", "sameConcept": true }]
}
```

`implementation.found` is `true` only when the behaviour asked for already exists in full; `location` then says where (path and name). For a PR, its own diff is not an existing implementation. Lists may be empty, except `searched`.

If `repository` does not exist, write nothing.
