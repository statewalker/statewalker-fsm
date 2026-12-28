**s5-report-generation, n1 (Formalize3): 22 / 24, C9 pass.** I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "C1": 3, "C2": 3, "C3": 2, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3, "total": 22, "C9": "pass" }
```

- **Paths and reproducibility:** all 33 scripted paths pass on two fresh copies, with the same ends, instance counts and `.md` file hashes on both.
- **Real agent:** the session's `real-approved` path ended `approved`. I added a second real-agent path that changes section 2, because the session's path has no loop. It also ended `approved`, and section 1 stayed untouched. Neither run reached `Revise`.
- **Strength of the path checks:** I put four faults into copies of the chart, and the paths caught three. They missed a dropped prefill in the `NameSections` form.
- **Effort:** 3 `Compile`, 3 `Check`, no dead end, 549 s machine time, $3.662.

## The three findings that matter most
1. **A redo can lose a reviewer's note (C3).** If a section accepted with an open note is later changed for another reason, the new reviewer never sees that note. The reviewer is also told that existing departures are no fault, and the notes file is overwritten. The gap can stay in the text but vanish from the appendix. I read this from the prompt and chart; I did not reproduce it in a run. The session's own review found it and left it open.
2. **A false proof in `MAPPING.md` (C5).** The compiler renames `Tell`'s event `told` to `workStopped`, but the acceptance criterion still points to `told`. The table says "Tell sends no told", while `RESULT.md` says nothing is unproven.
3. **Two paths have identical checks.** `judge-sections-to-change-sets` and its `-2` version differ only in their answers, so the prefill they should tell apart is never checked. `check.sh` prints no `AMBIGUOUS` line for them.

## What the model could not express
- No departures are recorded in `model.json`.
- Form fields are flat, so the requester cannot comment on each named section separately. One text goes to all of them.
- A `choice` form carries only a comment, so naming the sections became a second form. A `questions` form with an `enum` field could have avoided that.
- The `childFailed` route exists, but no generated path can reach it.
- The library does not carry old reviewer notes into a redo, which the source's appendix needs.

## Top three changes that would have raised the score
1. **`formalize3/writer/GUIDE.md`** (with `compiler/review.ts`): pass every shared result a redo overwrites into that redo, and send medium open review findings back to the writer. This would raise C3.
2. **`formalize3/compiler/model.ts`** (`normalizeEvents`, with `compiler/acceptance.ts`): rename events in the acceptance references too, and report any that no longer resolve. This would help C5.
3. **`formalize3/compiler/completeness.ts`** (line 50): catch "and" joining two facts, as `scripts/mapping.mjs` already does. `check.sh` flagged `Revise.kept`, but it never became a finding for the writer. This would also help C5.
