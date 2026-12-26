Explore the codebase at `repository` for the request described by `summary` (`established` and
`openQuestions` say what earlier triage settled and left open). Use the project's domain glossary
(`GLOSSARY.md`) and respect the ADRs of the area. Change no file.

Run two checks:

1. **Redundancy**: search for an existing implementation of the requested behavior by domain concept,
   not just by the request's wording. For a PR, search the code as it is without the PR's diff.
2. **Prior rejection**: read `.out-of-scope/*.md` and find any entry that resembles this request.

Return:

- `codebase`: a brief summary of the code relevant to the request.
- `searched`: every place you looked for an existing implementation (paths, modules, search terms),
  whether or not you found anything.
- `existingImplementation`: where the behavior already lives (paths, symbols), or `null`.
- `priorRejection`: the path of the resembling `.out-of-scope/` file, or `null`.
