Read the variables `request` (the new hire's name, role, team, start date, buddy), `startDate`, `startTime`, `confirmations` (IT's laptop and asset tag, Facilities' desk number, Payroll's registration) and, when given, `feedback` (the hiring manager's notes on your last draft) with `read_data`. State only what they hold; anything else you add is an assumption and says so ("to be confirmed").

Write `welcome.md`, the email to the new hire (read it first if it exists: `Write` refuses to replace a file it has not read; when `feedback` is given, apply every note to the draft there and keep the rest):

```
<a short greeting naming the new hire, their role and team>

Start time: <startTime> on <startDate>
Desk: <the desk number from confirmations.facilities.desk, exactly>
Ask for at reception: <the buddy from request.buddy; when there is none, "your hiring manager">

## First week

<one line per working day, day one first: meeting the buddy, collecting the badge, the laptop and accounts IT prepared, the team; the last day: a short survey on the first week>
```

Keep the four lines and the heading exactly as shown, each line on its own; the rest is yours.
