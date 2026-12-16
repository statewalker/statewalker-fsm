The tracker is the folder in `tracker` (`items/<number>.json`); the codebase is the git repository
in `repo`. `context.md` holds what is known about `item`.

Check that the claim holds up before anyone grills or briefs it:

- a bug: reproduce it from the reporter's steps in `repo`;
- a PR (`kind` pr): apply its `diff` in a scratch copy or branch of `repo` (never commit to the
  repository's branch), run the relevant tests or commands, and check the diff does what it claims;
- an enhancement: check that the current behaviour is as the request describes.

Write `verification.md`: what you ran, what happened, and a line `Result: <result>`. Set
`verification` to `{ "result": "confirmed" | "failed" | "insufficient", "codePath"?: "<file:line>",
"detail": "<one sentence>" }`: confirmed with the code path, failed when it does not reproduce or the
diff does not do what it claims, insufficient when the report lacks the detail to try. Leave the
repository as you found it.
