# The `.out-of-scope/` knowledge base

`.out-of-scope/` in the repository holds one Markdown file per rejected *concept* (not per request), named
by a short slug of the concept (`.out-of-scope/dark-mode.md`). It records only rejected enhancements; work
that already exists is never recorded here.

File format:

    # <Concept>

    **Decision:** out of scope
    **Why:** <the reason, one paragraph>

    **Requests:**
    - #<n> <title>

When a file for the concept already exists, add the new request to its **Requests** list (keep the rest of
the file as it is); otherwise create a new file. The closing comment links the file by its path in the
repository (`.out-of-scope/<slug>.md`).
