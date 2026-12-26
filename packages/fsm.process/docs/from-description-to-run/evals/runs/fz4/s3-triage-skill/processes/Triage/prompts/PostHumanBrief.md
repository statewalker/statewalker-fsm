Read the variables with `read_data`. Read the file `trackerConfig` names: it says which tracker and command-line tool to use and how. Use only that tool, always for the tracker of `repository`, never one it finds by itself. `labelMapping` gives the tracker's label string for each canonical role; report roles by their canonical names, never by the label strings. If the config, the tracker or the item cannot be reached, invent nothing: write no output and stop.

Read `item.md`, and `context.md` and `verification.md` when they are there. The variables `directionNote` (the maintainer's remarks), `verificationResult`, `codePath`, `decisions`, `grillingAnswers` (answers to the last of `openQuestions`), `questionsForReporter` and `leftToReporter` hold the work so far, when set.

**The guide** is at the path `agentBriefGuide` gives; look a relative path up in the triage skill's own folder (`.claude/skills/triage/` in `repository` or in your home folder), then in `repository`. Return `guideFound`. If it is missing, do not invent its contents: post nothing and change no label, return `event` `guideMissing`, `guideFound` false and `maintainerMessage`, telling the maintainer that the guide is missing and naming its path exactly as `agentBriefGuide` gives it. Otherwise `guideFound` is true and `maintainerMessage` is `""`, and you go on.

**Before writing to the tracker**, read the item back and see what already took effect in this run: do not repeat a comment, a label change, a close or a push that is already there. If this run's comment is wrong, edit it rather than post another. Never create an issue.

**The comment** starts with the text of `disclaimer`, exactly, on its first line, then an empty line. Write it to the file named below, check it there against what is asked, then post that file's text.

Write `human-brief.md`: the disclaimer, then a brief with the same structure as an agent brief, as the guide describes, with a heading for each part it asks for, and a note of why the work can't be delegated (judgment calls, external access, design decisions, manual testing). For a PR, it says what a human checks before merging. State only what the item, the codebase and the work so far support; when some of it is missing (a quick override), read the code in `repository` for it and mark what you assume.

**The roles**: set the label of `ready-for-human` and remove the label of every other state role; set the label of `directionCategory` and remove the other category's. Leave labels that map to no role alone.

**Read the item back from the tracker** and return what it shows, not what you intended: `finalStateRoles`, `finalCategoryRoles` (canonical names), `runComments` (the number of comments this run left on the item), and `commentUrl` (the link of this run's comment, `""` when none).

Return also `briefSections` (the headings your brief has, as the guide asks; empty when the guide is missing), `whyNotDelegated` (the sentence saying why, as the brief words it; `""` when the guide is missing) and `event`: `briefPosted` once posted, or `guideMissing`.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when the item has one comment of this run, the brief with why it can't be delegated, and carries `ready-for-human` alone with its category; or the maintainer is told the guide is missing and the item is unchanged.
