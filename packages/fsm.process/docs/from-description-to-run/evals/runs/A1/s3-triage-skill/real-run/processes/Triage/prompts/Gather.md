Gather the context of `item` (its `kind` says issue or PR) from the tracker `repo` and the code at `checkout`. Only read them: change nothing there.

1. Read the full item: `gh issue view <number> -R <repo> --json number,title,body,labels,author,createdAt,comments` (for a PR `gh pr view`, and `gh pr diff <number> -R <repo>`).
2. Read any prior triage notes in its comments: what they settled, what they asked, and which of those questions the reporter has answered since.
3. Explore the code around the request in the project's own terms: read `GLOSSARY.md` and the ADRs of the area first, and respect them.
4. Look for an existing implementation of the requested behavior, by domain concept and not only by the request's wording. For a bug, that is whether it is already fixed; the presence of the broken feature is no implementation.
5. Read every `.out-of-scope/*.md` and pick out those resembling this request.

Write `context.md` with exactly these headings:

- `## Item`: body, comments that matter, labels, author, dates; for a PR, what the diff changes.
- `## Prior triage notes`: what is settled, and each question asked with its answer or "unanswered"; "None." when there are none.
- `## Codebase`: a brief summary of the code relevant to the request, with paths.
- `## Redundancy`: where you looked and what you found.
- `## Prior rejections`: each resembling file as `.out-of-scope/<name>.md` with its reason; "None." when there are none.

Return `event`: `gathered`; `searched`: the paths or concepts you searched for an existing implementation; `implementedAt`: where the requested behavior already exists, written exactly as in `context.md`, or the empty string; `priorRejections`: the resembling files as `.out-of-scope/<name>.md`, or an empty list.

If the tracker or the code cannot be read, stop and say why without writing `context.md`.
