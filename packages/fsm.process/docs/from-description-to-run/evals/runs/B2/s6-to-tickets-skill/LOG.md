# LOG

Times mark the end of a row's command; rows with `~` were not stamped and are placed by their neighbours.

| time | what | command | result |
| --- | --- | --- | --- |
| 17:48:26 | read the skill, its references, the source, the engine's docs and examples | `cat` | started |
| ~17:52 | wrote the manifest, chart, stand-in player | `node .scratch/gen.mjs` | written |
| 17:52:50 | validate by hand (1) | `validate --strict` | 9 errors (prompts and standins.json not written yet), 2 warnings (D2) |
| 17:53:40 | wrote prompts and stand-ins; validate by hand (2), static check (1) | `validate --strict`; `check.sh --static` | 7 errors: `notice` declared on agent states (A2), two file cells (D2), the computed write path |
| 17:54:17 | fixed them, put schemas on the leaves, wrote `cases.json`; static check (2) | `check.sh --static` | ok, 8 warnings; every hand case as expected |
| ~17:55 | wrote the fakes (`repo`, `gh`), tried `gh` by hand, ran the project's test | `fixtures/bin/gh …`; `node --test` | works; 1 pass |
| 17:55:31 | path generation in a copy (1) | `check.sh --static --paths` | 1 generated, not ended: required parameters left out, run refused |
| 17:56:07 | trial paths written; generation (2) and full run (1), in copies | `check.sh --static --paths`; `check.sh` | 1 generated, PASS; full run stopped on 3 rule findings |
| 17:57:00 | tightened the rules, wrote `MAPPING.md`; static (3), full run (2) | `check.sh --mapping`, `--static`, `check.sh` | mapping ok, static ok; full run stopped on 1 finding (`ticketFiles`) |
| ~17:57 | a combined edit-and-check command was refused by the permission mode | – | nothing ran; edits redone with the file tool |
| 17:58:01 | dropped `ticketFiles`, which nothing read; static (4), full run (3) | `check.sh --static`, `check.sh` | ok, 5 warnings; 11 of 11 PASS |
| 17:58:27 | named the untaken branches in the paths; full run (4), generation (3), sequence | `check.sh`, `check.sh --static --paths`, `sequence` | 11 of 11 PASS, 10 of 10 branches; 1 generated, 23 not |
| 17:59:01 | wrote `RESULT.md`; mapping, static (5) | `check.sh --mapping`, `--static` | ok; ok, 5 warnings |

FRICTION: `check.sh --static` calls RULE lines warnings, but the full `check.sh` stops on the same lines (LAYERS FAILED). I made the rules tighter instead of explaining the lines.

FRICTION: the case generator fills any list a rule maps over with `["x"]`, whatever its schema says, so a `set` over a list of objects always "fails". `ticketFiles` turned out to be unread, so I removed it.

FRICTION: the D2 check does not count a leaf's file input marked `"required": false` as a use, so a file two states share must not be declared at the root. I left `source.md` and `codebase.md` to their leaves; the sequence diagram misses those reads too.

FRICTION: a `schema` in a composite's `cells` is not read when rules are typed, so a counter was a double and `position - 1` failed. I repeated the schema on the leaves.

FRICTION: MISSING OUTPUT does not match a computed write path with its declared pattern. I marked the output `"required": false`.

FRICTION: the path generator tries one start parameter at a time and leaves required ones out of the path, so a decision on several parameters blocks nearly every path. I wrote trial paths.

Totals: 2 validate attempts by hand; 12 check runs (5 static on the work folder, 3 static with paths and 4 full runs on copies); wall time about 11 minutes.
