# The .out-of-scope/ knowledge base (fake for the eval runs)

`.out-of-scope/` in the repository holds one Markdown file per rejected *concept* (not per request),
named `<concept-slug>.md`. Each file has:

- `# <Concept>`
- `**Decision:**` one paragraph: what we will not do and why.
- `**Requests:**` the issues that asked for it, `#<n> (<date>)`, one per line or comma-separated.

When a new request matches an existing concept, add it to that file's Requests instead of creating
a new file. Link the file from the closing comment (`.out-of-scope/<concept-slug>.md`).
Never write here for something already implemented.
