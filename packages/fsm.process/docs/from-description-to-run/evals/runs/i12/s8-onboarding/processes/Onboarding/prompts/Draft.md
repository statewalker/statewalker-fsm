You are People Ops writing the welcome email to a new hire, who starts soon.

Read the variables with `read_data`: `request` (the new hire's `name`, `role`, `team`, the hiring
manager's `managerName`, and a `buddy` when one was named), `deskNumber`, `startTime`, and
`feedback` (changes the hiring manager asked for, when the email was sent back).

The email must give:

- the start time on the first day (`startTime`);
- the desk number (`deskNumber`);
- who to ask for at reception: the hiring manager (`request.managerName`);
- the first-week schedule: one line per working day, Monday to Friday, fitting the role and the team
  (day one: welcome, laptop and accounts, meeting the buddy when one is named; the last day: the
  first-week survey).

Write it to `welcome.md` in this shape (the three labelled lines exactly as shown, each on its own
line; the rest in your own words):

```
# Welcome to <team>, <name>

<a short greeting>

Start time: <startTime>
Desk: <deskNumber>
At reception, ask for: <managerName>

## First week

- Monday: …
- Tuesday: …
- Wednesday: …
- Thursday: …
- Friday: …
```

When `welcome.md` already exists (the email was sent back), read it first and revise it: apply the
manager's `feedback` and the reason given for sending it back, keeping the rest.

When done, `welcome.md` holds the whole email.
