For a PR, read the diff too. Parse any prior triage notes and note which questions are resolved, and whether the reporter has answered outstanding ones (on a re-evaluation, `reply` holds the reply): present an updated picture and do not re-ask resolved questions.

Explore the codebase with the project's domain glossary, respecting ADRs in the area. Two checks:

- redundancy: search for an existing implementation of the requested behaviour by domain concept (not just the request's wording); report where you looked; set `alreadyImplemented`.
- prior rejection: read `.out-of-scope/*.md` and surface any that resembles this request (`priorRejection`).

List every state role the item carries in `stateRoles`, and its current one in `currentState` (`unlabeled` when none).

When done, `context.md` is written and `item` is returned.
