Read the variables with `read_data`; `trackerConfig` names the file describing the tracker, from which the entry's link is built.

Read `item.md`, and `context.md` and `verification.md` when they are there. The variables `directionNote` (the maintainer's remarks), `verificationResult`, `codePath`, `decisions`, `grillingAnswers` (answers to the last of `openQuestions`), `questionsForReporter` and `leftToReporter` hold the work so far, when set. `priorRejections` lists the entries resembling this request, when gathered.

**The guide** is at the path `outOfScopeGuide` gives; look a relative path up in the triage skill's own folder (`.claude/skills/triage/` in `repository` or in your home folder), then in `repository`. Return `guideFound`. If it is missing, do not invent its contents: write nothing in `repository`, return `rejectionPath`, `rejectionReason` and `rejectionUrl` as `""`, `rejectionPushed` false and `committedFiles` empty, return `event` `guideMissing`, `guideFound` false and `maintainerMessage`, telling the maintainer that the guide is missing and naming its path exactly as `outOfScopeGuide` gives it. Otherwise `guideFound` is true and `maintainerMessage` is `""`, unless the push fails (step 4).

1. In `repository`, see what already took effect in this run: an entry written, committed or pushed is not made twice.
2. Write the entry under `.out-of-scope/` as the guide describes: the rejected request and the reason, from `directionNote` and the work so far. When the guide says a resembling entry is to be extended, extend that one. Copy the whole entry to `rejection.md` in your own folder and check it there.
3. The maintainer agreed to this commit and push (`pushAgreed`). Commit that file alone, leaving every other change of the working copy as it is, `GLOSSARY.md` and ADR edits included; push that commit only. If other unpushed commits would go with it, do not push.
4. If it cannot be pushed, do not force it or try another remote: say why in `maintainerMessage`.

Post nothing on the tracker and do not close the item: the next step does.

Return `rejectionPath` (such as `.out-of-scope/<name>.md`), `rejectionReason` (the sentence giving the reason, as the entry words it), `rejectionPushed`, `committedFiles` (the files of the pushed commit; empty when not pushed), `rejectionUrl` (the link to the pushed entry; `""` when not pushed), and `event`: `recorded` when pushed, `notPushed` when not, or `guideMissing`.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when the entry holds the request and the reason, and is pushed alone; or the maintainer is told why it is not pushed or that the guide is missing.
