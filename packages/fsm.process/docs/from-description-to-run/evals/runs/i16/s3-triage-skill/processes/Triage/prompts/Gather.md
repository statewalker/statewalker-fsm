Read the variables `target`, `config` and `repo` with `read_data`, then the tracker config. Work only by reading: change nothing on the tracker or in the repository.

1. Read the whole item with the tracker CLI (`view <n> --json`, naming the project with `-R`): body, comments, labels, author, dates; for a PR, its diff too (`diff <n>`).
2. Parse prior triage notes (comments starting with `## Triage Notes` after the AI disclaimer): what was established, what was asked, and whether the reporter answered since.
3. Explore the codebase at `repo` with its domain glossary (`GLOSSARY.md`), respecting the ADRs in the area (`docs/adr/`).
4. Redundancy: search for an existing implementation of the requested behaviour by domain concept, not only the request's words. Say where you looked.
5. Prior rejection: read `<repo>/.out-of-scope/*.md` and surface any entry that resembles this request.

Write `context.md`:

```
## Item
<kind, title, author, dates, labels, what is asked or reported>

## Prior triage notes
<what was established, what was asked, what the reporter answered; or "none">

## Codebase
<the code, glossary terms and ADRs relevant to the request>

## Redundancy
Searched: <the files and concepts you searched>
<found where, or not found>

## Prior rejections
<the .out-of-scope entry that resembles it and why; or "none">
```

and, for a PR, `## Diff` with what the diff changes.

If the item cannot be read from the tracker, write nothing.

Return the variables:
- `kind`: `issue` or `pr`.
- `stateRoles`: a JSON array of the canonical state roles its labels map to through the config (`[]` when none).
- `implemented`: `true` when the requested behaviour already exists, else `false`.
- `implementedAt`: when implemented, the path in the repository holding it (for example `src/export.js`).
- `priorNotes`: `true` when triage notes exist.
- `reporterAnswered`: `true` when the reporter answered the notes' questions since.
