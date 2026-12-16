The gate approved the version pull request in `hb`. Release the repository as `prepare.md` describes:

1. A brand-new package (never published): a human must publish its first version and add its npm trusted publisher. Leave the version pull request open (its publish would 404) and comment on it `Waiting on human: first publish of <package>` with the repository's own steps. Status `firstPublish`.
2. Otherwise merge it, then wait for the `publish` job on the merge commit with a background until-loop.
3. Confirm the new versions with `npm view`: a green job is not proof that npm serves them. Status `published`.
4. A 404 for a package that already exists means npm has no trusted publisher for this repository; the job holds back its dependents too. Comment the `npm trust github …` commands and "re-run the failed publish job" (a comment starting `Waiting on human:`). No code change is needed. Status `untrusted`.

Return the variable `release`: `{ "status": "published" | "firstPublish" | "untrusted", "pr": <hb.pr>, "versions": ["pkg@x.y.z" as npm view shows them], "comment": "the comment you posted, or empty" }`.
