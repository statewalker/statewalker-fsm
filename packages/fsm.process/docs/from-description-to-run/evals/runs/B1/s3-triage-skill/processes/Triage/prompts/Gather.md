Read `item.md`. Then explore the checkout at `codebase`, using the words of its domain glossary (`GLOSSARY.md`) and respecting the ADRs of the area the item touches. Change nothing there and nothing on the tracker.

Run two checks against the codebase:

- **Redundancy**: search for an existing implementation of the requested behaviour by domain concept, not only by the request's wording. Return `searched`: the places and terms you looked at. Return `implementedAt`: the path and symbol where the behaviour lives, or `""` when it does not exist. When it exists, `recommendedState` is `wontfix-implemented`.
- **Prior rejection**: read `.out-of-scope/*.md` and name every file that resembles this request, with its reason.

When `priorNotes` is true, read the triage notes in `item.md`, check which of their outstanding questions the reporter has answered since, and take what they established as settled: never ask it again.

Write `assessment.md`, for the maintainer:

```markdown
## Recommendation
<category and outcome, with the reasoning; for a PR, read against its diff>

## Since the last triage notes
<only when priorNotes is true: what is established, which questions were answered and how, which are still open>

## Codebase summary
<the code relevant to the request, in a few lines>

## Redundancy
<where you looked, and what you found: already implemented at <path and symbol>, or not>

## Prior rejections
<each .out-of-scope file that resembles the request and why, or "None.">
```

Return the recommendation as variables: `recommendedCategory` (`bug`: something is broken; `enhancement`: a new feature or an improvement), `recommendedState`, and `recommendedGrill` (whether the request needs fleshing out with the maintainer before that outcome). The outcomes:

- `needs-triage`: evaluation is not finished; `needs-info`: the reporter must say more;
- `ready-for-agent`: fully specified, an agent can take it alone (a PR: an agent takes the next step on the diff);
- `ready-for-human`: a human must implement it (a PR: ready for a human to merge);
- `wontfix-implemented`: it already exists; `wontfix-rejected`: it will not be done.
