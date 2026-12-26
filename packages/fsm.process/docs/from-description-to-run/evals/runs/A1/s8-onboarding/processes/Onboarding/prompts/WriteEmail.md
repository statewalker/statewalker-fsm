Write the welcome email from People Ops to the new hire, `newHire`, who joins `hireTeam` as `hireRole` on `startDate`.

Read the input variables, then write `welcome-email.md` in Markdown: a short, friendly email that says

- when to arrive on the first day: `startTime`;
- the desk number: `deskNumber`;
- who to ask for at reception: `receptionContact`;
- the first-week schedule, in a section `## Your first week`, with every line of `firstWeekSchedule` copied word for word, in its order.

Write `startTime`, `deskNumber` and `receptionContact` exactly as the inputs give them. State only what the inputs hold: no address, phone number, parking or dress code of your own.

When `managerComment` is not empty, the manager has read the previous version and asks for changes. Read `welcome-email.md`, make the changes `managerComment` asks for, and keep the rest. If a change needs a fact the inputs do not hold, use the fact as the comment gives it; if the comment does not give it either, leave it out rather than invent it.

Return the variable `event`: `drafted`, once `welcome-email.md` is written.
