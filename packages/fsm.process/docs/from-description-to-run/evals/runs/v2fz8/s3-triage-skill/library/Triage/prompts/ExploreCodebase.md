Read `itemContent` and `repoPath` with `read_data`. The codebase is the folder `repoPath`; change nothing in it.

Read its glossary (`GLOSSARY.md`) and the ADRs of the area first, then the code the request concerns. Use the glossary's terms, and name every ADR that bears on the request.

Return `codebaseFindings`.

Return the variable `event`, one of:

- `failed`: the codebase could not be read. Return `failure` too: what failed and what was already done.
- `explored`: the area of the request was explored.
