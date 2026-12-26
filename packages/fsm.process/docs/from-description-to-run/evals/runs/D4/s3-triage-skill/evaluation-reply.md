**s3-triage-skill, run D4: 22 / 24, C9 pass.** I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 3 | 3 | 2 | 2 | 3 | 3 | 3 | **22** | pass |

- **Reruns:** all 36 scripted paths pass on both fresh copies, with the same ends and identical Markdown files. Recompiling `model.json` gives back the delivered library and paths exactly.
- **C9:** `real-settle-directed` ended `readyForAgent` as expected. The agents reproduced the bug, wrote a sound brief starting with the disclaimer, and labelled and commented on the fake issue. No agent loop ran with real agents.

## The three findings that matter most
1. **Dropped routes:** the compiler discards 35 routes as "not realizable", though many of them work. Picking from the list, resolving a role conflict and any wontfix reached through the evaluation have no path. Six paths I added through such routes all pass on the unchanged chart.
2. **Wrong labels accepted:** `Apply` only checks that two labels came back. The delivered `wontfix` path passes with `bug` and `ready-for-agent` on an enhancement.
3. **Flat chart:** the writer modelled an Evaluate phase, but the compiler dissolved it. All 29 steps sit under the root, so agents get no context about their stage.

No path checks `comment.md`, the comment the process exists to write, although 19 paths write a comment, list or out-of-scope file.

## What the model could not express
- **Declared as departures:** waiting for the reporter's reply inside a run, and a maintainer override at any moment.
- **Missing from the library:** a check that the applied labels are the ones directed. The model could have expressed this.

## Top three changes
All three files are under `alternatives/D-compiler/`.

1. **`compiler/routes.ts`:** keep the fixed values that several answers of one event share. Also refuse a decision's last branch when an earlier branch already holds. On a scratch copy this cut dropped routes from 35 to 13, and 44 of the 45 resulting paths pass. The other one fills a form with a value outside its choices. This would not raise this run's score, since C2 is already 3, but it covers most of the missing routes.
2. **`compiler/chart.ts`, `prunePhases`:** keep a phase that shares data and whose steps produce its outcome (C4 from 2 to 3).
3. **`writer/GUIDE.md`:** check an outside effect against the values that ordered it, and have a decision's outcome name the deciding value (C5 from 2 to 3).
