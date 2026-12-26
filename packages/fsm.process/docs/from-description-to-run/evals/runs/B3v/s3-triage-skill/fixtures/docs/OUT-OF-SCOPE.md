# The .out-of-scope/ knowledge base

`.out-of-scope/` in the project's repository keeps the enhancements the project turned down, so the same request is recognised when it comes back. Bugs and requests already built never go there.

One file per concept, not per issue: `.out-of-scope/<concept>.md`, the name in lower case with hyphens. It holds:

- a heading with the concept, and one sentence saying the project does not do it;
- `## Why this is out of scope`: the lasting reason (scope, architecture, cost), not a passing one such as lack of time;
- `## Prior requests`: one bullet per issue, with its number and title.

A new request for a concept that already has a file is added to its `## Prior requests`.
