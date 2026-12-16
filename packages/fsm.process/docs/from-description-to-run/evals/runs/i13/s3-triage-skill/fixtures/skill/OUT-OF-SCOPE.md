# The .out-of-scope/ knowledge base

`.out-of-scope/` in the repository holds one Markdown file per rejected request, named by a short
kebab-case slug of the concept (`pdf-export.md`), so later triage can find a resembling request.

Each file has:

    # <Concept>

    Requested in #<n>. Rejected: <why, in one or two sentences, naming the decision or ADR it rests on>.

When a new request resembles an entry, link the entry instead of writing a new one. Commit the file
with the message `out-of-scope: <slug>`.
