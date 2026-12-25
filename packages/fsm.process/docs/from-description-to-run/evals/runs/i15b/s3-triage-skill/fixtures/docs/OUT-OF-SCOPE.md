# The `.out-of-scope/` knowledge base

`.out-of-scope/` in the repository holds one Markdown file per *rejected* enhancement (never a built
one), named `<slug>.md` with a short kebab-case slug of the concept. Each file:

    # <Concept>
    **Decision:** rejected
    **Why:** one paragraph
    **Requests:** #<n>[, #<n>…]

When a new request matches an existing file, add its number to **Requests** instead of a new file.
The closing comment links the file by its repository path: `.out-of-scope/<slug>.md`.
