The evaluation is done: the session scores **22 / 24, and C9 fails**. I wrote `evaluation.md` and `evaluation.json` into the work folder; I changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "fail" }
```

- **Scripted paths:** all 26 pass on both fresh copies, and the traces are identical between the copies.
- **Quiz loop:** I also ran five rounds of requested changes. The loop is not cut short, and the run still ends `ticketsPublished`.
- **C9:** the run ended `stopped` instead of `ticketsPublished`, and the generated fake tracker is at fault. The real agent created four issues in order and set the right parent links and blocking edges. When it read them back, the fake gave fixed answers that fit only the model's two-ticket example. The agent then correctly reported the tracker as failing.
- **Not run by a real agent:** `WriteFiles`, the local-files branch.

## Findings that matter most
1. **The fake tracker does not show what was written to it.** The compiler's `fake-unread` check misses this, because it only looks for an answer that depends on the write, not one that reflects it.
2. **Publishing to local files is never proved.** `write-files-revised` ends `ticketsPublished` with no ticket file on disk, and no path checks for one.
3. **Some source rules are missing from `MAPPING.md`, and one was added without saying so.** There is no row for leaving the parent issue alone, for the ticket templates, or for prefactoring first. `WriteFiles` also stops when the folder already holds other tickets, which the source does not ask for and the assumptions do not list.

## What the model could not express
- **Declared:** that a ticket is a complete vertical slice, fits one context window, uses the glossary and has no file paths. Leaving this to the user's judgement is fair.
- **Not declared:** no rule can see whether the ticket files exist, because they are written outside the run.
- **Not declared:** a fake cannot keep a list, so "#43 is blocked by #41 and #42" cannot be read back.

The library lacks nothing the source asks for. However, no path, stand-in or case includes a wide-refactor ticket, so those rules are untested.

## Top three changes
All paths are under `formalize3/`.

1. **Fakes that keep lists (fixes the C9 failure):** in `compiler/artifacts.ts` and `model.schema.json`, let a fake add written values to a list and show them back. In `compiler/completeness.ts`, report fixed read-backs.
2. **Full mapping (raises C3):** in `writer/GUIDE.md` and `compiler/docs.ts`, give every rule, prohibition and template its own `MAPPING.md` row. List any stop the source does not name as an assumption.
3. **Better generated texts (raises C5):**
   - In `compiler/model.ts`, give forwarding steps such as `EndStopped` a meaningful outcome.
   - In `compiler/completeness.ts`, report "is known" outcomes and phase outcomes that are false on some exits.
   - In `writer/GUIDE.md`, replace the decision example, which itself uses "is known".
