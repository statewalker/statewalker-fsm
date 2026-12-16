# Prevention: tests first

Every fix starts with a test that fails without it: commit the failing test first, then the fix,
in the same pull request. Tests go through the public module (`src/index.js`), the way users call
it, not through internal helpers.
