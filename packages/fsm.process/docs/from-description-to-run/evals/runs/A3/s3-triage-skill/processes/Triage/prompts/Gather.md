Gather the context of item `number` of `repo` (its `kind` says issue or pull request). `repoDir` is a checkout of the repository. Only read: change nothing on the tracker or in the checkout.

1. Read the full item with `gh`, always with `-R <repo>`: body, comments, labels, author, dates; for a pull request the diff too (`gh pr diff <number> -R <repo>`).
2. Read earlier triage notes among the comments (they hold "## Triage Notes"). Return in `established` the points they settled, and those the reporter's replies settled since, one sentence each. Return in `openQuestions` each question they put to the reporter: `question`, `answered`, `answer` ("" when unanswered). Without notes, both are `[]`.
3. Explore the codebase in `repoDir`, in the words of its glossary (`GLOSSARY.md`), respecting the ADRs of the area.
4. Redundancy: look for an existing implementation of the requested behavior, by domain concept, not only the request's wording (a "coupon" may be a "voucher"). Return in `searched` every place you looked, and in `implementedAt` the path, relative to the repository, and the symbol where the whole requested behavior already works, or "" when it does not. A bug in existing code is not an implementation.
5. Prior rejection: read `.out-of-scope/*.md` in `repoDir`. Return in `rejections` each file resembling this request: its path, then why it resembles.

Write `gathered.md` with two sections: `## Item` (the facts: what is asked or reported, by whom, since when, what the comments add, for a pull request what the diff does) and `## Codebase` (a brief summary of the code, terms and ADRs relevant to the request). Return `event`: `gathered`.
