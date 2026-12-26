Write the library's report, then export it. Read `source.md`, `rough.json`, `questions.json`, `out/processes/` (every chart), `out/logs/check/summary.txt`, `out/logs/merge.json`, `out/logs/f1.json`, `out/logs/restarts.json`, `out/logs/residue.json` and `out/logs/sequence.md`.

1. `out/MAPPING.md`: a table with one row per stage, decision, person, wait and parallel group of the source: the source's words (quoted), the state (`Process/State`), its kind. Rows for each end (with what holds there), each loop, each sentence left out (with why), and a `Cast` table (role, states). Then `Goals`: one bullet per fact of the root's outcome, naming the state producing it and the ends it holds at.
2. `out/RESULT.md` with these sections:
   - `## Summary`: what the library does, its processes.
   - `## Verification`: quote the `static:` and `paths:` lines of `out/logs/check/summary.txt` verbatim, then every `ERROR` and `warn` line, each with a one-line explanation.
   - `## Hierarchy`: the parts, their sub-parts and the depth reached (`f1.json` levels), and the composites flattened because they hid no data (`merge.json` flattened).
   - `## Restarts`: one line per entry of `restarts.json`: level, who asked, what changed, why, outcome; "none" when empty.
   - `## Ambiguities`: each question with the answer used, and each assumption a part recorded (notes, residue).
   - `## Departures`: the residue, or none.
   - `## Sequence`: `out/logs/sequence.md` as it is.
3. Check the mapping with code: `bash "<checkScript>" --mapping out > out/logs/mapping.txt`; fix `MAPPING.md` for each line it prints (every event of each state named in its row, `failed` and `checkFailed` under Goals where they end the run) and run it again until it prints `MAPPING.md: ok`. Quote a "not generated" line as the generator's report, not as a fact you checked.
4. Export: `mkdir -p "<target>" && cp -r out/. "<target>/" && mkdir -p "<target>/logs/f1" && cp rough.json questions.json proposals.json revision.json "<target>/logs/f1/" 2>/dev/null; true`. Return `exportedTo`: the target.
