The D4r s5 library scores **23 / 24**, and C9 passes with a caveat. The library itself is sound, but its generated paths check far less than their PASS lines suggest.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **Reruns:** all 13 scripted paths pass on two fresh copies, with the same ends, child counts and files.
- **C5, the one point lost:** two decision outcomes say where the process goes next instead of stating a fact that can be checked.
- **C9 caveat:** the skill's `check.sh` stopped all 3 real-agent runs early, because of a bug in the checker. I added the one missing word in a copy of the scripts, and all 3 runs then ended `approved`. One went through a real reviewer fix round. Another rewrote only the named section, adding just the requested sentence.

## The three findings that matter most
1. **The checker stops healthy real-agent runs.** The engine marks a working agent's job `started`, but `trace.mjs:282` doesn't count that as alive, so six quiet seconds end the run. Fix: add `"started"` to that list in `.claude/skills/fsm-process-from-description/scripts/trace.mjs`.
2. **The paths don't check the data.** I made four separate breaks, and all 13 paths still passed each time:
   - dropping the reviewer's notes
   - removing the appendix
   - publishing every section empty
   - giving a redo no change request
3. **A reopened form doesn't say why it came back.** After too many questions or an unknown section name, the requester sees the same message as before. The reason is only in the log.

## What the model could not express
The model declares no departures, and the library lacks nothing the source asks for. Three limits remain:
- A decision's reason never reaches the person whose form it reopens.
- The outline and its approval can't be grouped as a phase, because the compiler dissolves phases whose steps share too little data of their own.
- The model has no way to say what a path must prove, such as "the appendix shows the notes".

## Top three compiler changes
None of these would have regained the lost point; that needs a line in `writer/GUIDE.md` saying a decision's outcome is the fact it settles. These three would improve the library and its checks most (files are under `alternatives/D-compiler/`):
1. **`compiler/simulate.ts` and `compiler/artifacts.ts`:** follow the data the sections share, and check section text, notes, the appendix and redo inputs.
2. **`compiler/chart.ts`:** show the decision's reason in the form it reopens.
3. **`compiler/artifacts.ts` and `check.sh`:** make failure paths really fail, and report a dropped path when no other path reaches its end. The only path to `checkFailed` was dropped, yet the check still said `check: ok`. With the right stand-ins, that path passes.

I wrote `evaluation.md` and `evaluation.json` (8 findings, each with a fix) into the work folder, changed nothing else in the repository and made no commits.
