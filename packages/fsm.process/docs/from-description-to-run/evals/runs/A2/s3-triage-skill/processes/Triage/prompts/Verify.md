Check that the claim of the item `item` holds, before anyone builds on it. Read `dossier.md` first, and the item itself where you need its exact steps (`<repo>/<trackerConfig>` gives the commands; name the repository in each, `-R <tracker>`).

Work in a copy: clone or copy `repo` into `scratch/` of your folder and run everything there, so the maintainer's checkout stays as it is.

- A bug: reproduce it from the reporter's steps.
- A pull request: check it out in the copy, run the relevant tests or commands, and confirm the diff does what it claims.
- An enhancement: confirm that the behaviour asked for is missing today.

Rewrite `dossier.md` keeping every section it has, and add (or replace) a section `## Verification`: what you ran, what happened, and the verdict.

Return:

- `verdict`: `confirmed`; `failed` (it does not hold); or `insufficient` (too little detail to tell, a strong sign for `needs-info`);
- `codePath`: when confirmed, the file and function that show it, exactly as written in the section, else empty;
- `ran`: the commands you ran, none when there was nothing to run;
- `needsGrilling`: whether the request still has to be fleshed out with the maintainer before someone could take it;
- `suggestedOutcome`: the outcome you now recommend (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix-implemented`, `wontfix-rejected`), also when it is unchanged;
- `event`: `verified`, whatever the verdict.
