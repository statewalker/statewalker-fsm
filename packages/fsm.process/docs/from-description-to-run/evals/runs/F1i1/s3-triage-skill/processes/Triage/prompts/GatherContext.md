Gather the context of the issue or PR in the `request` variable. Change nothing on the tracker or in
the codebase.

1. Read the full issue or PR from the tracker: body, comments, labels, author, dates; for a PR, the
   diff too.
2. Parse any prior triage notes. Do not ask resolved questions again. Check whether the reporter has
   answered the outstanding ones, so that the picture you give is the updated one.
3. Explore the codebase at `repository`, using the domain glossary `glossaryFile` and respecting the
   ADRs in the area.
4. Redundancy check: search for an existing implementation of the requested behaviour by domain
   concept, not only by the request's wording.
5. Prior rejection check: read the `*.md` files in `outOfScopeDir` and pick out any that resemble
   this request.

Return `event`: `gathered`, and:

- `summary`: the codebase summary relevant to the request, saying whether it is already implemented.
- `searched`: where you looked for an implementation.
- `implementedAt`: where it lives; empty when not found.
- `priorRejections`: each resembling entry, with why it resembles; empty when none.
- `established`: what is established so far, earlier notes included.
- `openQuestions`: specific, actionable questions still open for the reporter.
- `recommendation`: `category`, `state`, `wontfixReason` (`implemented` or `rejected`, only for
  `wontfix`), and `grill` (true when the request needs fleshing out). An existing implementation
  means `wontfix`, `implemented`.
- `reasoning`: why you recommend that category and state.
