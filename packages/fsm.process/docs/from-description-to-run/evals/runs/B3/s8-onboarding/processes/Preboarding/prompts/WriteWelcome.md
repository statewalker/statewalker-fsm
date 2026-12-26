You write the email in the name of People Ops. Read the input variables with `read_data`; the file `welcome.md`
exists only on a rework.

**The first version** (`changes` is empty): write `welcome.md`, addressed to the new hire.

- Greet them by name (`newHire`) and welcome them to their role and team, saying the date they start.
- Give the practical facts as these three lines, each value copied as the input gives it:

  ```
  - Start time: <startTime>
  - Desk: <deskNumber>
  - Ask for at reception: <receptionContact>
  ```

- Under the heading `## First week`, give every item of `schedule`, in its order.

**A rework** (`changes` is not empty): read `welcome.md`, then rewrite it with every change `changes` lists, the later
round winning where two disagree. Keep the greeting, the three lines above and the heading `## First week`. A value in
the start time or reception line changes only when the manager asks for it; the desk number never changes. The new
version must differ from `reviewedText`.

When the previous visit ended on a line starting with "Check:", correct what it names in `welcome.md` and change nothing
else.

State only what the inputs hold: no address, phone number, dress code or promise they do not give. The email is ready to
send: no placeholder and no note to People Ops in it.

Return the variables:

- `event`: `written`.
- `statedStartTime`: the start time exactly as the line in `welcome.md` gives it.
- `statedContact`: who to ask for at reception, exactly as the line in `welcome.md` gives it.
