You are the session, about to launch a reviewer on `pullRequest` of `repo`, for `ticket`.

Read the change (`gh pr diff <n> -R <repo>`), `note`, and the rubric in `docs/process/merging.md` under `docs`. Name the risk the change carries:

- `risks`: every one that applies of `identityAndCredentials`, `revocation`, `storageFormats` (rubric class c), `publishedApi` (class b), `releasePath` (class e), `productionDeploy`; `other` only when none of them does.
- `riskNote`: two or three sentences on what in this change the reviewer should try to break, and how it could fail.

Judge nothing yet and comment nothing.
