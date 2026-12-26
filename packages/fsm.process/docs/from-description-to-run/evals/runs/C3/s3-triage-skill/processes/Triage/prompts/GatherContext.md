Read `item.md`, then the codebase at `repo` (read only). Use the project's domain glossary (`GLOSSARY.md`) and respect the ADRs in the area. The guide at `outOfScopeGuide` explains the `.out-of-scope/` folder.

Write `context.md` with these sections, each also when there is nothing to report ("None."):

- `## Prior triage notes`: from earlier triage comments, the questions already resolved (with their answers), and each outstanding question with whether the reporter has answered it since. Resolved questions are not asked again later.
- `## Codebase summary`: the parts of the code the request touches, with paths.
- `## Redundancy`: search for an existing implementation of the requested behaviour by domain concept, not just the request's wording. Say where you looked and what you found. For a PR, its own diff is not an existing implementation.
- `## Prior rejections`: read every `.out-of-scope/*.md` in the codebase and name those resembling this request, with their reason. Do not decide on them: the maintainer does.

Return `event` `contextGathered`, `searched` (the paths or concepts you searched) and `implementedAt`: the path and symbol of an implementation that already does what is asked, written as in `context.md`, or an empty string.

If the codebase cannot be read, write nothing and say so.
