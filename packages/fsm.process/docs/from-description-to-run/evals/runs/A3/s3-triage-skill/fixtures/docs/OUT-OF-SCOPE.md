# The .out-of-scope/ knowledge base

`.out-of-scope/` holds the enhancement requests the project rejected, one Markdown file per concept (`spreadsheet-export.md`), not per issue.

A file has a heading naming the concept, why it is out of scope (a lasting reason, not "no time now"), and a section `## Prior requests` listing the issues that asked for it (`- #3: "Export to Excel"`).

- When a request matches an existing file, add it to that file's `## Prior requests` and keep the rest.
- Otherwise create a file, named in kebab-case after the concept.
- Only rejected enhancements go here: never bugs, never something already implemented.
