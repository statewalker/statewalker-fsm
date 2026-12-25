# The .out-of-scope/ knowledge base

`.out-of-scope/` at the repository root keeps requests the project has decided not to do, one file per concept,
named `<slug>.md` (kebab-case of the concept, not of the issue title). Before writing a new entry, look for one on the
same concept and add the issue to it instead.

Each file:

```
# <Concept>

Rejected: <YYYY-MM-DD>

## Why
<the reason, in a few sentences>

## Requests
- #<n> <title>
```

The closing comment on the issue links the entry by its path, `.out-of-scope/<slug>.md`.
