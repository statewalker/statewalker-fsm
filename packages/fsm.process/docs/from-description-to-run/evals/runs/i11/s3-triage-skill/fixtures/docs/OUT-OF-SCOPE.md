# The .out-of-scope/ knowledge base

`.out-of-scope/` in the repository holds one Markdown file per rejected enhancement, so the same request is recognised and answered the same way next time. Built features never go here.

- File name: `.out-of-scope/<slug>.md`, the slug the concept in kebab-case (`xml-export`), not the issue's wording.
- Contents:
  - `# <Concept>`
  - `**Requested in:** #<number>` (add numbers when the request comes again)
  - `## Why it is out of scope`
  - `## What would change our mind`
- The closing comment links the file by its path, `.out-of-scope/<slug>.md`.
