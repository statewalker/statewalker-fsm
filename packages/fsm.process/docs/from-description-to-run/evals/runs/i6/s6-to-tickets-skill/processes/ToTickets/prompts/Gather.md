Work from the `context` variable (the conversation so far), when given. When `reference` is given, fetch it and read all of it:

- `#<id>` is an issue on the tracker at `trackerLocation`: read its README.md for how issues are stored, then read the issue's full body and every comment.
- anything else is a spec path relative to the codebase folder `repo`: read the whole file.

Write `context.md`: a first line `# <title of the plan, spec or issue>`, then the whole plan to break down in your own words but losing nothing (every requirement, every comment that adds one), then, when both were given, a section `## From the conversation` with what the conversation adds.

Return `featureSlug`: a short kebab-case slug for the feature (for example `csv-statement-export`). When the reference is an issue, return `parentIssue`: its numeric id.

When the reference cannot be read (no such file, no such issue) or there is neither a context nor a reference, write nothing and return nothing: the run stops there.
