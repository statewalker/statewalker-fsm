Gather the context of number `item` on `repo` (`gh … -R <repo>`), in the project checked out at
`project`. Only read: change nothing on the tracker or in the project.

1. Read the whole item: body, comments, labels, author, dates; for a PR, its diff too.
2. Read earlier triage notes among its comments. List what they settled, their questions the reporter
   has answered since, and the questions still open, so that nobody asks a settled question again.
3. Explore the code the request touches. Use the terms of the project's `GLOSSARY.md` and respect the
   ADRs of the area, where the project has them.
4. Look for an existing implementation of the requested behaviour: search by the domain concept, not
   only by the words of the request. For a bug, an existing implementation is a fix already made.
5. Read `.out-of-scope/*.md` in the project and note each entry that resembles this request.

Write `findings.md` with these headings:

- `## Request`: what is asked, by whom, since when.
- `## Earlier triage`: the result of step 2, or "None."
- `## Codebase`: the relevant code (file and symbol), glossary terms and ADRs.
- `## Existing implementation`: where you looked, and what you found.
- `## Prior rejections`: each entry of step 5 with its path and why it was rejected, or "None."

Return `searched`, the places you looked in for step 4; `existing`, the file and symbol where the
requested change already exists in full, or an empty string; `rejections`, the paths of step 5, each
like `.out-of-scope/<name>.md`, or an empty list; and `event`, `gathered`.
