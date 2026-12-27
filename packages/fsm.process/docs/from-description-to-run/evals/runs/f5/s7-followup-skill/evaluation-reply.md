I've evaluated the f5 `s7-followup-skill` session. It scores **21 / 24**, and the real-agent check (C9) **fails**. I wrote `evaluation.md` and `evaluation.json` into the work folder and changed nothing else in the repository.

**In the real-agent run you asked for, an agent tried to write to GitHub.** The `Claim` agent bypassed the fake `gh` and called the machine's real one. It tried to comment on `acme/core#12`, `acme/app#7` and `acme/app#9`. All three calls failed with HTTP 403, so nothing was posted.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 21, "C9": "fail" }
```

- **Scripted paths:** 59 of 59 pass on both copies, with identical traces and files.
- **Real agent, scored run:** it expected `resolved` and got `waitingOnHuman`, because `Claim` failed as described above.
- **Real agent, second run:** I repeated it with the real `gh` out of reach. All three issues were merged and closed in the fakes, but it also ended `waitingOnHuman`. Both releases stopped at the gate because the fakes disagree with each other.

## The three findings that matter most
1. **A stuck lane loses its open pull request.** The brief tells `FixIssue` to return an open pull request, but the compiler adds a line telling it to leave `pr` out. When I made the stand-in obey that line, the lane started its next issue on the blocked branch, which the source forbids.
2. **The fakes contradict themselves.** `gh pr merge` says "Merged" but the fake `main` never moves, and `npm view` shows the new version before the release. Basic calls such as `gh api` are unknown commands, which is what sent the `Claim` agent to the real `gh`.
3. **The path checks miss wrong data.** Five of six deliberate faults passed all five relevant paths, including ignoring the new branch name the human gives.

## What the model could not express
- **Declared departures:**
  - Lanes are not split into batches of about seven issues.
  - "Lower layers release first" is only a wait inside agent prompts.
- **Not declared:** the gate runs in the lane, not in the parent session as the source says.
- **Missing from the library:**
  - No step can wait on an outside system such as CI or npm.
  - No later step can learn which step failed or why.

## Top three changes to raise the score
Paths are under `formalize3/`.
1. **`compiler/artifacts.ts:78`** (C3): drop the "Only with…" line when another outcome's route needs the value.
2. **`compiler/chart.ts:1022`** (C4): keep a numbered stage of the source as a phase. The compiler dissolved step 6, `HandOff`.
3. **`writer/GUIDE.md`**, with a check in `compiler/completeness.ts` (C3, C4, C5): an outcome names only cells its step reads or writes, and failure routes pass on what is known.

Fixing the fakes would not change the total, but C9 is unlikely to pass without it. Before the next real-agent check, `check.sh` should also hide the real `gh` and its tokens.

I read the f4 evaluation of this scenario before scoring. Some findings overlap with it, and I reproduced each of those here.
