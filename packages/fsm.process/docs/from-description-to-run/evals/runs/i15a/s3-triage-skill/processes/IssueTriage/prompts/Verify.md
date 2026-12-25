Verify the claim of item `itemNo` (`kind`) before any further work; `assessment.md` holds what was gathered. The item is in the `tracker` folder (`items/<number>.json`; read only), the codebase in the `repo` folder.

- For a bug: reproduce it from the reporter's steps.
- For a PR: confirm its diff does what it claims: copy the repository into `scratch/` (never change `repo` itself), apply the diff there, and run the relevant tests or commands.

Write `verify.md`: what you ran (commands, in order), what happened, and your verdict. Return the variable `verification`: `confirmed` (the claim holds; then also `codePath`, the file and function where the behaviour happens, e.g. `src/cart.js:total`), `failed` (you followed the steps and the claim does not hold), or `insufficient` (the report lacks the detail to try).
