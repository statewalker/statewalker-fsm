Gather the context of the item `item` (`kind`: issue or pr) and write it to `dossier.md`. Change nothing on the tracker or in the checkout `repo`.

1. Read the whole item: body, comments, labels, author, dates; for a pull request the diff too. `<repo>/<trackerConfig>` gives the commands; name the repository in each (`-R <tracker>`).
2. When `hasNotes` is true, read the earlier triage notes: what was established, what was asked, and whether the reporter has answered each question since.
3. Explore the codebase in `repo`, using the words of the project's glossary (`GLOSSARY.md`) and respecting the decision records in the area (`docs/adr/`).
4. Redundancy: search for an existing implementation of the behaviour asked for, by domain concept and not only by the request's words.
5. Prior rejection: read every file of `<repo>/.out-of-scope/` and note each that resembles this request.

Write `dossier.md` with these headings, in this order:

- `## Item`: what is reported or asked, by whom, when, its roles;
- `## Diff` (a pull request only): what the diff changes;
- `## Updated picture` (only when `hasNotes` is true): what is established, which questions were answered and how, which are still open; a question already answered is not to be asked again;
- `## Codebase`: the code, terms and decisions that bear on it;
- `## Redundancy`: where you looked and what you found;
- `## Prior rejections`: each resembling file and why it resembles, or "None".

Return `searched`: the files or folders searched for an existing implementation, by path inside the checkout, each one named in `## Redundancy`; `resembling`: the resembling `.out-of-scope/` files by path, each named in the dossier; `implementedAt`: where the behaviour asked for already exists (`src/file.js`, with the function's name if you like, exactly as the dossier writes it), or an empty string. A bug's faulty code is not an implementation. Return `event`: `gathered`.
