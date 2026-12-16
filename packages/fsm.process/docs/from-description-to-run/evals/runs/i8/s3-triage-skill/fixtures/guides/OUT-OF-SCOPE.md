# The .out-of-scope/ knowledge base (fake for the eval)

`.out-of-scope/` in the repository records enhancement requests the project decided not to build, so the next request like it is answered at once.

- One file per concept: `.out-of-scope/<kebab-slug>.md`.
- Each file: `# <Concept>`, `Requests:` (the issue numbers, `#n`, comma-separated), `Why:` (the reason, durable).
- When a file for the same concept exists, add the request to its `Requests:` line instead of making a new file.
- Built requests never go here: this is for rejected requests only.
