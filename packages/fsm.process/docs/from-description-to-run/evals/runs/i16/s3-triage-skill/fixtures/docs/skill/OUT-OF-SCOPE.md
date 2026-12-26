# The .out-of-scope/ knowledge base

`.out-of-scope/` in the repository holds one Markdown file per rejected enhancement, named `<kebab-case-concept>.md`, so the next similar request is recognised.

Each file:

```
# <concept>

Rejected: <date>, #<issue>
Why: <the reason, in a sentence or two>
Covers: <the requests this decision covers>
```

When a new rejection matches an existing file, add the issue to it instead of writing a new one. Built features never go here.
