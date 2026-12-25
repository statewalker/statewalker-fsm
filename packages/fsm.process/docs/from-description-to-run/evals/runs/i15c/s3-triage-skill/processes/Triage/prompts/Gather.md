Read the variables `issue`, `kind`, `repo`, `tracker` and `labels` with `read_data`. `tracker` is the issue tracker's command-line client (`<tracker> view <issue>`); `repo` is the project's git repository: clone it into `scratch/repo` and work there. `labels` maps canonical roles to the tracker's label strings.

1. Read the whole item: body, comments, labels, author, dates; for a PR (`kind` is `pr`) also its diff (`git diff main...<branch>` in the clone).
2. Parse any earlier comment holding `## Triage Notes`: which of its questions the reporter has answered since, which are still open. Do not re-ask answered ones.
3. Explore the codebase using its `GLOSSARY.md` for domain terms and respecting the ADRs in `docs/adr/`.
4. Redundancy: search for an existing implementation of the requested behaviour by domain concept, not only by the request's wording. Note every place you looked.
5. Prior rejection: read every `.out-of-scope/*.md` and name any that resembles this request.

Write `recommendation.md` with these sections, in this order:

```
## Recommendation
Category: <bug or enhancement>
State: <ready-for-agent, ready-for-human, needs-info, needs-triage, wontfix-implemented or wontfix-rejected>
<your reasoning>

## Codebase
<a brief summary of the code relevant to the request>

## Redundancy
<where you looked>
Already implemented: <yes or no>; <the path when yes>

## Prior rejections
<matching .out-of-scope entries with their path, or none>

## Prior triage notes
<answered and still-open questions, or none>
```

State only what the item and the code show; mark anything else as an assumption.

Return the variables:

- `recommendation`: `{ "category": ..., "state": ..., "implementedAt": "<path or empty>" }`, the same as in `recommendation.md`.
- `currentStates`: a JSON list of the canonical state roles the item carries now (`[]` when none); more than one is a conflict, report it, do not fix it.
- `currentCategory`: `bug`, `enhancement` or an empty string.

Change nothing on the tracker. If the item or the repository cannot be read, write nothing.
