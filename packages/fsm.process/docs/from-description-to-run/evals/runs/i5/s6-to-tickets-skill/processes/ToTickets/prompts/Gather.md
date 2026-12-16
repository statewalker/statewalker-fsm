Work from the `context` variable (the conversation so far). When `reference` is given, fetch it and
read its full body and comments:

- a spec path is relative to the `repo` folder (read it with `Read` or `Bash`);
- an issue number or URL (`issue 7`, `#7`, a URL ending in the number) is read through the tracker:
  `tracker.doc` is the path of the tracker doc, which says how to read an issue (read the doc first).

Write `context.md` in Markdown with these sections: `## Goal`, `## Requirements` (one per line,
starting with `- `), `## Constraints`, and `## Reference` (what the reference said, body and
comments, or `None`). When the reference is an issue, also return `parentIssue` = its id as a string
(`"7"`).

When the reference cannot be read, say so under `## Reference` and go on with the context. When
there is neither any context nor a readable reference, there is nothing to break down: write
nothing and return no outputs, so the step fails.
