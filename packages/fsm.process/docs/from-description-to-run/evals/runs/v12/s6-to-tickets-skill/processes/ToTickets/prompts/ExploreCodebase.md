Understand the current state of the code the work touches.

`Read` `context.md`, and read the variables `conversation` and `codebase` with `read_data`. Judge
from the conversation context whether the codebase has already been explored. If it shows no
exploration, explore the repository at `codebase`, changing nothing. If it shows one, take what it
says.

Write `exploration.md` with:

- `## Current state`: how the code the work touches stands today;
- `## Domain glossary`: the project's vocabulary that ticket titles and descriptions should use;
- `## ADRs`: the architecture decision records of the area touched, which the tickets must respect;
- `## Prefactoring`: opportunities to prefactor the code to make the implementation easier ("Make
  the change easy, then make the easy change.").

Write `None` under a heading with nothing to report. Return `event`: `explored`.

Done when `exploration.md` describes the current state of the code, its vocabulary, its ADRs and the
prefactoring opportunities (possibly none).
