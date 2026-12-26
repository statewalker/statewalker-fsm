Explore the codebase in `repoDir` for what bears on the request in `item` (and `priorNotes`). Use
the project's domain glossary (`GLOSSARY.md`) and respect the ADRs in the area. Change no file.

Run two checks:

1. **Redundancy**: search for an existing implementation of the requested behaviour by domain
   concept, not only by the request's wording. For a bug report, `implemented` means the behaviour
   the reporter asks for already works that way. For a pull request, search the code without the
   pull request's own diff. Return `redundancy`: `implemented`, `location` (where the behaviour
   lives, when implemented) and `searched` (where you looked).
2. **Prior rejection**: read `.out-of-scope/*.md` and return in `priorRejections` the paths of the
   files that resemble this request (an empty list when none does).

Return `codebaseSummary`, a brief summary of what in the codebase is relevant to the request, and
`event`: `investigated`.
