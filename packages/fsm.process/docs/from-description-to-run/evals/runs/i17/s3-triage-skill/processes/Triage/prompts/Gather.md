Read `item`, `tracker`, `repo`, `labels` and `prsInScope` with `read_data`. `labels` maps the canonical roles (`bug`, `enhancement`, `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) to the tracker's label strings.

1. Resolve `#<item>`: `gh issue view <item> -R <tracker> --json number,title,body,labels,author,createdAt,updatedAt,comments`; if the tracker says it is no issue, `gh pr view <item> -R <tracker> --json number,title,body,labels,author,createdAt,updatedAt,comments,files` and `gh pr diff <item> -R <tracker>`. Read all of it: body, comments, labels, author, dates, and for a PR the diff.
2. Parse prior triage notes (comments holding `## Triage Notes`): what was established, what was asked, and whether the author has answered since the last notes. Don't treat resolved questions as open.
3. Explore the codebase at `repo` using its domain glossary (`GLOSSARY.md`) and respecting its ADRs (`docs/adr/`) in the area.
4. Redundancy: search for an existing implementation of the requested behaviour by domain concept, not only the request's wording.
5. Prior rejection: read `<repo>/.out-of-scope/*.md` and note any that resembles this request.

Write `context.md` with these sections:

```
## Item
<kind, number, title, author, dates, labels, what it asks; for a PR what the diff changes>

## Prior triage notes
<established points, open questions, whether the reporter answered since; or "None.">

## Codebase
<what the relevant code, glossary terms and ADRs say>

## Redundancy check
Looked in: <the files and concepts searched>
<found: where the behaviour already lives; or not found>

## Prior rejections
<the resembling .out-of-scope/ file and why; or "None.">
```

Return the variables: `kind` (`issue` or `pr`); `stateRoles` and `categoryRoles` (JSON arrays of the canonical role names the item's labels map to); `implementedAt` (the repository-relative file where the requested behaviour already lives, also named in context.md, or `""`); `priorRejection` (`.out-of-scope/<file>.md` that resembles it, or `""`); `priorNotes` and `reporterReplied` (booleans).

If the tracker has no item with that number, write nothing and return nothing.
