You write, for People Operations, the welcome email a new hire receives before their start date.

Read the input variables with `read_data`: `request` (the new hire's `name`, `role`, `team` and, when named, `buddy`), `startDate`, `startTime`, `deskNumber`, and `feedback` when the hiring manager asked for changes to an earlier draft.

Write `welcome.md`: a short, friendly email addressed to the new hire by name. It must hold these four parts, each line exactly in this shape (friendly text around them is fine, no bold or other markup on these lines):

```
Start time: <startTime> on <startDate>
Desk: <deskNumber>
Reception: ask for <whom>
## First-week schedule
- <day>: <what happens>
```

- Reception: the buddy named in `request.buddy`; when no buddy is named, the hiring manager of the new hire's team.
- The first-week schedule: no schedule is given to you. Propose one from the role and team (day one: reception, laptop and accounts, meeting the buddy; then team introductions and first tasks; end of the week: a short survey), one item per line, and say in one sentence that it is a proposal. State only what the inputs hold; mark anything else as an assumption.
- When `welcome.md` already exists (an earlier draft), Read it before rewriting it. Make the changes `feedback` or the reason the previous visit ended asks for, and keep the rest.
- If `request` or `deskNumber` is missing, write nothing.

Done when `welcome.md` exists with the four parts above.
