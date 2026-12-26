Check the work folder `target` by code and write the summary. You judge nothing and fix nothing: the design session and the reviewer read the summary. `fsmCli`, `checkScript` and `target` are under "Where this state sits".

**Hard refusals** (certain facts, the only ones the design session may not contest), one line each:
- `MISSING <file>`: `MAPPING.md`, `RESULT.md` or `processes/` is absent from `target`;
- `PARSE <file>: <error>`: a `.json` file under `processes/` or `paths/` does not parse;
- `STATIC <line>`: an `ERROR` line of `bash <checkScript> --static <target>` (validate --strict, a required end no event sequence reaches, an event no input produces, a read before any write on every route, a required output never written).

**Advice** (the session may contest it), each command's lines quoted under its own heading:
- the static check's other lines (its counts and warnings);
- the mapping lint: `bash <checkScript> --mapping <target>`;
- the generated paths: `CHECK_LIMIT=30 CHECK_JOBS=2 bash <checkScript> --static --paths <target>` (one path per reachable end, decision branch and one-repeat person loop, made by code and run once; `--smoke`, one path, where the script has no `--paths`): their PASS, FAIL or NOT ENDED lines.

- the full check: `CHECK_LIMIT=60 bash <checkScript> <target>` (every path of `paths/`, scripted, as an evaluator runs them): its FAIL, NOT ENDED, AMBIGUOUS and LAYERS FAILED lines.

Write `check/summary.txt`: `# Hard refusals` with the hard lines (or `none`), then `# Advice` with each heading and its lines. Return `event` `checked`, `hardCount` (the number of hard lines) and `hardLines` (the hard lines, at most 20).
