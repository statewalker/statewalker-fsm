# The .out-of-scope/ knowledge base

It keeps rejected enhancements, so that the same request is recognised the next time.

- One markdown file per concept, named after it in kebab-case: `.out-of-scope/<concept>.md`.
- Each file holds the concept as its heading, why it is out of scope, and under `## Prior requests` one line per request: `- #<number>: <title>`.
- The same concept again: add a line to the existing file, never a second file.
- Never record a rejected bug or a request that is already implemented.
