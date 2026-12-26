Gather what the maintainer needs to decide on the item. Read `itemRef`, `itemType`, `issueContext`, `priorNotes`, `checkout`, `skillsFolder` and `outOfScopeGuide` with `read_data`. The codebase is the folder `checkout`; change nothing in it.

1. Read `GLOSSARY.md` and the ADRs of the area, when they exist. Explore the code in the project's own terms, and respect the ADRs.
2. **Redundancy**: search for an existing implementation of the requested behavior by domain concept, not just by the request's wording. For a PR, look in the code without the PR's own diff.
3. **Prior rejection**: read `<checkout>/.out-of-scope/*.md` and pick each entry that resembles the request. How that folder works is in `<checkout>/<skillsFolder>/triage/<outOfScopeGuide>`; when that file is absent, take one file per rejected concept. No folder means no prior rejection.

Return:

- `contextNotes`: in Markdown, a short codebase summary relevant to the request, the places you searched, each resembling rejection with its file and its reason, and where the implementation lives if there is one
- `searchedPlaces`: the places searched, at least one, each written as in `contextNotes`
- `priorRejections`: the paths of the resembling entries, as `.out-of-scope/<file>.md`; empty for none
- `alreadyImplemented`: true only when the requested behavior exists
- `implementationPlace`: where it lives, written as in `contextNotes`; empty when there is none
- `event`: `gathered`

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when both checks are recorded: `contextNotes` names every place searched, every resembling rejection and, when the behavior exists, where it lives.
