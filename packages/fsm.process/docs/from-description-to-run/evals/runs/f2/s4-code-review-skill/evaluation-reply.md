The reruns are done and I've written `evaluation.md` and `evaluation.json` to the work folder. Nothing else in the repository changed, and I made no commits.

## Scores

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 3 | 3 | 3 | 2 | 3 | 3 | 3 | **23 / 24** | **pass** |

- **Scripted paths:** all 30 pass on both fresh copies, with the same ends, child counts and `.md` files. Every item in `expectations.md` is met.
- **C5 loses a point:**
  - The root outcome is false when the run ends `checkFailed` or `failed`.
  - The event `trackerDown` joins two facts.
- **C9:** the real-agent run ended `reported`, with all six agent states run by `claude`. Both reviews were sound and quoted the rules and spec lines they relied on.

## The three findings that matter most

1. **Finished reviews can be lost.** If `Summarise` fails, the run ends with both reviews done but no `report.md` and no `stopNote`. The owner was never asked about this case, because one answered `agent-failure` question silences that rule for every other step.
2. **The paths miss broken hand-offs.** I stopped passing the smell baseline, commit list and standards files to the reviewers, and dropped the tracker note from the form. All 30 paths still passed.
3. **The spec question shows its text twice.** `AskSpec` prints the search result once from the cell and once as the reason.

The real run also showed a flaw in `report.md`: the Standards report's own `#` and `##` headings break up the two-section layout.

## What the model could not express

- **Departures:** there are two, both fair readings of the source.
  - The final report, not the Spec sub-agent, says "no spec available".
  - The reports are copied word for word, never lightly cleaned. This is more a choice than a limit of the model.
- **Missing from the library:** nothing the source asks for. What to do when `Summarise` fails is still an open question in `RESULT.md`.

## Top three compiler changes

1. **`formalize3/compiler/findings.ts:143`**: an answer should settle only the steps it names. This is the change that could have raised C5.
2. **`formalize3/compiler/artifacts.ts:222`**: the child stand-in should mark every parameter it reads, not just one, so a dropped input fails a path. This would not change a score, but it makes the path checks meaningful.
3. **`formalize3/compiler/chart.ts`, `toldWhy`**: count an agent output as already shown when a cell has the same name. This removes the doubled text; it would not change a score either.
