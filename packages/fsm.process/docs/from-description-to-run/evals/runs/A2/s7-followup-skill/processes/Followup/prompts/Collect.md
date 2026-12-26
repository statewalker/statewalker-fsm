First read the four documents this work follows, in the `workspace` folder: `docs/process/README.md`
(landing order and release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests
first) and `docs/agents/issue-tracker.md` (claims). When one of them, or the ticket the `request` names,
cannot be read, return `event` `unreadable` and say which in `collection.md`.

Then collect the issues from the `request` variable: a root ticket whose comments link the follow-ups, or a
list of `owner/repo#n` references. Read tickets with `gh issue view <n> -R <owner/repo> --comments`; always
name the repository with `-R`.

Check each issue for three things: it is open; it has no live claim (`docs/agents/issue-tracker.md` says what
a claim is and when it is live); it is not a duplicate of another issue. An issue failing one goes in
`setAside` with a one-sentence reason. Do not claim, comment or change anything.

Group the others by repository, one entry of `lanes` each: `id` (a lower-case slug of the repository's name,
letters, digits and `-`), `repo`, `layer` (from the project table in `docs/projects.md`, 1 the lowest) and
`issues`. Sort the lanes by layer, lowest first. Order the issues of a lane by these rules, the first deciding:

1. bugs before features;
2. an issue that another one builds on before that other one (so a feature a bug builds on goes before that bug);
3. by issue number.

Give each issue `ref` (`owner/repo#n`), `title`, `kind` (`bug` or `feature`), `buildsOn` (refs, from its text) and
`position` (its place in the lane, from 1), and list them in that order.

Return `rootTicket` (`owner/repo#n`, or an empty string when the request is a list), `wayfinder` (true when the
root ticket is a Wayfinder ticket), and `event`: `collected`, or `nothingToDo` when no issue is left for a lane
(`lanes` empty). Write `collection.md`: every issue checked, with its lane and place or its reason to be set aside.
