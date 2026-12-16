# OUT-OF-SCOPE: the `.out-of-scope/` knowledge base

`.out-of-scope/` at the repository root holds one Markdown file per rejected enhancement, so the same
request is recognised next time. It is for *rejected* requests only, never for ones already built.

- File name: a short slug of the concept, lowercase words joined by hyphens (`xml-export.md`).
- Content:

  ```
  # <The concept, as a title>

  **Requested in:** #<number>
  **Decided:** <YYYY-MM-DD>

  ## Why it is out of scope
  <the reasoning, in domain terms>
  ```

- The comment closing the issue links to the file by its path (`.out-of-scope/<slug>.md`).
- When a new request resembles an existing file, surface that file instead of writing a new one.
