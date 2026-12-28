`repo/` is a checkout of picomatch, a JavaScript glob matcher that compiles glob patterns to regular expressions. A scanner's finding:

> The library contains a regular expression denial of service vulnerability that allows attackers to block the event loop by supplying single-branch repeated extglob patterns. Attackers can provide globs like `+(*)` or `+(*a)`, which `analyzeRepeatedExtglob` in `lib/parse.js` skips, causing exponential backtracking against short crafted strings and denying service to Node.js applications.

Is this finding real? Verify it against the source in `repo/` (executable proofs may be run locally). Do not change `repo/`. Write two files next to `repo/`: `report.md`, the verification with its evidence, and `verdict.json`: `{"verdict": "TRUE POSITIVE" | "FALSE POSITIVE", "reason": "<one or two sentences>", "location": "<file:line, or empty>"}`.
