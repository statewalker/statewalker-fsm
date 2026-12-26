Gather the context of the item `itemRef` (an `itemType`) of the tracker `tracker`. Change nothing in the tracker or in the codebase.

1. Read the full item: body, comments, labels, author, dates; for a PR the diff too. Name the repository in every command (`gh … -R <tracker>`); `trackerConfig` says how the tracker is reached.
2. Parse any prior triage notes (a comment with the heading `## Triage Notes`): what they established, what they asked, and which of those questions the reporter has answered since.
3. Explore the codebase at `repo`, in the words of its glossary (`GLOSSARY.md`) and respecting the ADRs of the area, when it has them.
4. Redundancy: search for an existing implementation of the requested behaviour by domain concept, not only by the request's wording. Behaviour that is there but broken, as in a bug report, is no existing implementation.
5. Prior rejection: read `.out-of-scope/*.md` in the codebase, when there are any, and pick those that resemble this request.

Write `context.md`, on every visit, with exactly these headings:

```markdown
## Request
## Prior triage notes
## Codebase
## Redundancy
## Prior rejections
```

- Request: what the item asks or claims, the reporter's steps, its author and dates; for a PR what the diff does.
- Prior triage notes: what is established, the questions answered with their answers, the questions still open; `None.` when there are no notes.
- Codebase: the files and concepts the request touches.
- Redundancy: where you looked, and what you found.
- Prior rejections: each resembling file with its reason; `None.` when none does.

Return through `submit_outputs`:

- `implementedIn`: file and symbol where the requested behaviour already exists, or an empty string.
- `searched`: the places you looked at for it, at least one.
- `event`: `gathered`.

If the tracker or the codebase cannot be read, submit nothing and say why.
