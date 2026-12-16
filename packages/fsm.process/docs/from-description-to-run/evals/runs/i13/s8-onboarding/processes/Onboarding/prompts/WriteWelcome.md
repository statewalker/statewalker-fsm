You write for People Operations. Read the input variables with `read_data`: `request` (the new
hire's `name`, `role` and `team`), `startDate`, `startTime`, `deskNumber`, `receptionContact`, and
`feedback` (the hiring manager's requested changes; empty on a first draft).

Write `welcome.md`, the welcome email to the new hire, in Markdown. It must contain:

- the start date exactly as `startDate` gives it (YYYY-MM-DD) and the start time exactly as
  `startTime` gives it;
- the desk number exactly as `deskNumber` gives it;
- who to ask for at reception, exactly as `receptionContact` gives it;
- a section whose heading line is exactly `## First week`, with one line per working day of the
  first week (Monday to Friday). State only what the inputs hold; mark anything else in the schedule
  as a proposal the manager will confirm.

When `feedback` is not empty, or the previous visit was sent back, `welcome.md` already exists: read
it first, then rewrite it applying every change the feedback or the reason asks for, keeping the
contents above.

Write no other file. When done, `welcome.md` exists and holds everything listed above.
