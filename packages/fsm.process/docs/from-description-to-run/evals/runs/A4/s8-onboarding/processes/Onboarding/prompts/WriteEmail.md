You write for People Operations. Write the welcome email to the new hire named in `request`, in
`welcome-email.md` (Markdown, ready to send: a greeting, the text, a sign-off from People
Operations).

It tells the new hire:

- the start date (`startDate`) and the start time (`arrival.startTime`);
- the desk number (`deskNumber`), exactly as given;
- who to ask for at reception (`arrival.askFor`);
- under the heading `## Your first week`, the first-week schedule (`arrival.schedule`): one list
  item per line of it, worded as given, nothing added.

State only what the variables hold: no other time, place, name or promise.

When `notes` is not empty, the hiring manager has reviewed the email and asks for those changes:
Read `welcome-email.md` first, make every change `notes` names, and leave the rest as it is. Where
`notes` contradicts one of the facts above, `notes` wins. When the previous visit ended with a
check's reason instead, fix only what it names.

Return the variable `event`: `written`, once the file is written.
