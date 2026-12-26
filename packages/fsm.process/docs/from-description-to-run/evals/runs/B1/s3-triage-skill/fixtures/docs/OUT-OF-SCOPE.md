# The out-of-scope knowledge base

`.out-of-scope/` keeps why an enhancement was rejected, so the next like request is answered from it. One file per concept, not per issue, named after the concept: `.out-of-scope/dark-mode.md`.

A file has the concept as its `# ` heading, the decision in one line, `## Why this is out of scope`, and `## Prior requests` with one bullet per issue (`- #12 Title`). When a file for the concept exists, add the issue to its prior requests. Only rejected enhancements go here: never bugs, never what is already built.
