# The `.out-of-scope/` knowledge base

One Markdown file per rejected concept, `.out-of-scope/<concept>.md`, the name in lower case with dashes. It keeps why
a feature was rejected, so the same request is recognised the next time. Only rejected enhancements go there, never
bugs, never requests that are already built.

Each file has a title (the concept), one paragraph saying it is out of scope, a section `## Why this is out of scope`
with the reason in terms of the project, and a section `## Prior requests` listing each issue (`- #12: its title`).

When a request matches an existing file, add it to that file's `## Prior requests` instead of writing a new one.
