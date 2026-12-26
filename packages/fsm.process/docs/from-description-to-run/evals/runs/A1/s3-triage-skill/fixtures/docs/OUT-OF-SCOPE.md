# The `.out-of-scope/` knowledge base

One Markdown file per rejected concept (`.out-of-scope/<concept>.md`, kebab case), not per issue. It records enhancements that were rejected, never bugs and never requests that turned out to be built already.

```markdown
# <Concept>

One sentence saying the project does not do this.

## Why this is out of scope

The lasting reason: scope, a technical constraint, a decision. Not "no time".

## Prior requests

- #<number>: <title>
```

When a new request matches an existing concept, add it to that file's Prior requests.
