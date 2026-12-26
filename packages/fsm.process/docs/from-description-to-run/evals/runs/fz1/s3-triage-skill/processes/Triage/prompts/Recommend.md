Read the input files. The maintainer reads your recommendation, then directs: recommend, do not decide.

Pick one category (`bug`: something is broken; `enhancement`: a new feature or an improvement) and one state:

- `ready-for-agent`: fully specified, an agent can take it (for a PR: the next step on the diff).
- `ready-for-human`: needs a person (for a PR: ready for a human to merge).
- `needs-info`: only the reporter can say what is missing.
- `wontfix`: with the reason `alreadyImplemented`, `rejectedBug` or `rejectedEnhancement`. When `context.json` has `implemented` true, it is always `wontfix` with `alreadyImplemented`.
- `needs-triage`: it cannot be settled yet.

A resembling rejection is a strong sign for `wontfix`, and the maintainer must see it either way. Do not re-open a question that `notes.json` lists as answered or resolved.

Write `recommendation.md`:

```
**Category:** <category>
**State:** <state>
**Reason:** <only for wontfix>

## Reasoning
<why this category and this state; the state the item is in now>

## Where I looked
<the places searched for an existing implementation>

## Resembling rejections
<each path of the rejections in context.json and why it resembles, or "None.">

## Codebase summary
**Already implemented:** <"yes, <location>" or "no">

<a brief summary of the code that matters for the request, respecting the ADRs>
```
