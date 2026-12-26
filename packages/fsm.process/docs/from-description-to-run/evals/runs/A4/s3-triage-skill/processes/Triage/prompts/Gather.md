Gather the context of item `item` (`kind`: an issue or a pull request). Only read the tracker and the checkout `repo`; the one file you write is `context.md`.

1. Read the full item: body, comments, labels, author, dates (`gh issue view <item> -R <tracker> --json …`, or `gh pr view`). For a pull request, read the diff too (`gh pr diff <item> -R <tracker>`).
2. Parse any earlier triage notes (comments with `## Triage Notes`): what they established, what they asked, and which of those questions the reporter has answered since.
3. Explore the codebase in `repo` with the project's domain glossary (`GLOSSARY.md`), respecting the ADRs of the area.
4. Check redundancy: search for an existing implementation of the requested behaviour by its domain concept, not only by the request's wording, and note where you looked. For a pull request, look in the checkout as it is, without the diff.
5. Check for a prior rejection: read `.out-of-scope/*.md` in `repo` and note any entry that resembles the request.

Write `context.md` with these sections:

- `## Request`: what the item asks or claims, the reporter's steps, and the relevant comments;
- `## Codebase`: the code, glossary terms and ADRs that bear on it;
- `## Checks`: where you looked for an existing implementation and what you found, any prior rejection, and the questions still open with the reporter.

Return the variables:

- `event`: `gathered`.
- `resolved`: what earlier triage notes and the reporter's replies to them settled, one self-contained sentence each; empty without earlier notes.
- `outstanding`: the questions of earlier notes still unanswered; empty without any.
- `searchedIn`: where you looked for an existing implementation (files, folders, terms), at least one.
- `implementedAt`: where the requested behaviour already exists (path and symbol), else empty. A bug that is still there is not an implementation.
- `priorRejection`: the path of the entry resembling the request (`.out-of-scope/<concept>.md`), else empty.
