# The .out-of-scope/ knowledge base

`.out-of-scope/` in the repository holds one Markdown file per rejected concept (not per request), named by a short kebab-case slug of the concept (`themes.md`).

Each file has: a `# <Concept>` heading, a `Decision: rejected.` line with the reason, and a `Requests:` list of `- #<n> <title>` lines.

When a new request matches an existing file, add its line to that file's `Requests:` list instead of making a new file. Otherwise make a new file. Link the file from the closing comment as `.out-of-scope/<slug>.md`.

Only rejected requests go here; requests closed because they are already implemented do not.
