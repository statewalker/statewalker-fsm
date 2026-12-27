**21 out of 24, and C9 passes.** C9 only covers the real-tracker branch, though: with a real agent, the local-files branch can't publish.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 1, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 21, "C9": "pass" }
```

All 19 scripted paths pass on both fresh copies, and their traces are identical. In the C9 run (`real-as-given`, expected end `published`), two issues were created with blockers first, labelled and linked, and nothing closed or edited the parent issue.

## Three findings that matter most
1. **`PublishFiles` can't write files (high).** Its only tool is `read_data` (`process.fsm.json:1520`). I ran the local branch with a real agent: it wrote nothing and ended `publishStopped`. With only `Read` and `Write` added, the same path ended `published` with correct ticket files.
2. **The checks can't see that fault (high).** `publish-files-revised` passes with no file under `.scratch`. The only generated real-agent path takes the tracker branch, so `PublishFiles` and `ReportPublished` never run for real.
3. **`ReportPublished` offers the same event twice (medium).** The compiler renamed two outcomes to `publishStopped`, so the second rule can never fire and the prompt gives one event two meanings.

## What the model could not express
It declares no departures, but I found two gaps:
- **Files written outside the run:** it can't say that a step writes files into a folder such as `<repository>/.scratch/…`. The missing tool and the untested path both follow from this.
- **Whether publishing happened:** both publishing checks test only the record the agent returns, not the issues or files themselves.

The library therefore lacks one thing the source asks for: working publication to local files.

## Top three changes
1. **`formalize3/model.schema.json` and `compiler/chart.ts` (`toolsOf`):** let a step declare files it writes under a folder parameter, and give it `Read` and `Write` from that. Also have `compiler/completeness.ts` report a step told to write files that has no tool to do so.
2. **`formalize3/compiler/artifacts.ts`:** make the stand-in write the files and the path check them. Generate one real-agent path for each branch that changes something outside.
3. **`formalize3/compiler/model.ts`:** merge or refuse outcomes that become the same event. In `writer/GUIDE.md`, ask that outcomes name the effect itself, and that publishing steps sharing data form a phase.

I wrote `evaluation.md` and `evaluation.json` (8 findings) into the work folder, changed nothing else in the repository and made no commits.
