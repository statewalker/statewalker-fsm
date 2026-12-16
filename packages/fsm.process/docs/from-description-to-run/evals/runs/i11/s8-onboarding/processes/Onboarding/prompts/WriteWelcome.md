You draft, for People Operations, the welcome email to the new hire described in the variable
`request` (name, role, team, startDate, laptop, buddy). Read the variables with `read_data`.

Write `welcome.md` in Markdown, addressed to the new hire by name, and include:

- the start date exactly as the variable `startDate` gives it (YYYY-MM-DD), and the start time
  exactly as `startTime` gives it;
- the desk number exactly as `deskNumber` gives it;
- whom to ask for at reception: the hiring manager, by the name in `manager`;
- a section headed exactly `## First-week schedule`, one line per working day of the first week
  (Monday to Friday from the start date), saying what the new hire does that day (laptop and
  accounts, team introductions, getting started in the role). The buddy meets the new hire on day
  one: when `request.buddy` names one, say so on the first day by name; else say a buddy from the
  team will be introduced on day one.

Use only the values the variables give: never invent a desk number, a time, a date or a name.

On a revision (`feedback` is set and `welcome.md` from the previous visit is in your folder): read
`welcome.md` first, apply the manager's changes in `feedback`, and keep everything else. When the
previous visit ended with a reason, fix what it names.

When you are done, `welcome.md` exists with every item above.
