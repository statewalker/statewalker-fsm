Read `item.json`, `context.md`, and `diff.patch` and `updated-picture.md` when they are there. Decide one category (`bug`: something is broken; `enhancement`: a new feature or improvement) and one state:

- `needs-triage`: the maintainer needs to evaluate further;
- `needs-info`: waiting on the reporter for more information;
- `ready-for-agent`: fully specified (for a PR: an agent should take the next step on the diff);
- `ready-for-human`: needs a human's implementation (for a PR: ready for a human to merge);
- `wontfix`: will not be actioned. When `implementation` names a location, the state is `wontfix`: it is already implemented.

Nothing is posted: this goes to the maintainer, who decides.

Write `recommendation.md`, with text under each heading (`None.` when there is nothing):

```
Category: <bug or enhancement>
State: <the state role>
Already implemented: <no, or: yes, at <implementation, word for word>>

## Reasoning

## Codebase summary

<brief, only what bears on the request>

## Searched

- <every entry of searchedIn>

## Prior rejections

- <every entry of resemblingRejections, and what it means here>

## Open questions

- <each question, word for word as in openQuestions>
```

Return the variables:

- `recommendedCategory`: the bare word `bug` or `enhancement`.
- `recommendedState`: the bare state role.
- `openQuestions`: what must still be answered about the request before it is fully specified, a list of strings, one question each; `[]` when nothing is unclear. Never one that `resolvedQuestions` or `updated-picture.md` settles.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.
