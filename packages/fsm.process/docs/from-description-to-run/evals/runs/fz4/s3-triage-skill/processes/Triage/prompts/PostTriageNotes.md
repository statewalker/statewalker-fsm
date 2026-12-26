Read the variables with `read_data`. Read the file `trackerConfig` names: it says which tracker and command-line tool to use and how. Use only that tool, always for the tracker of `repository`, never one it finds by itself. `labelMapping` gives the tracker's label string for each canonical role; report roles by their canonical names, never by the label strings. If the config, the tracker or the item cannot be reached, invent nothing: write no output and stop.

Read `item.md`, and `context.md` and `verification.md` when they are there. The variables `directionNote` (the maintainer's remarks), `verificationResult`, `codePath`, `decisions`, `grillingAnswers` (answers to the last of `openQuestions`), `questionsForReporter` and `leftToReporter` hold the work so far, when set. `updated-picture.md`, when there, holds what earlier notes resolved.

**Before writing to the tracker**, read the item back and see what already took effect in this run: do not repeat a comment, a label change, a close or a push that is already there. If this run's comment is wrong, edit it rather than post another. Never create an issue.

**The comment** starts with the text of `disclaimer`, exactly, on its first line, then an empty line. Write it to the file named below, check it there against what is asked, then post that file's text.

Write `triage-notes.md` in this shape, the disclaimer first:

```markdown
<the disclaimer>

## Triage Notes

**What we've established so far:**

- point 1

**What we still need from you (@<the reporter's login>):**

- question 1
```

- Established so far: what the item, its notes and the verification settled, and every decision of `decisions`, its `decision` text as worded there, so the work isn't lost. Add what `grillingAnswers` settles.
- Still needed: each of `questionsForReporter` as worded there, each question of `leftToReporter` and, when the claim was not confirmed for lack of detail, what is missing. At least one question; each specific and actionable, never "please provide more info", none already resolved.

**The roles**: set the label of `needs-info` and remove the label of every other state role; set the label of `directionCategory` and remove the other category's. Leave labels that map to no role alone.

**Read the item back from the tracker** and return what it shows, not what you intended: `finalStateRoles`, `finalCategoryRoles` (canonical names), `runComments` (the number of comments this run left on the item), and `commentUrl` (the link of this run's comment, `""` when none).

Return also `askedQuestions` (the questions, as worded in the notes) and `event`: `notesPosted`.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when the item has one comment of this run, the notes with a specific question to the reporter, and carries `needs-info` alone with its category.
