# src/glob.mjs

`glob(pattern)` gives a function `path => boolean`. Paths use `/`.

- `*` matches any characters but `/`, also none. `?` matches one character but `/`.
- `**` as a whole segment matches any number of segments, also none: `a/**/b` matches `a/b` and `a/x/y/b`; `**/b` matches `b`; `a/**` matches `a/x` and `a/x/y` and also `a`. Elsewhere `**` is the same as `*`.
- `[abc]`, `[a-z]` and `[!a-z]` match one character but never `/`. A `[` without its `]` is an ordinary character. `]` right after `[` or `[!` is an ordinary member.
- `{a,b*,c/d}` matches any of its alternatives, which are patterns themselves and may be nested or empty: `x{,.bak}` matches `x` and `x.bak`. A `{` without its `}` is an ordinary character, and so is a pair without a comma: `{a}` matches the text `{a}`.
- `\` makes the next character ordinary, also inside braces. A `\` at the end is an ordinary character.
- A segment that begins with a dot is matched only when the pattern's segment begins with a literal dot: `*` does not match `.git`, `**/x` does not match `.git/x`, `.*` matches `.git`.
- A leading `!` of the whole pattern turns the result round; `!!a` is `a` again.
- The match is of the whole path, and upper and lower case differ.
