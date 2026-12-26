Check that the claim of item `item` (tracker `repo`, read with `gh … -R <repo>`) holds up, before anyone is
questioned about it. assessment.md holds what is known; `guidance` what the maintainer added.

- A bug: reproduce it from the reporter's steps, in the codebase `folder`.
- A pull request (`itemKind` is `PR`): confirm the diff does what it claims: take a copy of the checkout, bring the
  change into it (`gh pr checkout <item> -R <repo>`, or apply `gh pr diff <item> -R <repo>`), run the relevant tests
  or commands.
- An enhancement: check that what it says about today's behaviour is true.

Work in a copy under `scratch/` of your working folder; change neither `folder` nor the tracker.

Write `verification.md` with the sections `## What was tried` (the steps and commands) and `## What happened` (what
they printed, and what it shows). Return `verificationResult`: `confirmed`; `failed` when the claim does not hold;
`insufficient` when the item does not say enough to check it. Return `codePath`, the files and functions a confirmed
claim goes through (`src/a.js: parse → read`), an empty string otherwise, and `event`: `reported`, whatever the
result. When the tracker or the checkout cannot be reached, stop and say so, returning nothing.
