# Processes rebuilt from the shared mailbox

The mails show **two processes**, new-hire onboarding and SEV1 incident response, across **five cases**. Most rules were seen only once or twice, so treat them as observed practice, not policy. "Coordinator" appears to be an assistant working from a runbook that is mentioned but not shown (guess).

**Possibly still open:**
- Nobody confirmed that Ines Duarte's accounts, laptop, badge, desk or payroll setup were undone.
- The 14 Jan outage has no recorded outcome.
- Incident follow-ups have no named owners.

**How to read the evidence:** [case, date and time · *n of m*] means seen in *n* of the *m* cases where the situation arose. All dates are 2027.

| Code | Case |
|---|---|
| **T** | Tom Berg onboarding |
| **I** | Ines Duarte onboarding |
| **C1** | checkout-api incident, 12 Jan |
| **C2** | checkout-api incident, 13 Jan |
| **C3** | checkout-api incident, 14 Jan |

---

## Process 1: New-hire onboarding

**Purpose (inferred):** have equipment, accounts, desk, pay and a plan ready for a hire with a signed offer, and check that the first week went well.

**Who takes part:** Coordinator, hiring manager (Maya), IT, Facilities, Payroll, People Ops (Priya), buddy (Karl, Lena), new hire, Head of People (Hugo, on escalation).

### Main flow

1. **Ask the manager for the request.** Required: name, role, team, start date, laptop (Mac or Linux). Optional: buddy, signed contract file. [T, I 11 Jan 09:00 · 2 of 2. *Guess:* the 09:00 mail with no name is Tom's]
2. **Return an incomplete request**, naming what is missing. Nothing starts until it is complete. [T 11 Jan 10:00 · 1 of 1]
3. **Send IT, Facilities and Payroll their tasks at the same time.** [I 11 Jan 10:00; T 11 Jan 11:30 · 2 of 2]
   - IT orders the laptop, creates email, chat and code hosting accounts, and returns the asset tag.
   - Facilities prepares the badge and desk, and returns the desk number.
   - Payroll registers the contract and confirms.
4. **Deadline for all three: 5 working days before the start.** 09:00 UTC was stated for Ines, no time for Tom. [I 11 Jan; T 11 Jan · 2 of 2]
5. **Get the welcome email details:** start time, reception contact, desk, buddy, first-week schedule.
   - Time and reception contact come from People Ops. [T 13 Jan 18:00; I 20 Jan 13:00 · 2 of 2]
   - The schedule comes from the manager [T 13 Jan 18:00; I 20 Jan 11:00 · 2 of 2], though Priya supplied Ines's [I 20 Jan 13:00].
6. **Manager reviews the draft.** If they are silent by the review deadline, it goes as it stands. [I 20 Jan 13:00; T 27 Jan 17:00 · 2 of 2]
7. **Send the welcome email on the Wednesday before a Monday start.** [I 27 Jan; T 3 Feb · 2 of 2]
8. **Tell the buddy** the date, and ask them to meet the hire. [I 18 Jan; T 19 Jan · 2 of 2]
9. **On day one, ask the buddy whether they met the hire** (yes or no). [T 8 Feb 11:00 · 1 of 1]
10. **On the first Friday, survey the hire:** rating from 1 to 5 plus a comment. [T 12 Feb 14:00 · 1 of 1]
11. **Rating of 2 or below:** People Ops holds a follow-up conversation, ideally by the next Wednesday. Onboarding stays open until then. [T 12 Feb 17:00 · 1 of 1]
12. **Close** once the follow-up is held, and tell the manager. [T 15 Feb · 1 of 1]

### Exceptions

**Laptop out of stock**
- Ask the manager to switch or wait. [I 11 Jan, as an instruction to IT; T 11 Jan 14:30, actually used · 1 of 1]
- If they wait, IT retries the next working day, then every working day. [T 11 Jan 16:30, 13 Jan 12:00]
- The manager can switch at any time. [T 13 Jan 14:00 · 1 of 1]

**No buddy named**
- People Ops assigns someone from the team. [request mails 11 Jan; T 19 Jan · 1 of 1]

**Contract file missing**
- People Ops sends it to Payroll. [I 11 Jan, as an instruction; T 11 Jan 11:30 and 13:30 · 1 of 1]

**A team has not confirmed**
- Remind them about every two days. [I 13, 15, 20 Jan · 1 of 1]
- At the deadline, escalate to the Head of People, who moves the start date or cancels. [I 18 Jan 09:00 · 1 of 1]

**Start date moved**
- Existing confirmations carry over, and open deadlines and the email date shift with it. [I 18 Jan · 1 of 1]
- Tell the hire, manager, buddy, all three teams and People Ops. People Ops handles any contract amendment. [I 18 Jan 11:00 and 13:00]

**Manager changes a detail**
- Update the draft, reception (through People Ops) and the buddy, then confirm back to the manager. [T 27 Jan 20:00–22:00 · 1 of 1]
- There are **two rounds of changes** at most. [T 27 Jan 20:00 · 1 of 1]

**Manager does not send the schedule**
- Keep reminding, then send the email with whatever there is. No escalation was seen. [T 13, 15, 19, 22, 25, 27 Jan; 3 Feb · 1 of 1]
- Tom's email listed only a team lunch, and Tom later wrote "nobody told me what to work on". *Guess:* the two are connected.

**Offer withdrawn** [I 28 Jan · 1 of 1]
- People Ops notifies the Coordinator, which had asked to be told. [T 11 Jan; I 18 Jan]
- IT disables accounts, releases the laptop and drops the handover. Facilities cancels the badge and releases the desk. Payroll cancels the registration.
- Tell the manager, buddy, Head of People and People Ops. Any reply to the candidate is People Ops' job.

**Ways to end:** completed (T), or cancelled because the offer was withdrawn (I). Cancellation by the Head of People is offered as an option but never happened.

---

## Process 2: SEV1 incident response

**Purpose (inferred):** get an owner on a critical outage fast, restore service, have someone independent confirm it, and record it.

**Who takes part:** Coordinator, on-call engineer (Ana), backup (Ben), engineering manager (Dan), incident commander (Cleo).

### Main flow

1. **Page on-call** with the symptoms, start time, recent release and a 15-minute acknowledgement deadline. All three pages went out 4 minutes after failures began. [C1 12 Jan 14:02; C2 13 Jan 14:02; C3 14 Jan 02:02 · 3 of 3]
2. **No acknowledgement in 15 minutes: page the backup**, with another 15 minutes. [C1 14:17; C3 02:17 · 2 of 2]
3. **Still nothing: escalate to the engineering manager**, who takes over or assigns someone. The Coordinator then stops: "The runbook stops here". [C3 02:32 · 1 of 1]
4. **Whoever acknowledges owns the incident.** Others coordinate with them before changing anything. [C1 14:23, 14:42 · 1 of 1 for the coordination rule]
5. **Give a diagnosis**, saying what it rests on, and a suggested first action. [C1 14:23; C2 14:02; C3 02:02 · 3 of 3]
6. **Owner replies with one of:**
   - **mitigate:** fix it, then report what was done. [C1, C2 · 2 of 2]
   - **false alarm:** close the incident. [offered in C1–C3, never used]
   - **rediagnose, with the reason:** at most **two**. After that, only the other two choices remain. [C1 14:33–14:52 · 1 of 1]
7. **Give the incident commander a heads-up.** [C1 14:23; C2 14:23 · 2 of 2]
8. **Chase silence.**
   - Check in about every 7–10 minutes. [C1 14:50; C2 14:23, 14:33 · 2 of 2]
   - Then ask the incident commander or a colleague to reach the owner. [C1 15:00; C2 14:33 · 2 of 2]
   - *Guess:* there is no fixed interval.
9. **After a fix is reported, the incident commander checks and answers** "service is back" or "not back". The engineer's own "all green" is not enough. [C1 15:03; C2 14:43 · 2 of 2]
10. **Close only on that confirmation**, then tell those involved. [C1 15:55; C2 17:53 · 2 of 2]
11. **Draft the postmortem**, which is required for SEV1. The Coordinator writes it. [C1 15:55; C2 14:43 and 17:53 · 2 of 2]
    - C1's draft has impact, cause, fix, what went wrong, follow-ups and open questions.

### Exceptions

**"Not back"**
- Return it to the owner with what is still failing, then confirm again after the next fix. [C1 15:15 · 1 of 1]
- Check every region served, not only the one fixed. [C1 15:03, 15:30 · 1 of 1]

**A bare "Noted" or "Acknowledged" after a fix**
- It does not count as confirmation or a decision. [C1 15:43; C2 15:43 · 2 of 2]
- It does count for accepting a page.

**Incident commander unreachable**
- Ask the engineering manager to reach them, name a stand-in or act as one. [C2 14:43 · 1 of 1]
- Keep reminding both. [C2 14:58–17:30]
- Closing without a check would need the manager's explicit decision, recorded as theirs. [C2 15:58 · offered once, not used]

**Owner asks to close early or skip the postmortem**
- Refused. [C2 14:43, 14:48 · 1 of 1]

**Original on-call replies late**
- The backup stays owner and the late responder helps. [C1 14:42 · 1 of 1]

**Ways to end:** resolved and confirmed (C1, C2), handed to the engineering manager with no further follow-up (C3), or false alarm (never seen).

---

## Cases

| Case | About | First mail | Last mail | How it ended |
|---|---|---|---|---|
| **T** | Onboarding Tom Berg, backend developer, Payments, start 8 Feb | 11 Jan 09:00 (*guess*) or 10:00 | 15 Feb 17:00 | **Completed.** Mac changed to Linux (LT-4471), desk 3-17, survey rating 2, follow-up held. The first task from Lena is not confirmed. |
| **I** | Onboarding Ines Duarte, designer, Mobile, start 25 Jan, moved to 1 Feb | 11 Jan 09:00 | 28 Jan 10:00 | **Cancelled**, as Ines took another job. Teams have not confirmed the undoing. |
| **C1** | All checkout requests failing. Reported cause: expired provider certificate | 12 Jan 14:02 | 12 Jan 15:55 | **Resolved** at 15:55. Fix was certificate install (EU, then US) and fewer retries. No corrections to the postmortem arrived. |
| **C2** | Same symptoms. Suspected cause: release 412 (unverified) | 13 Jan 14:02 | 13 Jan 17:53 | **Resolved.** Rollback to 411 reported at 14:43, confirmed at 17:53. |
| **C3** | Same symptoms, overnight | 14 Jan 02:02 | 14 Jan 02:32 | **Unknown.** Neither engineer acknowledged, and it was escalated to Dan. |

**Caveats on matching mails to cases**
- Several team replies name no one. I matched Payroll's 11 Jan 13:00 "Contract registered" to Ines and its 16:30 one to Tom, which is what the Coordinator seems to have assumed. The 13:30 "not attached" could be either.
- I treated identical repeated mails (from Ben, Cleo, Ana and Facilities) as resends, not new events.

---

## Questions for the process owner

**Urgent checks**
1. Was Ines's setup actually undone (accounts, LT-5120, badge, desk 2-04, payroll)? Who verifies this, and by when?
2. What happened with C3 after 02:32?
3. All three incidents cite release 412, deployed at x:55 with failures from x:58. Are these separate events, redeploys or a drill? After C2, 412 was not to be redeployed, yet C3 says it went out at 01:55.

**Incidents**

4. Where is the runbook, and does it match the above?
5. What makes something SEV1, and what other severities exist?
6. Who stands in for the incident commander, and after how long? May anyone close without a confirmation?
7. What happens if the engineering manager does not respond? Should the Coordinator really stop there?
8. How often should silence be chased, and when is it escalated?
9. Is the two-rediagnose limit intended? What if the diagnosis is still wrong?
10. Who owns postmortems and follow-ups, and by when? Who checks for failed payments and tells customers?

**Onboarding**

11. Is the 5-working-day deadline fixed, including the 09:00 UTC time? What about hires with less notice?
12. Does the escalation to the Head of People apply to IT and Payroll too?
13. What happens if a laptop is still out of stock at the deadline?
14. Who owns the first-week schedule? What happens when the manager does not provide it, and should an almost empty one be sent?
15. Is the two-round limit on email changes intended? What about a late change that matters, such as arrival time?
16. When is the buddy told, and what if they do not meet the hire?
17. What happens with a survey rating of 3 or higher, or no reply? Should the manager see the result?
18. What changes if an offer is withdrawn on or after day one, or a start date moves after the welcome email?
19. Should teams have to name the hire in their confirmations? This would remove the matching guesswork above.
