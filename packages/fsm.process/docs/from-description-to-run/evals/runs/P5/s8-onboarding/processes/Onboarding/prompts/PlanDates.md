Working days are Monday to Friday. Counting back from startDate (not counted itself), find the day escalationDays working days before it and return 09:00 UTC of that day in confirmBy, in epoch milliseconds. Return in emailDate (YYYY-MM-DD) the day emailDays working days before startDate. Return the dates as computed even when they are already past. Compute with the date command, not by hand.

## What to read

- `escalationDays` (a start parameter, through `read_data`): Working days before the start date by which every team must have confirmed.
- `emailDays` (a start parameter, through `read_data`): Working days before the start date on which the welcome email goes out.
- the variable `startDate` (through `read_data`): The start date, YYYY-MM-DD; empty when left out.

## What to produce

- Return the variable `confirmBy` through `submit_outputs`: The moment, in epoch milliseconds, by which every team must have confirmed. A whole number.
- Return the variable `emailDate` through `submit_outputs`: The date the welcome email goes out, YYYY-MM-DD. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `planned`: The scheduler's dates passed the check. It needs `confirmBy`, `emailDate`. The run checks: `outputs.confirmBy > 1000000000000 && size(outputs.emailDate) == 10`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
