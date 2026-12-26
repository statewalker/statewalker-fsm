Read the item `item` of the tracker `repo` in full, with `gh`, naming the repository in every command: body,
comments, labels, author, dates (`gh issue view <item> -R <repo> --json title,body,labels,author,createdAt,comments`);
for a pull request (`itemKind` is `PR`) the diff too (`gh pr view`, `gh pr diff <item> -R <repo>`). Change nothing
on the tracker, nor in the checkout.

Then explore the codebase in `folder`, using the terms of its `GLOSSARY.md` and respecting the ADRs of the area
(`docs/adr/`). Run two checks:

- **Redundancy**: search for an existing implementation of the requested behaviour by domain concept, not only by
  the request's wording.
- **Prior rejection**: read `.out-of-scope/*.md` in `folder` and note any entry that resembles this request.

Prior triage notes (a comment holding `## Triage Notes`) are where an earlier session stopped: keep what they
establish, say which of their questions the reporter has answered since (`replied`), and never raise a resolved
question again.

Write `assessment.md`, short, for the maintainer who decides from it, with these sections:

- `## Codebase summary`: the part of the codebase the request touches, and whether it is already implemented;
- `## Redundancy`: where you looked, and what you found;
- `## Prior rejection`: the entry that resembles the request, or none;
- `## Established so far`: what the item and earlier notes settle, and which questions are still open;
- `## Recommendation`: the category (`bug`, `enhancement`) and the state (`needs-triage`, `needs-info`,
  `ready-for-agent`, `ready-for-human`, `wontfix`) you recommend, with your reasoning.

Return `recommendedCategory`, `recommendedState`, `implementedAt` (the path, relative to `folder`, where the
behaviour already lives; an empty string when it does not: when it does, the state to recommend is `wontfix`),
`searched` (the list of places you searched) and `event`: `assessed`. When the maintainer sent the assessment
back, `guidance` says what to look at again: read assessment.md first, then rewrite it. When the tracker or the
checkout cannot be reached, stop and say so, returning nothing.
