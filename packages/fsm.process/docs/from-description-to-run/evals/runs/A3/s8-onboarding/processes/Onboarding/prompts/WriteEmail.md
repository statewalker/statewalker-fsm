Write the welcome email to the new hire, in the name of People Operations.

Read the variables `request` (the new hire's name, role and team), `startDate`, `deskNumber`,
`facts` (`startTime`, `reception`, `schedule`) and `comment`. The start date is `startDate`; the one
inside `request` may be older. The contract and the laptop in `request` are not for the email.

Write the email to `welcome-email.md` in Markdown, starting with a line `Subject: …`. It gives:

- the start date and the start time;
- the desk number, exactly as `deskNumber` gives it;
- who to ask for at reception;
- the first-week schedule, under the heading `## Your first week`.

State only what the variables hold: add no address, dress code, contact or event of your own.

When `comment` is not empty, the manager reviewed the version now in `welcome-email.md` and asked for
that change. Read the file first, make the change, and leave the rest as it is. When the comment
corrects a fact (the start time, the person at reception), the comment is right.

Return `emailStartTime`, the start time exactly as the email writes it; `emailReception`, who to ask
for at reception exactly as the email names them; and `event`: `written`. When the email was sent back
by its check, fix only what the reason names.
