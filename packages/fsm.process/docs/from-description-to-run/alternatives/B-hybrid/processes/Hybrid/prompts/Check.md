Check the work folder `target` by code and write the summary. You judge nothing and fix nothing: the design session and the reviewer read the summary. `fsmCli`, `checkScript` and `target` are under "Where this state sits".

**Hard refusals** (certain facts, the only ones the design session may not contest), one line each:
- `MISSING <file>`: `MAPPING.md`, `RESULT.md` or `processes/` is absent from `target`;
- `PARSE <file>: <error>`: a `.json` file under `processes/` or `paths/` does not parse;
- `VALIDATE <line>`: an `error` line of `node <fsmCli> validate --strict <target>/processes`.

**Advice** (the session may contest it), each command's lines quoted under its own heading:
- `validate --strict`: its `warning` lines;
- the layers: `bash <checkScript> --routes --cases --paths-needed <target>` (routes, rules, data-flow crossings);
- the mapping lint: `bash <checkScript> --mapping <target>`;
- the data flow on every route: each variable or file a state reads that some route into it reaches unwritten;
- one smoke run: a path made by code from the root's first covering route that ends on a success end (forms answered by values its rules accept), written to `<target>/paths/smoke.json` and run with `CHECK_LIMIT=120 bash <checkScript> <target> smoke`; its PASS, FAIL or NOT ENDED line.

Write `check/summary.txt`: `# Hard refusals` with the hard lines (or `none`), then `# Advice` with each heading and its lines. Return `event` `checked`, `hardCount` (the number of hard lines) and `hardLines` (the hard lines, at most 20).
