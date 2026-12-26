The D2 run scores **20 out of 24, and C9 fails**. All 46 scripted paths pass on both fresh copies with identical results. The generated real-agent path stops at a form it has no answer for.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 3, "C4": 2, "C5": 2, "C6": 2, "C7": 3, "C8": 3 }, "total": 20, "C9": "fail" }
```

**C9:** `real-ready-for-agent` sends "Let's look at #42", which the real agent correctly read as a full triage. The path only answers the quick-move form, so the run waits at `Triage/Direct`. The fault is in the path, not the process: my corrected full-triage path ended `readyForAgent` with 8 real agent states, a reproduced bug and a sound brief.

## Three findings that matter most
1. **The real-agent path contradicts its own request.** The compiler copies the first successful scripted path, and that route exists only because a stand-in returned "override".
2. **The chart is flat.** All 31 leaves sit directly under the root, so agents get no context between the root and their own state. The compiler dissolved the writer's one phase, and the writer then deleted phases altogether.
3. **The scripted paths miss the main routes.** Every path to ready-for-agent, ready-for-human, needs-info or wontfix uses the quick move. Every full triage that completes ends in needs-triage. Picking an item from the list, PRs and items returning from needs-info are never run.

Two smaller faults affect correctness:
- **Wrong category accepted:** the `wontfix` path passes with category `enhancement` while the tracker shows `bug`.
- **Possible double posting:** a retried apply step can post its comment twice. I read this from the prompts and did not see it in a run.

## What the model could not express
- **Declared as a departure:** "The maintainer can override at any time", because a run cannot be interrupted between forms.
- **Declared out of scope:** the reporter's reply moving needs-info back to needs-triage; a later run picks it up.
- **Not declared:** the link between the request's text and the outcome an agent draws from it, which is the cause of finding 1.
- **Not declared:** a phase entered at two different inner steps.

## Top three changes
Files are under `alternatives/D-compiler/`.

| Change | File | Raises |
| --- | --- | --- |
| Build the real-agent path from a route that fits the request, and answer every form it can open | `compiler/compile.ts:100-103`, plus a parameter example per outcome in `model.schema.json` | C9 |
| Ask for a phase for each numbered source step whose branches share a file, entered at its first step | `writer/GUIDE.md:12`, with a better hint in `compiler/model.ts:165` | C4, C5 |
| When a route is dropped, search for another, and cover each end from both modes | `compiler/artifacts.ts:168`, `compiler/routes.ts` | C2 |

I tried the second change on a copy. An "apply the outcome" phase of 13 leaves compiled, was kept and passed strict validation once it had a single entry, though the compiler declared no outputs on it.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
