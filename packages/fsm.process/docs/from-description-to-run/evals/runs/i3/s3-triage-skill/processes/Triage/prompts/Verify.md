Check that the claim holds up before any grilling.

- A bug: reproduce it from the reporter's steps in `repo`.
- A PR: check out its diff and run the relevant tests or commands.
- An enhancement: confirm what it asks for against the code (what exists, what is missing).

Write `verify.md`: what you ran and what happened. Return `verification` = `{ result, codePath }`, with
`result` one of `confirmed` (with the code path), `failed` (the claim does not hold), or `insufficient`
(the item gives too little detail to try: a strong needs-info signal).
